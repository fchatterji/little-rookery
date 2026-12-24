import { useEffect, useState } from 'preact/hooks';
type Prompt = Event & { prompt: () => Promise<void> };
let saved: Prompt | null = null; const subs = new Set<() => void>(); const ping = () => subs.forEach((f) => f());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e as Prompt; ping(); });
window.addEventListener('appinstalled', () => { saved = null; ping(); });
export const canInstall = () => !!saved;
export async function install() { const s = saved; saved = null; await s?.prompt(); ping(); }
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let ready: ServiceWorker | null = null; let offline = false;
export function useInstall() { const [, s] = useState(0); useEffect(() => { const f = () => s((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return { update: ready, offline }; }
export function applyUpdate() { ready?.postMessage('go'); }
export function startPwa() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  const had = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  window.addEventListener('load', async () => {
    try {
      const r = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL });
      const watch = (w: ServiceWorker | null) => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { ready = w; ping(); } if (w.state === 'activated') { offline = true; ping(); } }; w.addEventListener('statechange', f); f(); };
      if (r.active) offline = true; watch(r.waiting); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); ping();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void r.update().catch(() => {}); });
    } catch { /* still works online */ }
  });
}
