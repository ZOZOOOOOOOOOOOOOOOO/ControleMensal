// Service worker do Meu Orçamento: permite instalar o app e abrir sem internet.
// Estratégia: rede primeiro (sempre a versão mais nova), cache como reserva offline.
var CACHE='orcamento-shell-v7';
var SHELL=['./','index.html','login.html','manifest.webmanifest','css/style.css','css/login.css',
  'js/app.js','js/login.js','js/supabase.js','js/config.js','js/pwa.js','js/theme.js',
  'fonts/homemade-apple-latin-400-normal.woff2','fonts/homemade-apple-latin-400-normal.woff',
  'favicon.svg','icons/favicon-32.png','icons/favicon-48.png','icons/icon-maskable-512.png','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
var CDN='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@';

self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(SHELL.map(function(u){return c.add(u).catch(function(){})}));
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url=new URL(req.url),same=url.origin===self.location.origin,cdn=req.url.indexOf(CDN)===0;
  if(!same&&!cdn)return;                       // Supabase (API/Auth/Realtime) nunca passa pelo cache
  if(cdn){                                     // biblioteca fixada por versão: cache primeiro
    e.respondWith(caches.match(req).then(function(h){
      return h||fetch(req).then(function(r){var c=r.clone();caches.open(CACHE).then(function(x){x.put(req,c)});return r});
    }));return;
  }
  e.respondWith(fetch(req).then(function(r){
    if(r&&r.ok){var c=r.clone();caches.open(CACHE).then(function(x){x.put(req,c)})}
    return r;
  }).catch(function(){
    return caches.match(req,{ignoreSearch:true}).then(function(h){
      return h||(req.mode==='navigate'?caches.match('index.html'):Response.error());
    });
  }));
});
