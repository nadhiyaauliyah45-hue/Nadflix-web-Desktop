const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createTestApp, startServer } = require("./helpers");

let server;
before(async () => {
  delete process.env.AUTH_RATE_LIMIT; // memakai batas bawaan (30 percobaan / 15 menit)
  server = await startServer(createTestApp().app);
});
after(() => server.close());

test("login dibatasi: 429 setelah 30 percobaan, endpoint lain tidak ikut terblokir", async () => {
  let last;
  for (let i = 0; i < 31; i++) {
    last = await server.call("POST", "/api/auth/login", { body: { email: "x@x.com", password: "123456" } });
  }
  assert.equal(last.status, 429);
  assert.match(last.json.message, /Terlalu banyak/);

  const health = await server.call("GET", "/api/health");
  assert.equal(health.status, 200);
});
