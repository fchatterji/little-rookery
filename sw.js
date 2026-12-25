// Offline support. The build fills in the version and the file list.
const CACHE = 'little-rookery-1998e62b5f', FILES = ["./","assets/Learn-DYarlxu0.js","assets/Me-BvFYRZ5u.js","assets/Openings-9mqckXiv.js","assets/Play-BhgYPPVC.js","assets/Puzzles-JJygsbL2.js","assets/Steps-M7sQ3VIC.js","assets/Train-HH7yfpQn.js","assets/all-C0XG93dT.js","assets/engine-JFvpuKf5.js","assets/index-C-CD0PNV.js","assets/index-DwQF1Ws4.css","assets/older-BpebQAgp.js","assets/story-B2GmfjDc.js","assets/themes-ByLfDLLz.js","assets/worker-D0qc7GZm.js","data/puzzles.txt","data/riddles.txt","data/worlds.txt","fonts/andika-latin-400-normal.woff2","fonts/andika-latin-700-normal.woff2","fonts/grandstander-latin-600-normal.woff2","fonts/grandstander-latin-800-normal.woff2","icons/apple.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","icons/mask-512.png","manifest.webmanifest"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('little-rookery-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true, ignoreVary: true }); return hit ?? fetch(e.request); }));
});
