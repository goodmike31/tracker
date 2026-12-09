// Service worker: keeps the app working offline after the first visit.
// It caches only the app's own files. It never sees the user's data, which stays in localStorage.
// Strategy: answer from the cache at once, and refresh the cached copy from the network in the
// background, so a new version arrives on the next visit without a manual cache bump.
const CACHE_NAME = 'rachunek-sumienia-v2';

// Every file index.html loads; tests/sw.test.js checks that this list is complete.
const APP_FILES = [
    './',
    'index.html',
    'js/i18n.js',
    'js/storage.js',
    'js/decision.js',
    'js/guide-data.js',
    'js/patterns.js',
    'js/crypto.js',
    'js/app.js',
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(names => Promise.all(
        names.filter(name => name !== CACHE_NAME).map(name => caches.delete(name)),
    )));
});

self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
        const cached = await cache.match(event.request);
        const refreshed = fetch(event.request)
            .then(response => {
                if (response.ok) cache.put(event.request, response.clone());
                return response;
            })
            .catch(() => cached);
        return cached || refreshed;
    }));
});
