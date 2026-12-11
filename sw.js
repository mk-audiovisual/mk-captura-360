/* MK Captura 360 — Service Worker
   Versão final: mk-captura-360-v11 (validação offline, 2026-12-10)
   SUBIR A VERSÃO DO CACHE (v11 -> v12, v13...) toda vez que o index.html
   mudar, senão o celular continua abrindo a versão velha em cache.
   Ao publicar: renomear este arquivo para sw.js (substituir o v10).

   O que este SW faz:
   - Cacheia TUDO que o app usa offline (lista FILES abaixo).
   - Estratégia cache-first com fallback para a rede: primeiro o cache,
     se não tiver, busca na rede e guarda uma cópia (cache em tempo de uso).
   - Se a rede falhar e for a página do app, devolve o index.html em cache
     (o app abre mesmo no modo avião).
   - NÃO cacheia nada de fora do app (Supabase, Google, CDN, Spotify):
     essas chamadas passam direto para a rede e, sem internet, falham
     sem travar o app — o index.html avisa em português.

   Lista FILES: se o novo layout ou o Spotify trouxerem arquivo LOCAL novo
   (ex.: spotify.js, css novo, ícone novo), ACRESCENTAR o nome aqui e subir
   a versão do cache. SDK do Spotify via CDN NÃO entra aqui (precisa de
   internet mesmo; o app avisa quando estiver offline). O JSZip via CDN
   NÃO entra aqui — e será removido do index.html por outro trabalhador.
*/
var CACHE = "mk-captura-360-v11";
var FILES = [
  "./",
  "index.html",
  "manifest.json",
  "qrcode.min.js",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "icon-180.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(FILES);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE;
      }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  /* Fora do app (Supabase, Google, CDN, Spotify...): só rede, sem cache. */
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      if (cached) return cached;
      return fetch(e.request).then(function (resp) {
        /* Guarda cópia do que o app pedir e ainda não estiver no cache. */
        if (resp && resp.status === 200) {
          var copy = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return resp;
      }).catch(function () {
        /* Sem internet e sem cache: a página do app volta do cache. */
        if (e.request.mode === "navigate") {
          return caches.match("index.html");
        }
        throw new Error("offline");
      });
    })
  );
});
