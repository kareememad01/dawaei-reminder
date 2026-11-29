/* دوائي — service worker: offline app shell (v1.3.0) */
var CACHE_NAME = 'dawaei-v1.7.0';
var ASSETS = [
  './',
  './index.html',
  './styles.css',
  './icons.js',
  './app-extra.js',
  './app-settings.js',
  './app-tools.js',
  './app-more.js',
  './app-aid.js',
  './app-pro.js',
  './app-pro2.js',
  './app-pro3.js',
  './pro.css',
  './app-form.js',
  './app.js',
  './drugs-1.js',
  './drugs-2.js',
  './drugs-3.js',
  './drugs-4.js',
  './drugs-5.js',
  './drugs-6.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-maskable.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // navigation: network first, fall back to cached shell (offline)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  // assets: cache first, then network (and cache what we fetched)
  event.respondWith(
    caches.match(req).then(function (h0) { return h0 || caches.match(req, { ignoreSearch: true }); }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// dose reminders while the app is closed: best effort only, needs periodic sync support
self.addEventListener('periodicsync', function (event) {
  if (event.tag === 'dose-check') {
    event.waitUntil(self.registration.showNotification('دوائي', {
      body: 'افتح التطبيق عشان تشوف جرعاتك النهاردة',
      icon: './icon-192.png',
      badge: './icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      tag: 'dose-periodic'
    }).catch(function () {}));
  }
});
