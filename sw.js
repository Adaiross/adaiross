const CACHE = "adaiross-games-v41";
const PETITS = ["./", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon-32.png"];
self.addEventListener("install", event => {
  // on garde aussi la version ouverte pendant l'installation, pour qu'elle marche hors ligne dès la première visite
  event.waitUntil(Promise.all([caches.open(CACHE), self.clients.matchAll({ includeUncontrolled: true, type: "window" })]).then(([cache, pages]) => {
    const ouvertes = pages.map(p => new URL(p.url)).map(u => u.origin + u.pathname);
    return Promise.all([...new Set(PETITS.concat(ouvertes))].map(f => cache.add(f).catch(() => {})));
  }));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Réseau d'abord (pour toujours avoir la dernière version), cache si hors ligne.
// Chaque version du site est gardée après sa première ouverture, sans les paramètres d'invitation.
self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const key = url.origin + url.pathname;
  event.respondWith(
    fetch(req).then(response => {
      if (response.ok && !response.redirected) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(key, copy)).catch(() => {});
      }
      return response;
    }).catch(() => caches.match(key).then(c => c || Response.error()))
  );
});
