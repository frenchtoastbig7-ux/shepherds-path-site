// Keeps the guide readable offline once it has been opened. Same-origin files only: answered from the cache at once,
// then refreshed from the network in the background for next time.
const CACHE = "shepherds-path-v3";
const SHELL = [
  "./",
  "index.html",
  "icon.svg",
  "css/style.css",
  "fonts/NewRocker-Regular.ttf",
  "images/wordmark.png",
  "images/sea-tile.jpg",
  "images/tarot-frame.png",
  "images/icon-32.png",
  "images/sigils/cult.png",
  "images/sigils/darkwood.png",
  "images/sigils/anura.png",
  "images/sigils/anchordeep.png",
  "images/sigils/silk-cradle.png",
  "images/sigils/woolhaven.png",
  "js/app.js",
  "js/store.js",
  "js/markdown.js",
  "js/maps.js",
  "data/pack.json",
  "data/choices.json",
  "data/achievements.json",
  "data/maps.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // The origin is shared with the other guides' sites, so only this guide's own old caches are removed.
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("shepherds-path-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const network = fetch(request)
        // The refresh settles only once the cache write has, so the worker is not stopped halfway through it; a failed
        // write still hands back the network response.
        .then(async (response) => {
          if (response.ok) await cache.put(request, response.clone()).catch(() => {});
          return response;
        })
        .catch(() => cached);
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network;
    }),
  );
});
