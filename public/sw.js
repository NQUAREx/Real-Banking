const CACHE = 'mbank-v10';

self.addEventListener('install', event => {
 event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll([
   new Request('./', {cache:'reload'}),
   './manifest.webmanifest',
   './mbank-icon.png',
  ]);
  await self.skipWaiting();
 })());
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith('mbank-') && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch', event => {
 const {request} = event;
 if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
 const navigation = request.mode === 'navigate';
 event.respondWith((async () => {
  const cache = await caches.open(CACHE);
  try {
   const response = await fetch(request, navigation ? {cache:'reload'} : undefined);
   if (response.ok) await cache.put(request, response.clone()).catch(() => {});
   return response;
  } catch {
   return await cache.match(request) || (navigation && await cache.match(self.registration.scope)) || Response.error();
  }
 })());
});
