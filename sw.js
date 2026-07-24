const CACHE = 'fluxbreath-v3';

const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './src/css/app.css',
  './src/js/app.js',
  './src/js/breathing.js',
  './src/js/animations.js',
  './src/js/audio.js',
  './src/js/settings.js',
  './icons/icon-192.svg',
  './icons/icon-512.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
