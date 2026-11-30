/* دوائي — service worker: offline app shell (v1.3.0) */
var CACHE_NAME = 'dawaei-v1.12.0';
var ASSETS = [
  './',
  './index.html',
  './styles.css',
  './icons.js',
  './app-extra.js',
  './app-settings.js',
  './app-tools.js',
  './app-switcher.js',
  './app-more.js',
  './app-aid.js',
  './app-pro.js',
  './app-pro2.js',
  './app-pro3.js',
  './app-pro4.js',
  './pro.css',
  './app-form.js',
  './app.js',
  './push.js',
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

// closed-app dose reminders: the server sends an empty push, we fetch what is due and show it
var PUSH_SERVER = 'https://dawaei-push.kareememad12007925.workers.dev';
self.addEventListener('push', function (event) {
  event.waitUntil((async function () {
    var items = [];
    try { if (event.data) { var pj = event.data.json(); if (pj && pj.items && pj.items.length) items = pj.items; } } catch (e0) {}
    try {
      if (items.length) throw 0;
      var sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint));
        var id = Array.from(new Uint8Array(buf)).slice(0, 16).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
        var res = await fetch(PUSH_SERVER + '/pending?id=' + id);
        if (res.ok) items = (await res.json()).items || [];
      }
    } catch (e) {}
    if (!items.length) items = [{ id: 'generic', title: 'وقت الدوا', body: 'افتح دوائي عشان تشوف جرعتك.' }];
    await Promise.all(items.map(function (it) {
      return self.registration.showNotification(it.title, {
        body: it.body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        tag: 'dose-' + String(it.id).replace(/\|r\d+$/, ''),
        dir: 'rtl',
        lang: 'ar',
        renotify: true,
        requireInteraction: true,
        vibrate: [600, 200, 600, 200, 600, 200, 900],
        silent: false,
        timestamp: Date.now(),
        data: { url: './' }
      });
    }));
  })());
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow('./');
  }));
});
