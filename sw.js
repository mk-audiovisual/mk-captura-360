/* MK Captura 360 — Service Worker v158 — principal
   v157: atualizar sozinho ao abrir, sem cache velho. Pagina e codigo
   sempre direto na rede (no-store, fura o cache HTTP do GitHub Pages
   que prendia o aparelho na versao antiga); cache so reserva offline.
   Assets de midia stale-while-revalidate. Range nunca passa pelo cache. */
var CACHE = "mk-captura-360-v213";
var FILES = ["./","index.html","voz/contagem-1.mp3","voz/contagem-2.mp3","voz/contagem-3.mp3","voz/contagem-4.mp3","voz/contagem-5.mp3","voz/obrigado.mp3","voz/prepare-se.mp3","voz/cabine-geral.mp3","voz/cabine-homem.mp3","voz/cabine-mulher.mp3","voz/cabine-casal.mp3","voz/cabine-familia.mp3","voz/cabine-amigas.mp3","voz/cabine-amigos.mp3","voz/cabine-colegas.mp3","voz/cabine-lgbt.mp3","voz/cabine-mais-uma.mp3","voz/cabine-ultima.mp3","voz/cabine-perfeito.mp3","voz/perfil-geral.mp3","voz/perfil-homem.mp3","voz/perfil-mulher.mp3","voz/perfil-casal.mp3","voz/perfil-familia.mp3","voz/perfil-amigas.mp3","voz/perfil-amigos.mp3","voz/perfil-colegas.mp3","voz/perfil-lgbt.mp3","manifest.json","qrcode.min.js","icon-192.png","icon-512.png","icon-maskable-512.png","icon-180.png","./galeria.html","tutorial-mk360.mp4"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(FILES.map(function(f){ return c.add(new Request(f,{cache:"reload"})).catch(function(){}); }));
  })); /* v208: SEM skipWaiting — SW novo espera; nao assume no meio do evento. So entra quando operador mandar (SKIP_WAITING) ou fechar tudo. */
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("message", function(e){
  if(e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if(url.origin !== self.location.origin) return;
  if(/\/sw\.js$/.test(url.pathname)) return; /* conferencia de versao vai direto na rede, sem poluir o cache */
  if(e.request.headers.get("range")) return; /* v69: streaming/range direto */
  var ehGaleria = /\/galeria\.html$/.test(url.pathname);
  var ehPagina = e.request.mode === "navigate" || /(\/|\/index\.html|\/galeria\.html)$/.test(url.pathname);
  if(ehPagina){
    var chave = ehGaleria ? "galeria.html" : "index.html";
    e.respondWith(fetch(e.request.url,{cache:"no-store",credentials:"same-origin"}).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put(chave, copy); });
      }
      return resp;
    }).catch(function(){ return caches.match(chave,{cacheName:CACHE}); }));
    return;
  }
  if(/\.(js|json)$/.test(url.pathname)){
    e.respondWith(fetch(e.request.url,{cache:"no-store",credentials:"same-origin"}).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return resp;
    }).catch(function(){ return caches.match(e.request,{cacheName:CACHE}); }));
    return;
  }
  e.respondWith(caches.match(e.request,{cacheName:CACHE}).then(function(cached){
    var rede = fetch(e.request).then(function(resp){
      if(resp && resp.status === 200){
        var copy = resp.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return resp;
    }).catch(function(){ return cached; });
    return cached || rede; /* v69: abre na hora, atualiza por trás */
  }));
});
