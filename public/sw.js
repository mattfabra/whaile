// Service worker desativado.
// A versão antiga guardava a página inicial em cache e continuava mostrando
// builds antigas. Este worker agora se autodestrói e limpa todo o cache.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((client) => client.navigate(client.url));
    })()
  );
});

// Sem interceptação de rede: tudo vai direto para o servidor.
