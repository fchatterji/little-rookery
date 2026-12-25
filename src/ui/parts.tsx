// The game comes in parts, so that the first screen is there quickly. The other parts follow while nobody is waiting.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Loading, Trouble } from './common';

const PARTS: (() => Promise<unknown>)[] = [];
/** One part. What comes back gives the screens in it, each of which waits for the part if it is not here yet. */
export function part<M extends object>(get: () => Promise<M>) {
  let m: M | null = null, run: Promise<M> | null = null;
  const load = () => (run ??= get().then((x) => (m = x), (e) => { run = null; throw e; })); PARTS.push(load);
  const pick = <K extends keyof M>(name: K) => ((q: object) => {
    const [, here] = useState(false), [bad, setBad] = useState(false), had = !!m; // it can arrive between drawing and the effect
    useEffect(() => { let on = true; if (!had) load().then(() => { if (on) { here(true); dispatchEvent(new Event('page-here')); } }, () => on && setBad(true)); return () => { on = false; }; }, []);
    const C = m?.[name] as ComponentType<any> | undefined; return C ? <C {...q} /> : bad ? <Lost /> : <Soon />;
  }) as unknown as M[K];
  return Object.assign(pick, { load, here: () => !!m });
}
export type Part = { load: () => Promise<unknown>; here: () => boolean };
/** Nothing at first: most parts are here before anybody can read a word. */
function Soon() { const [on, set] = useState(false); useEffect(() => { const t = setTimeout(() => set(true), 300); return () => clearTimeout(t); }, []); return on ? <Loading /> : null; }
/** A part is gone when a new version came out while the game was open. Loading the page again brings the new one. */
function Lost() {
  const [again] = useState(() => { try { const t = Number(sessionStorage.getItem('lost')); sessionStorage.setItem('lost', String(Date.now())); return navigator.onLine && Date.now() - t > 60000; } catch { return false; } });
  useEffect(() => { if (again) location.reload(); }, []);
  return again ? null : <Trouble text="This page did not come. Check the internet and try again." again={() => location.reload()} />;
}
const idle = () => new Promise<void>((f) => ('requestIdleCallback' in window ? window.requestIdleCallback(() => f(), { timeout: 2000 }) : setTimeout(f, 200))); // Safari has no idle callback
export async function loadParts() { for (const f of PARTS) { await idle(); await f().catch(() => {}); } }
