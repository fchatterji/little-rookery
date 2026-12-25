import { useLayoutEffect, useRef } from 'preact/hooks';
import { calm } from '../anim/loop';
import { glide } from '../anim/keys';

/** What a list shows has changed: its things come up one after the other, like a wave. The first time only when the page itself does not do it (`first`). */
export function useWave<T extends HTMLElement>(key: unknown, sel = ':scope > *', first = false) {
  const ref = useRef<T>(null), seen = useRef(first);
  useLayoutEffect(() => {
    if (!seen.current) { seen.current = true; return; } if (calm() || !ref.current) return; const H = innerHeight; let n = 0;
    for (const e of ref.current.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue; if (n > 40) break; glide(e, (k) => ({ scale: String(+Math.max(0.01, 0.4 + 0.6 * k).toFixed(3)), translate: `0 ${(26 * (1 - k)).toFixed(1)}px`, opacity: Math.min(1, k * 4) }), { hz: 3.2, z: 0.52, delay: 10 + n++ * 22 }); }
  }, [key]);
  return ref;
}
