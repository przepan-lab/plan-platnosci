'use strict';

const cacheName = 'plan-platnosci-shell-v1';
const base = self.registration.scope;
const assets = ['index.html', 'plan.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const urls = assets.map(path => new URL(path, base).href);
const indexUrl = urls[0];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls)));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === base ? indexUrl : url.href;
  if (!urls.includes(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    let response;
    try {
      response = await fetch(request);
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
    if (response.ok && !response.redirected) {
      await cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  })());
});
