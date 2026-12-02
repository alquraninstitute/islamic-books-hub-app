/* Islamic Books Hub App — service worker: app shell + data cached for offline use.
   Book covers are cached on first view; book files (archive.org / mediafire) always go to the network. */
var CACHE = 'ibh-app-v1';
var CORE = [
  'index.html',
  'data/books.json',
  'images/quran-hero.png',
  'images/pattern.jpg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'manifest.webmanifest'
];
self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return; /* external book links: network only */
  e.respondWith(
    caches.match(req, {ignoreSearch:true}).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        if(res && res.ok && (url.pathname.indexOf('/covers/') >= 0 || url.pathname.indexOf('/images/') >= 0)){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        if(req.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      });
    })
  );
});
