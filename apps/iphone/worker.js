self.oninstall = (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(files)));
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (/^agentic-[a-f0-9]{64}$/.test(key) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const u = new URL(e.request.url);
  if (
    u.origin === location.origin &&
    e.request.method === "GET" &&
    files.includes(u.pathname)
  )
    e.respondWith(
      caches
        .open(cacheName)
        .then(async (c) => (await c.match(u.pathname)) || fetch(e.request)),
    );
};
