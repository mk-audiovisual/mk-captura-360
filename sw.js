/* MK Captura 360 — Service Worker v24
   v24: navegação/index.html REDE-PRIMEIRO (com fallback para cache offline).
   Causa do bug: cache-first servia versão velha para sempre no aparelho
   instalado — o outro celular nunca recebia a sincronização do grupo.
   Assets (ícones, qrcode) continuam cache-first. */
var CACHE = "mk-captura-360-v25";
var FILES = ["./","index.html","manifest.json","qrcode.min.js","icon-192.png","icon-512.png","icon-maskable-512.png","icon-180.png","./galeria.html"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){ return c.add(f).catch(function(){}); }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if(url.origin !== self.location.origin) return;
  var ehPagina = e.request.mode === "navigate" || /(\/|\/index\.html|\/galeria\.html)$/.test(url.pathname);
  if(ehPagina){
    /* Rede primeiro: aparelho instalado sempre pega a versão nova;
       sem internet, abre a cópia em cache. */
    e.respondWith(fetch(e.request).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put("index.html", copy); });
      }
      return resp;
    }).catch(function(){ return caches.match("index.html"); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function(cached){
    if(cached) return cached;
    return fetch(e.request).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return resp;
    });
  }));
});
