const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { createTestApp, startServer } = require("./helpers");

let ctx, server, db;
const register = (body) => server.call("POST", "/api/auth/register", { body });
const login = (body) => server.call("POST", "/api/auth/login", { body });

before(async () => {
  process.env.AUTH_RATE_LIMIT = "1000"; // pembatas login diuji terpisah (ratelimit.test.js)
  ({ app: ctx, db } = createTestApp());
  server = await startServer(ctx);
});
after(() => server.close());

describe("health, CORS, maintenance", () => {
  test("GET /api/health", async () => {
    const res = await server.call("GET", "/api/health");
    assert.equal(res.status, 200);
    assert.equal(res.json.ok, true);
    assert.equal(res.json.apiVersion, 1);
  });

  test("CORS: origin Tauri dan dev diizinkan, origin asing ditolak", async () => {
    for (const origin of ["http://tauri.localhost", "https://tauri.localhost", "tauri://localhost", "http://localhost:5173"]) {
      const res = await server.call("GET", "/api/health", { headers: { Origin: origin } });
      assert.equal(res.headers.get("access-control-allow-origin"), origin, origin);
    }
    const evil = await server.call("GET", "/api/health", { headers: { Origin: "https://evil.example" } });
    assert.equal(evil.headers.get("access-control-allow-origin"), null);
  });

  test("preflight dari Tauri untuk POST dengan Authorization", async () => {
    const res = await server.call("OPTIONS", "/api/movies", {
      headers: {
        Origin: "http://tauri.localhost",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    assert.ok([200, 204].includes(res.status));
    assert.equal(res.headers.get("access-control-allow-origin"), "http://tauri.localhost");
  });

  test("header keamanan Helmet aktif", async () => {
    const res = await server.call("GET", "/api/health");
    assert.ok(res.headers.get("x-content-type-options"));
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  test("MAINTENANCE_MODE=true -> 503 + maintenance:true di semua endpoint", async () => {
    process.env.MAINTENANCE_MODE = "true";
    try {
      for (const url of ["/api/health", "/api/movies"]) {
        const res = await server.call("GET", url);
        assert.equal(res.status, 503, url);
        assert.equal(res.json.maintenance, true);
      }
    } finally {
      process.env.MAINTENANCE_MODE = "false";
    }
  });
});

describe("registrasi dan validasi input", () => {
  test("menolak input bukan string / kosong / format salah (400, bukan 500)", async () => {
    const bad = [
      { name: "A", email: { $ne: "x" }, password: "123456" },
      { name: ["A"], email: "a@a.com", password: "123456" },
      { name: "A", email: "a@a.com", password: ["123456"] },
      { name: "", email: "a@a.com", password: "123456" },
      { name: "A", email: "bukan-email", password: "123456" },
      { name: "A", email: "a@a.com", password: "123" },
      { name: "A", email: "a@a.com", password: "x".repeat(73) },
      {},
    ];
    for (const body of bad) {
      const res = await register(body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    assert.equal(db.users.length, 0);
  });

  test("registrasi valid -> 201, role user, password tersimpan sebagai hash bcrypt", async () => {
    const res = await register({ name: " Budi ", email: "Budi@Test.com", password: "rahasia123" });
    assert.equal(res.status, 201);
    assert.equal(res.json.user.role, "user");
    assert.equal(res.json.user.email, "budi@test.com");
    assert.equal(res.json.user.name, "Budi");
    assert.equal(res.json.user.password, undefined);

    const stored = db.users.find((u) => u.email === "budi@test.com");
    assert.match(stored.password, /^\$2[aby]\$/);
    assert.notEqual(stored.password, "rahasia123");
  });

  test("email duplikat -> 409", async () => {
    const res = await register({ name: "Budi 2", email: "BUDI@test.com", password: "rahasia123" });
    assert.equal(res.status, 409);
  });
});

describe("JWT", () => {
  test("token memakai HS256 dan punya masa berlaku", async () => {
    const res = await login({ email: "budi@test.com", password: "rahasia123" });
    assert.equal(res.status, 200);
    const decoded = jwt.decode(res.json.token, { complete: true });
    assert.equal(decoded.header.alg, "HS256");
    assert.ok(decoded.payload.exp > decoded.payload.iat);
  });

  test("login salah: pesan sama untuk email tidak ada dan password salah; input objek tidak 500", async () => {
    const wrongPassword = await login({ email: "budi@test.com", password: "salah-salah" });
    const unknownEmail = await login({ email: "tidak@ada.com", password: "salah-salah" });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.json, unknownEmail.json);

    const injection = await login({ email: { $gt: "" }, password: { $gt: "" } });
    assert.equal(injection.status, 401);
  });

  test("GET /auth/me: token valid ok; tanpa token, palsu, kedaluwarsa, alg none -> 401", async () => {
    const { json } = await login({ email: "budi@test.com", password: "rahasia123" });
    const me = await server.call("GET", "/api/auth/me", { token: json.token });
    assert.equal(me.status, 200);
    assert.equal(me.json.email, "budi@test.com");

    const userId = db.users[0]._id;
    const secret = process.env.JWT_SECRET;
    const bad = {
      "tanpa token": undefined,
      "tanda tangan salah": jwt.sign({ id: userId }, "secret-lain"),
      kedaluwarsa: jwt.sign({ id: userId }, secret, { algorithm: "HS256", expiresIn: -10 }),
      "alg HS512 (bukan HS256)": jwt.sign({ id: userId }, secret, { algorithm: "HS512" }),
      "alg none": `${Buffer.from('{"alg":"none","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify({ id: userId })).toString("base64url")}.`,
      "user sudah dihapus": jwt.sign({ id: "tidak-ada" }, secret, { algorithm: "HS256" }),
    };
    for (const [name, token] of Object.entries(bad)) {
      const res = await server.call("GET", "/api/auth/me", { token });
      assert.equal(res.status, 401, name);
    }

    const noBearer = await server.call("GET", "/api/auth/me", { headers: { Authorization: json.token } });
    assert.equal(noBearer.status, 401, "tanpa kata Bearer");
  });
});

describe("hak admin lewat ADMIN_EMAIL (celah hasil audit)", () => {
  const reset = (env) => {
    for (const key of Object.keys(require.cache)) {
      if (!key.includes("node_modules")) delete require.cache[key];
    }
    return createTestApp(env);
  };

  const withFreshApp = async (env, fn) => {
    const fresh = reset({ AUTH_RATE_LIMIT: "1000", ...env });
    const s = await startServer(fresh.app);
    try {
      await fn(s, fresh.db);
    } finally {
      await s.close();
    }
  };

  test("admin PERTAMA: mendaftar dengan ADMIN_EMAIL saat belum ada admin -> admin", async () => {
    await withFreshApp({}, async (s) => {
      const res = await s.call("POST", "/api/auth/register", {
        body: { name: "Owner", email: "OWNER@nadflix.test", password: "rahasia123" },
      });
      assert.equal(res.json.user.role, "admin");
    });
  });

  test("setelah admin ada, orang lain yang memakai ADMIN_EMAIL TIDAK menjadi admin", async () => {
    await withFreshApp({}, async (s, freshDb) => {
      freshDb.users.push({ _id: "u0", name: "Admin Lama", email: "lama@nadflix.test", password: "x", role: "admin" });

      const res = await s.call("POST", "/api/auth/register", {
        body: { name: "Penyerang", email: "owner@nadflix.test", password: "rahasia123" },
      });
      assert.equal(res.status, 201);
      assert.equal(res.json.user.role, "user");
    });
  });

  test("ADMIN_BOOTSTRAP=false mematikan jalur ADMIN_EMAIL sepenuhnya", async () => {
    await withFreshApp({ ADMIN_BOOTSTRAP: "false" }, async (s) => {
      const res = await s.call("POST", "/api/auth/register", {
        body: { name: "Owner", email: "owner@nadflix.test", password: "rahasia123" },
      });
      assert.equal(res.json.user.role, "user");
    });
  });

  test("pengguna tidak bisa menaikkan role sendiri lewat body registrasi", async () => {
    await withFreshApp({}, async (s) => {
      const res = await s.call("POST", "/api/auth/register", {
        body: { name: "Licik", email: "licik@test.com", password: "rahasia123", role: "superadmin" },
      });
      assert.equal(res.json.user.role, "user");
    });
  });
});
