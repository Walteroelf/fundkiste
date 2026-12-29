'use strict';
/* Offline: zuerst aus dem Zwischenspeicher. Neue Fassung = neue Nummer. Fotos und Ton kommen hier nie vorbei. */
const CACHE = 'fundkiste-0.1.1';
const FILES = ['./', 'index.html', 'design.css', 'style.css', 'js/speicher.js', 'js/paket.js', 'js/aufnahme.js', 'js/app.js', 'manifest.webmanifest', 'schriften/andika-400.woff2', 'schriften/andika-700.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fundkiste-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
