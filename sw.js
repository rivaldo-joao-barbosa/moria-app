
const CACHE_NAME = "moria-offline-v2";

const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./capa.jpg"
];

self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ARQUIVOS);
    })
  );

  self.skipWaiting();
});

self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(names) {
      return Promise.all(
        names
          .filter(function(name) {
            return name !== CACHE_NAME;
          })
          .map(function(name) {
            return caches.delete(name);
          })
      );
    })
  );

  self.clients.claim();
});

self.addEventListener("fetch", function(event) {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request).then(function(response) {
      if (response && response.ok) {
        const copy = response.clone();

        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(request, copy);
        });
      }

      return response;
    }).catch(async function() {
      const cached = await caches.match(request);

      if (cached) return cached;

      if (request.mode === "navigate") {
        return await caches.match("./index.html");
      }

      return new Response("Sem ligação à Internet.", {
        status: 503
      });
    })
  );
});
