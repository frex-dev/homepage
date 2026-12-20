'use strict';
const CACHE = 'fantomx-avatar-studio-v1';
const CORE = ['./','./index.html','./studio.css','./studio.js','./assets/frames.json','./assets/partsTexture.png','./assets/menuTexture.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('fantomx-avatar-studio-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok && (CORE.some(path => new URL(path, self.registration.scope).href === request.url) || request.mode === 'navigate')) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
    }
    return response;
  }).catch(async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || (request.mode === 'navigate' ? await cache.match(new URL('./index.html',self.registration.scope).href) : null) || new Response('Offline', { status: 503 });
  }));
});
