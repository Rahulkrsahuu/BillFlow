"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const d = require("../services/deployment");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const base = {
  SERVE_FRONTEND: "true",
  NODE_ENV: "production",
  RENDER_EXTERNAL_URL: "https://example.onrender.com",
  MONGO_URI: "mongodb+srv://example/db",
  JWT_SECRET: "a".repeat(64),
  TRUST_PROXY_HOPS: "1",
};
test("local dev unchanged", () =>
  assert.equal(d.configureEnvironment({ NODE_ENV: "development" }), null));
test("Render origin available to existing guards", () => {
  const env = { ...base };
  assert.deepEqual(d.configureEnvironment(env), {
    origin: base.RENDER_EXTERNAL_URL,
    hops: 1,
  });
  assert.equal(env.CLIENT_URL, base.RENDER_EXTERNAL_URL);
});
test("custom origin overrides Render", () =>
  assert.equal(
    d.settings({ ...base, CLIENT_URL: "https://app.example.com" }).origin,
    "https://app.example.com",
  ));
test("invalid origins rejected", () => {
  for (const u of [
    "http://example.com",
    "https://example.com/",
    "https://example.com/path",
    "https://user@example.com",
    "https://example.com?q=1",
  ])
    assert.throws(() => d.settings({ ...base, CLIENT_URL: u }));
});
test("weak secret or missing database rejected", () => {
  assert.throws(() => d.settings({ ...base, JWT_SECRET: "weak" }));
  assert.throws(() => d.settings({ ...base, MONGO_URI: "" }));
});
test("invalid proxy settings rejected", () => {
  for (const v of ["true", "-1", "999"])
    assert.throws(() => d.settings({ ...base, TRUST_PROXY_HOPS: v }));
});
test("deep link navigation only; not missing assets or API", () => {
  const req = (p, method = "GET", accept = "text/html") => ({
    path: p,
    method,
    get: () => accept,
  });
  assert.ok(d.isNavigation(req("/invoices/abc")));
  for (const p of [
    "/api/missing",
    "/API/missing",
    "/socket.io",
    "/assets/missing.js",
    "/.env",
  ])
    assert.equal(d.isNavigation(req(p)), false);
  assert.equal(d.isNavigation(req("/pos", "POST")), false);
  assert.equal(d.isNavigation(req("/pos", "GET", "application/json")), false);
});
test("private API cache and exact origin guard", () => {
  const old = process.env.CLIENT_URL;
  process.env.CLIENT_URL = base.RENDER_EXTERNAL_URL;
  try {
    for (const [method, origin, allowed] of [
      ["GET", undefined, true],
      ["POST", base.RENDER_EXTERNAL_URL, true],
      ["POST", "https://evil.example", false],
      ["PATCH", undefined, false],
    ]) {
      let headers = {},
        status = 200,
        passed = false;
      const res = {
        set: (k, v) => (headers[k] = v),
        status(n) {
          status = n;
          return this;
        },
        json() {},
      };
      d.apiPolicy({ method, get: () => origin }, res, () => (passed = true));
      assert.equal(passed, allowed);
      assert.equal(status, allowed ? 200 : 403);
      assert.match(headers["Cache-Control"], /no-store/);
    }
  } finally {
    if (old === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = old;
  }
});
test("missing production build fails early", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "billflow-deploy-"));
  try {
    assert.throws(() => d.assertFrontend({}, dir));
    fs.writeFileSync(path.join(dir, "index.html"), "ok");
    assert.doesNotThrow(() => d.assertFrontend({}, dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
