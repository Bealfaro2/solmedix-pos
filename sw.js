// Sofía Messenger — Service Worker mínimo
// Solo lo necesario para que iOS/Android reconozcan la app como instalable.
// No cachea datos de clientes: cada apertura consulta información fresca.

const CACHE_NAME = 'sofia-app-shell-v1';
const SHELL_FILES = ['./sofia-app.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Estrategia: red primero (datos siempre frescos), y si no hay internet,
// al menos muestra el "cascarón" de la app en vez de una pantalla en blanco.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// ── Notificaciones push (Fase 2) ──
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const opciones = {
    body: data.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: data.url || './sofia-app.html' }
  };
  event.waitUntil(self.registration.showNotification(data.title || 'Sofía Messenger', opciones));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((lista) => {
      for (const c of lista) {
        if (c.url.includes('sofia-app.html') && 'focus' in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow(event.notification.data.url || './sofia-app.html');
    })
  );
});
