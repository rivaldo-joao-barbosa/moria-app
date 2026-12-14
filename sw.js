
const CACHE_NAME = "moria-offline-v3";

self.addEventListener("install", async function(event) {
  event.waitUntil((async function() {
    const cache = await caches.open(CACHE_NAME);

    const pagina = new URL(
      "index.html",
      self.registration.scope
    );

    const resposta = await fetch(pagina);

    if (!resposta.ok) {
      throw new Error("Não foi possível guardar a página.");
    }

    await cache.put(pagina, resposta.clone());

    await cache.put(
      self.registration.scope,
      resposta.clone()
    );

    self.skipWaiting();
  })());
});

self.addEventListener("activate", function(event) {
  event.waitUntil((async function() {
    const nomes = await caches.keys();

    await Promise.all(
      nomes
        .filter(nome => nome.startsWith("moria-offline-") &&
                        nome !== CACHE_NAME)
        .map(nome => caches.delete(nome))
    );

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", function(event) {
  const pedido = event.request;

  if (pedido.method !== "GET") return;

  const url = new URL(pedido.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith((async function() {
    try {
      const resposta = await fetch(pedido);

      if (resposta.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(pedido, resposta.clone());
      }

      return resposta;

    } catch (erro) {
      const guardado = await caches.match(pedido);

      if (guardado) return guardado;

      if (pedido.mode === "navigate") {
        const pagina = await caches.match(
          new URL("index.html", self.registration.scope).href
        );

        if (pagina) return pagina;
      }

      return new Response("Conteúdo indisponível offline.", {
        status: 503
      });
    }
  })());
});
