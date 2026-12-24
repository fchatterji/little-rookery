import { Component } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon } from './icons';
import { Bird, PIP } from './critters';
import { sfx, say, sayList, hush, canSpeak, autoSay } from '../core/sound';
import { me } from '../state/store';

// ---- routing: #/play/dot ----
export const go = (to: string) => { location.hash = to.replace(/^#/, ''); };
export function useRoute(): string[] {
  const get = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [r, set] = useState(get);
  useEffect(() => { const f = () => { hush(); set(get()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return r;
}

export function Btn({ children, onClick, href, kind = 'main', icon, disabled, big, label, class: cls }: { children?: ComponentChildren; onClick?: () => void; href?: string; kind?: 'main' | 'soft' | 'gold' | 'plain' | 'danger'; icon?: string; disabled?: boolean; big?: boolean; label?: string; class?: string }) {
  const c = `btn ${kind} ${big ? 'big' : ''} ${children ? '' : 'only'} ${cls ?? ''}`, inner = <>{icon && <Icon n={icon} size={big ? 26 : 22} />}{children && <span>{children}</span>}</>;
  return href ? <a class={c} href={href} aria-label={label} onClick={() => sfx('tap')}>{inner}</a> : <button type="button" class={c} disabled={disabled} aria-label={label} title={!children ? label : undefined} onClick={() => { sfx('tap'); onClick?.(); }}>{inner}</button>;
}
export function Top({ title, back, children, onBack, read }: { title: ComponentChildren; back?: string; /** A list page: offer to read the choices out loud. */ read?: boolean; onBack?: () => void; children?: ComponentChildren }) {
  return <header class="top">{(back || onBack) && <Btn kind="plain" icon="back" label="Back" href={onBack ? undefined : back} onClick={onBack} />}<h1>{title}</h1><div class="top-right">{read && <ReadPage />}{children}</div></header>;
}
/** *word* becomes bold. */
export const rich = (t: string) => t.split(/\*([^*]+)\*/).map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : x));

/** Says a line when it appears, for children who cannot read yet. */
export function Say({ text }: { text: string }) { useEffect(() => { autoSay(text); }, [text]); return null; }
/** Names the big things on a page one by one. Each lights up as it is read, so a child can tap the one they hear. */
export function readPage() {
  const main = document.querySelector('main'); if (!main) return;
  const all = [...main.querySelectorAll<HTMLElement>('.hero, .go, .card, .tile, .bot, .world-card, .today li, .items button, .chips button, .sides button, .rank-head, .toggle')].filter((e) => e.offsetWidth > 0);
  const name = (e: HTMLElement) => (e.querySelector('h2, span b, .talk b, b') ?? e).textContent!.replace(/\d+ \/ \d+$/, '').trim() || e.innerText; const off = () => document.querySelectorAll('.hear').forEach((e) => e.classList.remove('hear'));
  off(); sayList(main.querySelector('h1')?.textContent ?? '', all.map(name), (i) => { off(); if (i >= 0) { all[i].classList.add('hear'); all[i].scrollIntoView({ block: 'nearest' }); } });
}
export const ReadPage = () => (canSpeak && me()?.set.voice ? <Btn kind="plain" icon="sound" label="Read this page to me" onClick={readPage} /> : null);

export function Pip({ text, onSpeak, mood = 'happy', speak = true, read, children, who }: { text: string; /** What to say out loud when it is more than the text. */ read?: string; /** Reads more than one line, instead of `read`. */ onSpeak?: () => void; mood?: 'happy' | 'cheer' | 'think' | 'oops'; speak?: boolean; children?: ComponentChildren; who?: ComponentChildren }) {
  useEffect(() => { if (speak && !onSpeak) autoSay(read ?? text); }, [text]);
  return (
    <div class="pip"><div class="pip-face">{who ?? <Bird outfit={PIP} round={false} size="100%" mood={mood} />}</div>
      <div class="bubble"><p aria-live="polite">{rich(text)}</p>{children}{canSpeak && <button type="button" class="speak" aria-label="Read aloud" onClick={() => (onSpeak ? onSpeak() : say(read ?? text))}><Icon n="sound" size={20} /></button>}</div></div>
  );
}
export function Stars({ n, of = 3, size = 22 }: { n: number; of?: number; size?: number }) {
  return <span class="stars" role="img" aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 24 24" width={size} height={size} class={i < n ? 'on' : ''}><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" /></svg>)}</span>;
}
export function Bar({ v, max, color, label }: { v: number; max: number; color?: string; label?: string }) {
  return <div class="bar" role="progressbar" aria-label={label ?? 'Progress'} aria-valuenow={Math.min(v, max)} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${Math.min(100, (100 * v) / Math.max(1, max))}%`, background: color }} /></div>;
}
export function Sheet({ children, onClose, label, wide }: { children: ComponentChildren; onClose?: () => void; label: string; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null; const el = ref.current!; (el.querySelector<HTMLElement>('.btn.main, .btn.gold') ?? el.querySelector<HTMLElement>('.btn, input') ?? el).focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'Tab') { const f = [...el.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,select,textarea')]; if (!f.length) return; const a = document.activeElement; if (!el.contains(a)) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', k); return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, []);
  return <div class="veil" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}><div ref={ref} class={`sheet ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{onClose && <button type="button" class="x" aria-label="Close" onClick={onClose}><Icon n="close" size={20} /></button>}{children}</div></div>;
}
const CONF = ['#ef6351', '#f5a524', '#ffe066', '#71a84d', '#3a86c8', '#7d4fb0'];
export function Confetti() {
  const bits = useRef(Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * 100, d: Math.random() * 0.6, t: 1.8 + Math.random() * 1.4, r: Math.random() * 720 - 360, c: CONF[i % 6], w: 7 + Math.random() * 7 })));
  return <div class="confetti" aria-hidden="true">{bits.current.map((b, i) => <i key={i} style={{ left: b.x + '%', background: b.c, width: b.w + 'px', height: b.w * 0.6 + 'px', animationDelay: b.d + 's', animationDuration: b.t + 's', '--r': b.r + 'deg' }} />)}</div>;
}
export function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren }) {
  return <label class="toggle"><span>{children}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => { set((e.target as HTMLInputElement).checked); sfx('tap'); }} /><b /></label>;
}
export const Loading = ({ text = 'Getting things ready...' }: { text?: string }) => <div class="loading"><Bird outfit={PIP} round={false} size={90} mood="think" /><p>{text}</p></div>;
export const Trouble = ({ again, text = 'I could not open the puzzle box. Check the internet and try again.' }: { again: () => void; text?: string }) => <div class="loading"><Bird outfit={PIP} round={false} size={90} mood="oops" /><p>{text}</p><Btn onClick={again} icon="again">Try again</Btn></div>;
/** If a screen breaks, the child still gets a way home. */
export class Safe extends Component<{ children: ComponentChildren }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() { return this.state.bad ? <main class="page finish"><Bird outfit={PIP} round={false} size={150} mood="oops" /><h1>Oops, something fell over</h1><p>Your stars and gems are safe.</p><div class="row center"><Btn big href="#/">Fly home</Btn><Btn big kind="soft" href="#/play">Play a game</Btn></div></main> : this.props.children; }
}
/** With a keyboard or a screen reader, focus must not get lost when a button goes away. It moves to the board, the next big button or the page title. */
export function keepFocus() {
  let keys = false; const lost = () => { const a = document.activeElement; return !a || a === document.body || (a.matches('.board:not(.live)') && !!document.querySelector('.side .btn.big')); };
  const find = () => { if (!lost()) return; const m = document.querySelector('.sheet') ?? document.querySelector('main'); if (!m) return; const t = m.querySelector<HTMLElement>('.board.live') ?? m.querySelector<HTMLElement>('.side .btn.big, .finish .btn, .loading .btn, .sheet .btn, .welcome .btn.gold, .option') ?? m.querySelector<HTMLElement>('h1, h2'); if (!t) return; if (/^H/.test(t.tagName)) t.tabIndex = -1; t.focus({ preventScroll: !t.matches('.btn') }); };
  const soon = () => { for (const ms of [60, 350, 900, 1300]) setTimeout(find, ms); };
  document.addEventListener('keydown', (e) => { keys = true; if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') soon(); });
  document.addEventListener('pointerdown', () => { keys = false; });
  window.addEventListener('hashchange', () => { if (keys) soon(); });
}
/** Loads something and shows a friendly message if it fails. */
export function useLoad<T>(f: () => Promise<T>, deps: unknown[]): [T | null, boolean, () => void] {
  const [v, set] = useState<T | null>(null), [bad, setBad] = useState(false), [n, setN] = useState(0);
  useEffect(() => { let on = true; set(null); setBad(false); f().then((x) => on && set(() => x)).catch(() => on && setBad(true)); return () => { on = false; }; }, [...deps, n]);
  return [v, bad, () => setN(n + 1)];
}
