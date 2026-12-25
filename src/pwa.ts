import { useEffect, useState } from 'preact/hooks';
import { exportSave, today } from './state/store';
type Prompt = Event & { prompt: () => Promise<void> };
let saved: Prompt | null = null; const subs = new Set<() => void>(); const ping = () => subs.forEach((f) => f());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e as Prompt; ping(); });
window.addEventListener('appinstalled', () => { saved = null; ping(); });
export const canInstall = () => !!saved;
export async function install() { const s = saved; saved = null; await s?.prompt(); ping(); }
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Gives a file to the person. On an iPhone or iPad a download can go nowhere, above all from the Home Screen, so there the share sheet opens, which has "Save to Files". */
export async function giveFile(text: string, name: string, type: string): Promise<'saved' | 'shared' | 'no'> {
  if (isIos()) for (const t of [type, 'text/plain']) {
    const files = [new File([text], name, { type: t })]; if (!navigator.canShare?.({ files })) continue;
    try { await navigator.share({ files }); return 'shared'; } catch (e) { if ((e as Error).name === 'AbortError') return 'no'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); return 'saved';
}
export const saveBackup = () => giveFile(exportSave(), `little-rookery-${today()}.json`, 'application/json');
let ready: ServiceWorker | null = null; let offline = false;
export function useInstall() { const [, s] = useState(0); useEffect(() => { const f = () => s((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return { update: ready, offline }; }
export function applyUpdate() { ready?.postMessage('go'); }
export function startPwa() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  let had = !!navigator.serviceWorker.controller, reloading = false; // the very first one takes over quietly, any later one is an update
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) had = true; else if (!reloading) { reloading = true; location.reload(); } });
  const start = async () => {
    try {
      const r = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL });
      const watch = (w: ServiceWorker | null) => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { ready = w; ping(); } if (w.state === 'activated') { offline = true; ping(); } }; w.addEventListener('statechange', f); f(); };
      if (r.active) offline = true; watch(r.waiting); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); ping();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void r.update().catch(() => {}); });
    } catch { /* still works online */ }
  };
  if (document.readyState === 'complete') void start(); else window.addEventListener('load', start);
}
