/* تشغيل الخطة من غير إنترنت. غيّر رقم النسخة مع أي تعديل في الملفات. */
var CACHE = 'plan-v1';
var ASSETS = [
    './',
    'index.html',
    'style.css',
    'app.js',
    'data.js',
    'manifest.webmanifest',
    'cover.jpg',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE)
            .then(function (cache) {
                return Promise.all(ASSETS.map(function (url) {
                    return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* ملف مش موجود: منكمل */ });
                }));
            })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                /* نشيل كاشات الخطة بس، عشان كاش برنامج الصيانة على نفس الدومين يفضل زي ما هو. */
                return Promise.all(keys.filter(function (key) { return key.indexOf('plan-') === 0 && key !== CACHE; })
                    .map(function (key) { return caches.delete(key); }));
            })
            .then(function () { return self.clients.claim(); })
    );
});

self.addEventListener('fetch', function (event) {
    var request = event.request;
    if (request.method !== 'GET') return;

    var url = new URL(request.url);
    if (url.origin !== location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then(function (response) {
                    var copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
                    return response;
                })
                .catch(function () {
                    return caches.match(request).then(function (hit) {
                        return hit || caches.match('index.html');
                    });
                })
        );
        return;
    }

    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            return fetch(request).then(function (response) {
                if (response && response.ok) {
                    var copy = response.clone();
                    caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
                }
                return response;
            });
        })
    );
});
