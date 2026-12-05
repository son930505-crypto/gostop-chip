// 고스톱 페이지만 최신 네트워크를 먼저 받고, 오프라인일 때만 캐시를 쓴다.
var CACHE = 'gostop-20261205h';
var SHELL = ['./index.html', './gostop-voice.js', './gostop.webmanifest', './gostop-icon-192.png', './gostop-icon-512.png'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(SHELL).catch(function () {});
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});

function gostopFile(url) {
  if (url.origin !== self.location.origin) return false;
  var base = self.location.pathname.replace(/[^/]*$/, '');
  if (url.pathname.indexOf(base) !== 0) return false;
  var rel = url.pathname.slice(base.length);
  return rel === '' || rel === 'index.html' || rel === 'gostop-voice.js' || rel === 'gostop.webmanifest' || rel === 'gostop-icon-192.png' || rel === 'gostop-icon-512.png';
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (!gostopFile(url)) return;
  event.respondWith(fetch(req).then(function (res) {
    if (res && res.ok && url.search.indexOf('vcheck=') < 0 && req.cache !== 'no-store') {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      return caches.match('./index.html');
    });
  }));
});
