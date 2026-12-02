// Mr Gifts Administración - service worker v3
// - NUNCA toca las peticiones a Supabase (datos y fotos siempre vienen de internet).
// - Archivos de la app: primero internet, y si no hay, la copia guardada (así los cambios llegan solos).
// - Librería de Supabase (CDN): se guarda una vez y se reutiliza.
const CACHE = "mrgifts-v4";
const LIBRERIA = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.101.0/dist/umd/supabase.js";
const ARCHIVOS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.all([
        c.addAll(ARCHIVOS).catch(() => {}),
        c.add(new Request(LIBRERIA, { mode: "no-cors" })).catch(() => {})
      ])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {              // archivos de la app
    e.respondWith(
      fetch(req).then(resp => {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(req, copia));
        return resp;
      }).catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
    );
    return;
  }
  if (req.url === LIBRERIA) {                              // librería de Supabase
    e.respondWith(
      caches.match(req).then(r => r || fetch(req).then(resp => {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(req, copia));
        return resp;
      }))
    );
  }
  // Todo lo demás (Supabase, fotos, etc.) pasa directo a internet.
});
