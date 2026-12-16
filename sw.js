'use strict';
// Kun spillet og installationssiden. Andre GitHub Pages-projekter deler samme origin.
const root = new URL('./', self.location);
const prefix = 'gdv-offline:' + root.pathname + ':';
const cacheName = prefix + '1aef7d33785a83e4';
const resources = [
  'Spil.html', 'Installer.html', 'manifest.webmanifest', 'install.js',
  'icons/app-192.png', 'icons/app-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
].map(path => new URL(path, root).href);
const game = resources[0];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // addAll er atomisk. Et mislykket forsøg må ikke erstatte den gamle udgave.
    try {
      await cache.addAll(resources.map(url => new Request(url, {cache:'no-cache'})));
    } catch {
      await new Promise(resolve => setTimeout(resolve, 1200));
      await cache.addAll(resources.map(url => new Request(url, {cache:'reload'})));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  url.search = '';
  url.hash = '';
  if (resources.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      const saved = await cache.match(url.href);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok && response.status === 200) await cache.put(url.href, response.clone()).catch(() => {});
      return response;
    })());
  } else if (request.mode === 'navigate' && ['', 'index.html', 'Start.html'].includes(url.pathname.slice(root.pathname.length))) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(game,{cacheName})) || Response.error()));
  }
});
