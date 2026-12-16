const { test, before, after, describe } = require("node:test");
const assert = require("node:assert/strict");
const { createTestApp, startServer } = require("./helpers");

let server, db, userToken, adminToken;

const validMovie = { title: "Film Uji", overview: "Sinopsis", releaseDate: "2020-05-01" };

before(async () => {
  process.env.AUTH_RATE_LIMIT = "1000";
  const created = createTestApp();
  db = created.db;
  server = await startServer(created.app);

  const reg = (email) =>
    server.call("POST", "/api/auth/register", { body: { name: "U", email, password: "rahasia123" } });

  // pendaftar pertama dengan ADMIN_EMAIL menjadi admin; berikutnya user biasa
  adminToken = (await reg("owner@nadflix.test")).json.token;
  userToken = (await reg("biasa@test.com")).json.token;
});
after(() => server.close());

describe("proteksi CRUD film di backend", () => {
  test("tanpa token -> 401 pada tambah/ubah/hapus", async () => {
    for (const [method, url] of [["POST", "/api/movies"], ["PUT", "/api/movies/exists"], ["DELETE", "/api/movies/exists"]]) {
      const res = await server.call(method, url, { body: validMovie });
      assert.equal(res.status, 401, `${method} ${url}`);
    }
  });

  test("user biasa -> 403 pada tambah/ubah/hapus (bukan sekadar menu disembunyikan)", async () => {
    for (const [method, url] of [["POST", "/api/movies"], ["PUT", "/api/movies/exists"], ["DELETE", "/api/movies/exists"]]) {
      const res = await server.call(method, url, { token: userToken, body: validMovie });
      assert.equal(res.status, 403, `${method} ${url}`);
    }
  });

  test("admin: tambah 201, ubah 200, hapus 200; id tidak ada -> 404", async () => {
    const created = await server.call("POST", "/api/movies", { token: adminToken, body: validMovie });
    assert.equal(created.status, 201);

    const updated = await server.call("PUT", "/api/movies/exists", { token: adminToken, body: { title: "Baru" } });
    assert.equal(updated.status, 200);
    assert.equal(updated.json.title, "Baru");

    const missing = await server.call("PUT", "/api/movies/tidak-ada", { token: adminToken, body: { title: "X" } });
    assert.equal(missing.status, 404);

    const removed = await server.call("DELETE", "/api/movies/exists", { token: adminToken });
    assert.equal(removed.status, 200);
    const removedAgain = await server.call("DELETE", "/api/movies/tidak-ada", { token: adminToken });
    assert.equal(removedAgain.status, 404);
  });

  test("validasi: judul kosong, rating di luar 0-10, URL poster bukan http(s) -> 400", async () => {
    const bad = [
      { ...validMovie, title: "  " },
      { ...validMovie, voteAverage: 11 },
      { ...validMovie, posterUrl: "javascript:alert(1)" },
      { ...validMovie, releaseDate: "bukan-tanggal" },
    ];
    for (const body of bad) {
      const res = await server.call("POST", "/api/movies", { token: adminToken, body });
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  test("mass assignment: field sensitif diabaikan, source selalu 'manual'", async () => {
    await server.call("POST", "/api/movies", {
      token: adminToken,
      body: { ...validMovie, source: "tmdb", tmdbId: 123, _id: "paksa", popularity: 9999 },
    });
    assert.equal(db.lastCreated.source, "manual");
    assert.equal(db.lastCreated.tmdbId, undefined);
    assert.equal(db.lastCreated._id, undefined);
  });
});

describe("pembacaan film (kontrak API untuk web dan desktop)", () => {
  test("GET /api/movies mengembalikan bentuk { items, total, page, pages }", async () => {
    const res = await server.call("GET", "/api/movies?page=2&limit=10");
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.json).sort(), ["items", "page", "pages", "total"]);
  });

  test("GET /api/movies/:id: ada -> 200, tidak ada -> 404", async () => {
    assert.equal((await server.call("GET", "/api/movies/exists")).status, 200);
    assert.equal((await server.call("GET", "/api/movies/tidak-ada")).status, 404);
  });

  test("query berbahaya tidak menyuntikkan operator MongoDB dan tidak membuat 500", async () => {
    const res = await server.call("GET", "/api/movies?genre[$ne]=x&q[$gt]=1&country[$regex]=.*&platform[$ne]=1");
    assert.equal(res.status, 200);
    const serialized = JSON.stringify(db.lastFilter);
    assert.doesNotMatch(serialized, /\$ne|\$gt|\$regex/);
  });

  test("parameter year/minRating tidak valid diabaikan (bukan 500, bukan NaN)", async () => {
    const res = await server.call("GET", "/api/movies?year=abc&minRating=xyz");
    assert.equal(res.status, 200);
    assert.doesNotMatch(JSON.stringify(db.lastFilter), /NaN|null/);
    assert.equal(db.lastFilter.releaseYear, undefined);

    await server.call("GET", "/api/movies?year=2015-2020");
    assert.deepEqual(db.lastFilter.releaseYear, { $gte: 2015, $lte: 2020 });
  });
});
