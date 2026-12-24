// Small things that several screens share. They are here so that one screen does not have to bring another with it.
import { RANKS } from '../content/lessons';
import { Icon } from './icons';
import { sfx } from '../core/sound';

/** `n` percent of the colour a, the rest b. Drawings cannot use color-mix(): where Safari does not know it, they turn black. */
export const mix = (a: string, n: number, b = '#22304a') => '#' + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * n + parseInt(b.slice(i, i + 2), 16) * (100 - n)) / 100).toString(16).padStart(2, '0')).join('');

export function Card({ to, icon, c, t, d, done, art }: { to: string; icon?: string; c: string; t: string; d: string; done?: boolean; art?: preact.ComponentChildren }) {
  return <a class="card" href={to} style={{ '--c': c }} onClick={() => sfx('tap')}><span class="card-ic">{art ?? <Icon n={icon!} size={32} />}</span><span><b>{t}</b><small>{d}</small></span>{done && <Icon n="check" class="done" />}</a>;
}

/** A little picture that grows from egg to rook as the ranks go up. */
export function NestEgg({ i, size = 56 }: { i: number; size?: number }) {
  const c = RANKS[i].color;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="32" cy="32" r="31" fill="#fff" /><g stroke="#22304a" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">
        {i === 0 && <><path d="M32 12c9 0 14 12 14 20a14 14 0 0 1-28 0c0-8 5-20 14-20z" fill={c} /><circle cx="27" cy="28" r="2.500" fill="#fff" stroke="none" /><circle cx="37" cy="34" r="3" fill="#fff" stroke="none" /></>}
        {i === 1 && <><circle cx="32" cy="27" r="12" fill={c} /><path d="M17 32l5 5 5-5 5 5 5-5 5 5 5-5c0 10-6 16-15 16s-15-6-15-16z" fill="#fff" /><circle cx="28" cy="25" r="1.600" fill="#22304a" /><circle cx="36" cy="25" r="1.600" fill="#22304a" /><path d="M30 29h4l-2 3z" fill="#fff" /></>}
        {i >= 2 && <><path d={['M14 34q-4-8 0-12 6 2 10 8M50 34q4-8 0-12-6 2-10 8', 'M16 32Q6 26 6 16q12 2 20 12M48 32q10-6 10-16-12 2-20 12', 'M16 32Q4 28 3 14q14 0 24 14M48 32q12-4 13-18-14 0-24 14', 'M16 34Q4 30 2 14q14 0 25 14M48 34q12-4 14-20-14 0-25 14', 'M16 36Q2 32 1 12q15 0 26 16M48 36q14-4 15-24-15 0-26 16'][i - 2]} fill={c} /><path d="M32 18c10 0 14 8 14 16s-5 14-14 14-14-6-14-14 4-16 14-16z" fill={c} /><path d="M32 30c6 0 9 4 9 9s-4 9-9 9-9-4-9-9 3-9 9-9z" fill="#fff" stroke="none" opacity=".8" /><circle cx="27" cy="27" r="1.700" fill="#22304a" /><circle cx="37" cy="27" r="1.700" fill="#22304a" /><path d="M29 31h6l-3 4z" fill="#f5b52e" /></>}
        {i > 4 && <path d="M23 18l-2-10 6 4 5-6 5 6 6-4-2 10z" fill="#f5b52e" />}
      </g>
    </svg>
  );
}
