import { Component, cloneElement, isValidElement } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon } from './icons';
import { Bird, Critter, PIP, type Mood } from './critters';
import { useTalk, useSeen, calm, burst, middle } from './motion';
import { lean, rest, type Turn } from '../anim/turn';
import { sfx, say, sayList, hush, canSpeak, autoSay } from '../core/sound';
import { leaving, me, updateSave, type Outfit } from '../state/store';

// ---- routing: #/play/dot ----
export const go = (to: string) => { location.hash = to.replace(/^#/, ''); };
const TAB = ['', 'learn', 'puzzles', 'play', 'train', 'me'], DEEP: Record<string, number> = { world: 2, certificate: 2, setup: 2, game: 3, review: 3, replay: 3, show: 2 };
const depth = (r: string[]) => (TAB.includes(r[0] ?? '') ? 0 : (DEEP[r[0]] ?? 1) + ((r[0] === 'world' || r[0] === 'friend') && r[2] !== undefined ? 1 : 0));
/** How a new page comes: deeper in, back out, or along the row it stands in. */
export function wayTo(a: string[], b: string[]): Turn { const x = depth(a), y = depth(b); if (y !== x) return y > x ? 'in' : 'out'; return x || TAB.indexOf(b[0] ?? '') > TAB.indexOf(a[0] ?? '') ? 'on' : 'back'; }
/** Which tab a page belongs to. */
export const GROUP: Record<string, string> = { shows: '', show: '', lesson: 'learn', notebook: 'learn', warmup: 'learn', test: 'learn', certificate: 'learn', worlds: 'puzzles', world: 'puzzles', story: 'puzzles', riddles: 'puzzles', riddle: 'puzzles', practice: 'puzzles', themes: 'puzzles', daily: 'puzzles', missed: 'puzzles', race: 'puzzles', survival: 'puzzles', setup: 'play', friend: 'play', game: 'play', games: 'play', review: 'play', replay: 'play', board: 'play', again: 'play', openings: 'play', gym: 'train', vision: 'train', words: 'train', shop: 'me', badges: 'me' };
/** Along the row of tabs, for a page that has nothing it could close into. */
export function rowTo(a: string[], b: string[]): Turn { const x = TAB.indexOf(GROUP[a[0]] ?? a[0] ?? ''), y = TAB.indexOf(GROUP[b[0]] ?? b[0] ?? ''); return depth(b) || x < 0 || x === y ? null : y > x ? 'on' : 'back'; }
const plain = (x: string) => { try { return decodeURIComponent(x); } catch { return x; } };
const routeNow = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(plain);
/** After the next picture, so that what is already moving gets away first. A page that is out of sight has no pictures. */
const nextPicture = (f: () => void) => { let done = false; const g = () => { if (!done) { done = true; f(); } }; requestAnimationFrame(() => setTimeout(g)); setTimeout(g, 120); };
/** The page to show. The old one stays until what the new one needs is here: `need` gives something to wait for. */
export function useRoute(need: (r: string[]) => Promise<unknown> | null = () => null): string[] {
  const [r, set] = useState(routeNow), shown = useRef(r), n = useRef(0);
  useEffect(() => {
    leaving.now = () => routeNow().join('/') !== shown.current.join('/');
    const f = () => {
      hush(); const now = routeNow(), my = ++n.current, show = () => { if (my !== n.current) return; shown.current = now; set(now); };
      if (!leaving.now()) { rest(); updateSave(() => {}); return; } const wait = need(now); lean(wayTo(shown.current, now));
      if (!wait && calm()) show(); else if (!wait) nextPicture(show); else void Promise.race([wait.catch(() => {}), new Promise((g) => setTimeout(g, 900))]).then(() => (calm() ? show() : nextPicture(show)));
    };
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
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
/** The main part of the page that is there, not of one that is on its way out. */
const mainPart = () => [...document.querySelectorAll<HTMLElement>('main, [role=main]')].find((e) => !e.closest('.pg-old')) ?? null;
/** Names the big things on a page one by one. Each lights up as it is read, so a child can tap the one they hear. */
export function readPage() {
  const main = mainPart(); if (!main) return;
  const all = [...main.querySelectorAll<HTMLElement>('.hero, .place, .plank, .card, .tile, .bot, .world-card, .today li, .items button, .chips button, .sides button, .rank-head, .chap-head, .toggle')].filter((e) => e.offsetWidth > 0);
  const name = (e: HTMLElement) => (e.querySelector('h2, span b, .talk b, b') ?? e).textContent!.replace(/\d+ \/ \d+$/, '').trim() || e.innerText; const off = () => document.querySelectorAll('.hear').forEach((e) => e.classList.remove('hear'));
  off(); sayList(main.querySelector('h1')?.textContent ?? '', all.map(name), (i) => { off(); if (i >= 0) { all[i].classList.add('hear'); all[i].scrollIntoView({ block: 'nearest' }); } });
}
export const ReadPage = () => (canSpeak && me()?.set.voice ? <Btn kind="plain" icon="sound" label="Read this page to me" onClick={readPage} /> : null);

/** Somebody says something. Pip, or whoever is given as `who`: a friend gets the mood and moves the mouth too. */
export function Pip({ text, onSpeak, mood = 'happy', speak = true, read, children, who }: { text: string; /** What to say out loud when it is more than the text. */ read?: string; /** Reads more than one line, instead of `read`. */ onSpeak?: () => void; mood?: Mood; speak?: boolean; children?: ComponentChildren; who?: ComponentChildren }) {
  useEffect(() => { if (speak && !onSpeak) autoSay(read ?? text); }, [text]);
  const [again, setAgain] = useState(0), talk = useTalk(text + '\u200b'.repeat(again % 3));
  const face = isValidElement(who) && typeof who.type === 'function' ? cloneElement(who as preact.VNode<any>, { talk, mood: (who.props as any).mood ?? mood }) : who;
  return (
    <div class="pip"><div class="pip-face">{face ?? <Bird outfit={PIP} round={false} size="100%" mood={mood} talk={talk} />}</div>
      <div class="bubble"><p aria-live="polite"><span key={text} class="line">{rich(text)}</span></p>{children}{canSpeak && <button type="button" class={`speak ${talk ? 'on' : ''}`} aria-label="Read aloud" onClick={() => { setAgain(again + 1); if (onSpeak) onSpeak(); else say(read ?? text); }}><Icon n="sound" size={20} /></button>}</div></div>
  );
}
/** The bird of the child, happy about something that is finished. With rays when it is worth a party. */
export const Cheer = ({ outfit, rays = true }: { outfit: Outfit; rays?: boolean }) => <div class="cheer-spot">{rays && <i class="sunrays" />}<Bird outfit={outfit} round={false} size="100%" mood="cheer" /></div>;
/** Big stars land one after the other. */
export function Stars({ n, of = 3, size = 22, land = size >= 44 }: { n: number; of?: number; size?: number; land?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (!land) return; if (calm()) { if (n) sfx('star'); return; } const T = Array.from({ length: n }, (_, i) => setTimeout(() => { sfx('star'); burst(middle(ref.current?.children[i]), { r: size * 0.9, size: size * 0.28 }); }, 640 + i * 380)); return () => T.forEach(clearTimeout); }, []);
  return <span ref={ref} class={`stars ${land ? 'land' : ''}`} role="img" aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 24 24" width={size} height={size} class={i < n ? 'on' : ''}><path d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" />{land && i < n && <path class="lit" style={{ animationDelay: `${0.42 + i * 0.38}s` }} d="M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z" />}</svg>)}</span>;
}
export function Bar({ v, max, color, label }: { v: number; max: number; color?: string; label?: string }) {
  return <div class="bar" role="progressbar" aria-label={label ?? 'Progress'} aria-valuenow={Math.min(v, max)} aria-valuemin={0} aria-valuemax={max}><i style={{ transform: `translateX(${Math.min(100, (100 * v) / Math.max(1, max)) - 100}%)`, background: color }} /></div>;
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
  // On its way out a picture of the sheet stays for a moment. It cannot be touched and holds nothing up.
  useLayoutEffect(() => { const v = ref.current!.parentElement!; return () => { if (calm() || !v.isConnected || v.closest('.pg-old')) return; const g = v.cloneNode(true) as HTMLElement; g.className = 'veil gone'; g.firstElementChild!.className = 'sheet-gone' + (wide ? ' wide' : ''); g.setAttribute('aria-hidden', 'true'); g.inert = true; g.querySelectorAll('[role],[id]').forEach((e) => { e.removeAttribute('role'); e.removeAttribute('id'); }); g.querySelectorAll('.confetti').forEach((e) => e.remove()); document.body.append(g); setTimeout(() => g.remove(), 200); }; }, []);
  return <div class="veil" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}><div ref={ref} class={`sheet ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{onClose && <button type="button" class="x" aria-label="Close" onClick={onClose}><Icon n="close" size={20} /></button>}{children}</div></div>;
}
const CONF = ['#ef6351', '#f5a524', '#ffd84d', '#5fae54', '#3a86c8', '#9a62c7', '#f48fb1'];
/** Two poppers, one from each side. Paper, streamers, stars and small feathers fly up, slow down and flutter to the ground. */
export function Confetti({ n = 54, delay = 0 }: { n?: number; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null), bits = useRef(Array.from({ length: n }, (_, i) => ({ c: CONF[i % 7], k: i % 9 === 0 ? 'star' : i % 7 === 0 ? 'plume' : i % 5 === 0 ? 'curl' : 'paper', w: 8 + Math.random() * 7 })));
  useEffect(() => {
    const box = ref.current; if (!box || calm()) return; const W = innerWidth, H = innerHeight, all = [...box.children].map((e, i) => {
      const left = i % 2 === 0, x0 = left ? -30 : W + 30, y0 = H * 0.72, vx = (left ? 1 : -1) * W * (0.25 + Math.random() * 0.75), vy = H * (0.75 + Math.random() * 0.75), spin = (Math.random() - 0.5) * 1100, flip = 500 + Math.random() * 900, sway = 14 + Math.random() * 26, f0 = Math.random() * 6, T = 2.6 + Math.random() * 1.1, K = 14;
      // Air slows them down: fast at first, then a gentle fall from side to side.
      const at = (t: number) => { const s = 1 - Math.exp(-2.4 * t), x = x0 + vx * s + Math.sin(t * 3 + f0) * sway * Math.min(1, t), y = y0 - vy * s + H * 0.34 * t * Math.min(1.300, t); return `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(spin * s).toFixed(0)}deg) rotateX(${((flip * t) % 3600).toFixed(0)}deg)`; };
      return e.animate(Array.from({ length: K + 1 }, (_, k) => ({ transform: at((k / K) * T), opacity: k > K - 2 ? (K - k) / 2 : 1 })), { duration: T * 1000, delay: delay + Math.random() * 160, fill: 'both' });
    });
    return () => all.forEach((a) => a.cancel());
  }, []);
  return <div ref={ref} class="confetti" aria-hidden="true">{bits.current.map((b, i) => <i key={i} class={b.k} style={{ color: b.c, width: b.w + 'px', height: (b.k === 'paper' ? b.w * 0.62 : b.w * 1.4) + 'px' }}>{b.k === 'star' ? <svg viewBox="0 0 24 24"><path d="M12 1l3.200 7 7.600.9-5.600 5.200 1.500 7.500L12 17.900l-6.700 3.700 1.500-7.500L1.200 8.900 8.800 8z" fill="currentColor" /></svg> : b.k === 'curl' ? <svg viewBox="0 0 12 24"><path d="M3 1q8 4 3 8t3 8-3 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg> : b.k === 'plume' ? <svg viewBox="0 0 12 24"><path d="M6 1q7 8 1 17l-1 5-1-5Q-1 9 6 1z" fill="currentColor" /></svg> : null}</i>)}</div>;
}
export function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren }) {
  return <label class="toggle"><span>{children}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => { set((e.target as HTMLInputElement).checked); sfx('tap'); }} /><b /></label>;
}
/** Some pages show nothing but this at first. Then it is the main part of the page. */
const useMain = (ref: { current: HTMLElement | null }) => useLayoutEffect(() => { if (!ref.current!.closest('main')) ref.current!.setAttribute('role', 'main'); }, []);
/** Pip walks on the spot. This only shows when something takes a while. When it takes long there is a way out, because a page with a board has no menu on a phone. */
export const Loading = ({ text = 'Getting things ready...' }: { text?: string }) => {
  const ref = useSeen<HTMLDivElement>(), [long, setLong] = useState(false); useEffect(() => { const t = setTimeout(() => setLong(true), 7000); return () => clearTimeout(t); }, []); useMain(ref);
  return <div ref={ref} class="loading waiting"><Bird outfit={PIP} round={false} size={110} move="walk" /><i class="ground" /><p>{long ? 'This takes a while. The internet is slow today.' : text}</p>{long && <Btn href="#/" kind="soft" icon="home">Fly home</Btn>}</div>;
};
export const Trouble = ({ again, text = 'I could not open the puzzle box. Check the internet and try again.' }: { again: () => void; text?: string }) => { const ref = useRef<HTMLDivElement>(null); useMain(ref); return <div ref={ref} class="loading"><Bird outfit={PIP} round={false} size={120} mood="oops" /><p role="alert">{text}</p><Btn onClick={again} icon="again">Try again</Btn><Btn href="#/" kind="plain">Fly home</Btn></div>; };
/** If a screen breaks, the child still gets a way home. */
export class Safe extends Component<{ children: ComponentChildren }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() { return this.state.bad ? <main class="page finish"><Bird outfit={PIP} round={false} size={150} mood="oops" /><h1>Oops, something fell over</h1><p>Your stars and gems are safe.</p><div class="row center"><Btn big href="#/">Fly home</Btn><Btn big kind="soft" href="#/play">Play a game</Btn></div></main> : this.props.children; }
}
/** With a keyboard or a screen reader, focus must not get lost when a button goes away. It moves to the board, the next big button or the page title. */
export function keepFocus() {
  let keys = false; const lost = () => { const a = document.activeElement; return !a || a === document.body || (a.matches('.board:not(.live)') && !!mainPart()?.querySelector('.side .btn.big')); };
  const find = () => { if (!lost()) return; const m = [...document.querySelectorAll('.sheet')].find((e) => !e.closest('.pg-old')) ?? mainPart(); if (!m) return; const t = m.querySelector<HTMLElement>('.board.live') ?? m.querySelector<HTMLElement>('.side .btn.big, .finish .btn, .loading .btn, .sheet .btn, .welcome .btn.gold, .option') ?? m.querySelector<HTMLElement>('h1, h2'); if (!t) return; if (/^H/.test(t.tagName)) t.tabIndex = -1; t.focus({ preventScroll: !t.matches('.btn') }); };
  const soon = () => { for (const ms of [60, 350, 900, 1300]) setTimeout(find, ms); };
  document.addEventListener('keydown', (e) => { keys = true; if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') soon(); });
  document.addEventListener('pointerdown', () => { keys = false; });
  // A new page tells its name: in the title of the window, and to a screen reader, which hears nothing when the button it was on is gone.
  const name = () => { const h = mainPart()?.querySelector<HTMLElement>('h1'), t = h?.textContent?.trim(); document.title = t && location.hash.length > 2 ? `${t} · Little Rookery` : 'Little Rookery'; if (h && !keys && lost()) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  const here = () => { if (keys) soon(); for (const ms of [250, 1000]) setTimeout(name, ms); }; window.addEventListener('hashchange', here); window.addEventListener('page-here', here); setTimeout(name, 600);
}
/** Children tap twice, and hold a key down. When the first tap already changed the page under the finger, the second one was not meant for what is there now. */
export function oneTap() {
  let last = { t: -1e4, x: 0, y: 0, on: null as Element | null };
  const thing = (e: Element | null) => e?.closest('button, a, input, label, .board') ?? null;
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.detail) return; // from a keyboard or a screen reader
    const on = thing(e.target as Element);
    if (e.timeStamp - last.t < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30 && on && on !== last.on && thing(document.elementFromPoint(last.x, last.y)) !== last.on) { e.preventDefault(); e.stopPropagation(); return; }
    last = { t: e.timeStamp, x: e.clientX, y: e.clientY, on };
  }, true);
  for (const x of ['keydown', 'change']) document.addEventListener(x, () => { last.t = -1e4; }, true); // something else came in between, so this is no double tap
  document.addEventListener('touchstart', () => {}, { passive: true }); // an iPhone shows a button going down only when somebody listens
  document.addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && (e.target as Element).matches('button, a')) e.preventDefault(); }, true);
}
/** Loads something and shows a friendly message if it fails. */
export function useLoad<T>(f: () => Promise<T>, deps: unknown[]): [T | null, boolean, () => void] {
  const [v, set] = useState<T | null>(null), [bad, setBad] = useState(false), [n, setN] = useState(0);
  useEffect(() => { let on = true; set(null); setBad(false); f().then((x) => on && set(() => x)).catch(() => on && setBad(true)); return () => { on = false; }; }, [...deps, n]);
  return [v, bad, () => setN(n + 1)];
}
