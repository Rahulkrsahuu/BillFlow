import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { isStandalone, installHelp, canRegister } from "../src/utils/pwa.mjs";
import { patchHtml } from "../scripts/install-pwa.mjs";
const publicFile = (name) =>
  readFileSync(new URL("../public/" + name, import.meta.url));
test("standalone detection for desktop and iOS", () => {
  assert.equal(
    isStandalone({ matchMedia: () => ({ matches: true }) }, {}),
    true,
  );
  assert.equal(isStandalone({}, { standalone: true }), true);
  assert.equal(isStandalone({}, {}), false);
});
test("secure-context registration and platform help", () => {
  assert.equal(
    canRegister({ isSecureContext: true }, { serviceWorker: {} }),
    true,
  );
  assert.equal(
    canRegister({ isSecureContext: false }, { serviceWorker: {} }),
    false,
  );
  assert.equal(installHelp("iPhone"), "pwaIOS");
  assert.equal(installHelp("Android"), "pwaBrowser");
});
test("HTML metadata patch idempotent and preserves entry", () => {
  const html =
    '<html><head><title>BillFlow</title><link rel="icon" href="/vite.svg"></head><body><script type="module" src="/src/main.jsx"></script></body></html>';
  const patched = patchHtml(html);
  assert.equal(patchHtml(patched), patched);
  assert.match(patched, /src="\/src\/main.jsx"/);
  assert.equal((patched.match(/rel="manifest"/g) || []).length, 1);
  assert.throws(() => patchHtml("missing"));
});
test("manifest icons exist with correct PNG sizes", () => {
  const m = JSON.parse(publicFile("manifest.webmanifest"));
  assert.equal(m.display, "standalone");
  assert.equal(m.scope, "/");
  for (const icon of m.icons) {
    const b = publicFile(icon.src.slice(1));
    const n = Number(icon.sizes.split("x")[0]);
    assert.equal(b.readUInt32BE(16), n);
    assert.equal(b.readUInt32BE(20), n);
  }
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
});
function worker(fetch) {
  const handlers = {};
  const cached = new Response("offline");
  const deleted = [];
  const additions = [];
  const cache = {
    match: async () => cached.clone(),
    addAll: async (requests) => additions.push(...requests),
  };
  const self = {
    location: { origin: "https://billflow.example" },
    clients: { claim: async () => {} },
    addEventListener: (n, f) => (handlers[n] = f),
  };
  const BaseRequest = Request;
  class WorkerRequest extends BaseRequest {
    constructor(path, opts) {
      super(new URL(path, self.location.origin), opts);
    }
  }
  vm.runInNewContext(publicFile("billflow-sw.js").toString(), {
    self,
    URL,
    Request: WorkerRequest,
    Response,
    fetch,
    caches: {
      open: async () => cache,
      keys: async () => ["billflow-offline-v10", "unrelated"],
      delete: async (k) => deleted.push(k),
    },
  });
  return {
    handlers,
    deleted,
    additions,
    request(path, method = "GET", mode = "navigate") {
      let result;
      handlers.fetch({
        request: {
          url: new URL(path, self.location.origin).href,
          method,
          mode,
        },
        respondWith: (p) => (result = p),
      });
      return result;
    },
  };
}
test("worker ignores API, sockets, mutations and foreign origins", () => {
  const w = worker(() => {
    throw Error("unexpected");
  });
  for (const [p, m, mode] of [
    ["/api/auth/me"],
    ["/socket.io/"],
    ["/pos", "POST"],
    ["https://other.example/"],
    ["/src/main.jsx", "GET", "cors"],
  ])
    assert.equal(w.request(p, m, mode), undefined);
});
test("network navigation and no HTTP auth error masking", async () => {
  for (const status of [200, 401, 403, 404]) {
    const w = worker(async () => new Response("network", { status }));
    const r = await w.request("/pos");
    assert.equal(r.status, status);
    assert.equal(await r.text(), "network");
  }
});
test("offline navigation and gateway failure return public fallback", async () => {
  for (const fetch of [
    async () => {
      throw Error("offline");
    },
    async () => new Response("gateway", { status: 502 }),
  ]) {
    const w = worker(fetch);
    assert.equal(await (await w.request("/pos")).text(), "offline");
  }
});
test("precache contains public assets only and cleanup preserves unrelated caches", async () => {
  const w = worker(async () => new Response());
  let p;
  w.handlers.install({ waitUntil: (v) => (p = v) });
  await p;
  assert.equal(w.additions.length, 5);
  assert.ok(
    w.additions.every(
      (r) => r.credentials === "omit" && !r.url.includes("/api/"),
    ),
  );
  w.handlers.activate({ waitUntil: (v) => (p = v) });
  await p;
  assert.deepEqual(w.deleted, ["billflow-offline-v10"]);
});
