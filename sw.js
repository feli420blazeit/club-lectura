// Club de lectura: guarda una copia de la app en el teléfono para que abra sin internet.
// Con internet usa siempre la versión más nueva; sin internet usa la copia guardada.
const PREFIJO = 'club-de-lectura-';
const CACHE = PREFIJO + 'v1';
const ARCHIVOS = ['./', 'index.html', 'manifest.json', 'icono.png', 'regalo.png'];
const LETRAS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

// Al instalarse, guarda los archivos de la app
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

// Al activarse, borra solo las copias viejas de esta app
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// En cada pedido: primero internet, y si falla, la copia guardada
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const esDeLaApp = e.request.url.startsWith(self.registration.scope);
  if (e.request.method !== 'GET' || !(esDeLaApp || LETRAS.includes(url.origin))) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()).catch(() => {}));
      return res;
    } catch {
      const copia = await cache.match(e.request, { ignoreSearch: esDeLaApp });
      if (copia) return copia;
      if (e.request.mode === 'navigate') return (await cache.match('./')) || Response.error();
      return Response.error();
    }
  })());
});
