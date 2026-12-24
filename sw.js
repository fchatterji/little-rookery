// Offline support. The build fills in the version and the file list.
const CACHE = 'little-rookery-458fbf3cd2', FILES = ["./","assets/index-BnteCJjj.js","assets/index-kbGFDu_s.css","assets/worker-DKEj9qEc.js","data/puzzles.txt","data/worlds.txt","fonts/andika-latin-400-normal.woff2","fonts/andika-latin-700-normal.woff2","fonts/grandstander-latin-600-normal.woff2","fonts/grandstander-latin-800-normal.woff2","icons/apple.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/mask-512.png","manifest.webmanifest"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('little-rookery-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }); return hit ?? fetch(e.request); }));
});
