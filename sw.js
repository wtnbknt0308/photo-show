/* Photo Show：オフライン用キャッシュ。内容を更新したら VERSION を変える */
const VERSION = "photoshow-v5";
const FILES = ["./", "./index.html", "./manifest.webmanifest",
  "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* まずキャッシュから表示し、つながるときは裏で新しい版に入れ替える */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === "navigate" ? "./index.html" : req;
  const net = caches.open(VERSION).then((c) => fetch(req).then((r) => (r && r.ok ? c.put(key, r.clone()).then(() => r) : r))).catch(() => null);
  e.waitUntil(net);
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(key, { ignoreSearch: true });
    return hit || (await net) || new Response("オフラインです", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }));
});
