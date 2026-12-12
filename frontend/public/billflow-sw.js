/* Public offline fallback only. Never cache API, user pages, credentials or sale requests. */
const CACHE = "billflow-offline-v11.1";
const OFFLINE = "/offline.html";
const PUBLIC = [
  OFFLINE,
  "/billflow-icons/icon-192.png",
  "/billflow-icons/icon-512.png",
  "/billflow-icons/maskable-512.png",
  "/billflow-icons/apple-touch-icon.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        PUBLIC.map(
          (path) => new Request(path, { cache: "reload", credentials: "omit" }),
        ),
      );
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) => name.startsWith("billflow-offline-") && name !== CACHE,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (/^\/(api|socket\.io)(\/|$)/.test(url.pathname)) return;
  if (request.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (![502, 503, 504].includes(response.status)) return response;
      } catch {
        /* show public offline page */
      }
      const cache = await caches.open(CACHE);
      return (
        (await cache.match(OFFLINE)) ||
        new Response("BillFlow is unavailable. Reconnect before billing.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      );
    })(),
  );
});
