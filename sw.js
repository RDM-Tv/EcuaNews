// EcuaNews service worker v5 — modo sin conexión
// • Cascarón de la app (index, manifest, iconos): carga instantánea, se actualiza en segundo plano.
// • Noticias (API): siempre intenta la red primero; si no hay internet, muestra las últimas guardadas.
// • Imágenes de noticias: se guardan (máx. 60) para verlas sin conexión.
const VERSION = 'v58';
const SHELL = `ecuanews-shell-${VERSION}`;
const DATA  = 'ecuanews-data-2';
const IMGS  = 'ecuanews-img-2'; // fijo: actualizar la app no vuelve a descargar las imágenes
const SHELL_FILES = ['./', 'index.html', 'app.css?v=4.6.2', 'app.js?v=4.6.2', 'enlaces.js?v=4.6.2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ecuanews-') && ![SHELL, DATA, IMGS].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function limitar(cacheName, max) {
  const c = await caches.open(cacheName);
  const keys = await c.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map(k => c.delete(k)));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 1) API de noticias: red primero, caché si no hay conexión
  if (url.pathname.startsWith('/api/')) {
    // Nunca se guardan rutas privadas o de administración
    if (/^\/api\/(admin|push|track|reportar)/.test(url.pathname)) return;
    // La respuesta del servidor se entrega SIEMPRE; guardarla es opcional y si falla no afecta a la página
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(DATA).then(c => c.put(req, copy)).then(() => limitar(DATA, 40)).catch(() => {}); }
          return res;
        })
        .catch(() => caches.match(req).then(r => r || new Response(JSON.stringify({ noticias: [], total: 0, error: 'Sin conexión con el servidor' }), {
          status: url.pathname.startsWith('/api/noticias') ? 200 : 503, headers: { 'Content-Type': 'application/json' }
        })))
    );
    return;
  }

  // Audio (música navideña): lo maneja el navegador directamente (necesita rangos de bytes; no se guarda en caché)
  if (/\.(mp3|m4a|ogg|wav)$/i.test(url.pathname)) return;

  // 2) Archivos propios: HTML/JS/config → red primero (siempre la versión nueva); imágenes → caché primero
  if (url.origin === self.location.origin) {
    const esImg = /\.(png|jpe?g|webp|svg|ico|gif)$/i.test(url.pathname);
    if (esImg) {
      e.respondWith(caches.match(req, { ignoreSearch: true }).then(cached => cached || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
        return res;
      })));
    } else {
      e.respondWith(fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })));
    }
    return;
  }

  // 3) Imágenes externas (portadas de noticias): caché primero, máximo 60
  if (req.destination === 'image') {
    e.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(IMGS).then(c => c.put(req, copy)).then(() => limitar(IMGS, 60));
        }
        return res;
      }).catch(() => cached))
    );
  }
});

// ── Notificaciones push (última hora) ──
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'EcuaNews', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'EcuaNews', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || 'ecuanews',
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  const propia = destino.startsWith(self.registration.scope);
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    // Enlace interno: reutiliza la ventana ya abierta de EcuaNews en vez de abrir otra
    if (propia) {
      const abierta = list.find(c => c.url.startsWith(self.registration.scope) && 'focus' in c);
      if (abierta) return abierta.focus();
    }
    return clients.openWindow(destino);   // la noticia es de otro sitio: se abre en una ventana nueva
  }));
});
