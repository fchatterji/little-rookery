import { Component, cloneElement, isValidElement } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon } from './icons';
import { Bird, Critter, PIP, type Mood } from './critters';
import { useTalk, useSeen, calm } from './motion';
import { lean, rest, isFresh, type Turn } from '../anim/turn';
import { glide, pose } from '../anim/keys';
import { burst, mid } from '../anim/particles';
import { feel, hit, HIT, jump, mark, party, slam, starAt } from '../anim/joy';
import { lookAt, perform } from '../anim/actor';
import { sfx, say, sayList, hush, canSpeak, autoSay } from '../core/sound';
import { leaving, me, updateSave, type Outfit } from '../state/store';

// ---- routing: #/play/dot ----
export const go = (to: string) => { location.hash = to.replace(/^#/, ''); };
const TAB = ['', 'learn', 'puzzles', 'play', 'train', 'me'], DEEP: Record<string, number> = { world: 2, certificate: 2, setup: 2, game: 3, review: 3, replay: 3, show: 2 };
const depth = (r: string[]) => (TAB.includes(r[0] ?? '') || r[0] === 'hatch' ? 0 : (DEEP[r[0]] ?? 1) + ((r[0] === 'world' || r[0] === 'friend') && r[2] !== undefined ? 1 : 0));
/** How a new page comes: deeper in, back out, or along the row it stands in. */
export function wayTo(a: string[], b: string[]): Turn { const x = depth(a), y = depth(b); if (y !== x) return y > x ? 'in' : 'out'; return x || TAB.indexOf(b[0] ?? '') > TAB.indexOf(a[0] ?? '') ? 'on' : 'back'; }
/** Which tab a page belongs to. */
export const GROUP: Record<string, string> = { hatch: '', shows: '', show: '', lesson: 'learn', notebook: 'learn', warmup: 'learn', test: 'learn', certificate: 'learn', worlds: 'puzzles', world: 'puzzles', story: 'puzzles', riddles: 'puzzles', riddle: 'puzzles', practice: 'puzzles', themes: 'puzzles', daily: 'puzzles', missed: 'puzzles', race: 'puzzles', survival: 'puzzles', setup: 'play', friend: 'play', game: 'play', games: 'play', review: 'play', replay: 'play', board: 'play', again: 'play', openings: 'play', gym: 'train', vision: 'train', words: 'train', shop: 'me', badges: 'me' };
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
  const all = [...main.querySelectorAll<HTMLElement>('.hero, .sign.next, .place, .plank, .knot:not(.closed), .chap, .plaything, .pal14, .card, .tile, .bot, .world-card, .today li, .items button, .chips button, .sides button, .rank-head, .chap-head, .toggle')].filter((e) => e.offsetWidth > 0);
  const name = (e: HTMLElement) => (e.querySelector('h2, span b, .talk b, b') ?? e).textContent!.replace(/\d+ \/ \d+$/, '').trim() || e.innerText; const off = () => document.querySelectorAll('.hear').forEach((e) => e.classList.remove('hear'));
  off(); sayList(main.querySelector('h1')?.textContent ?? '', all.map(name), (i) => { off(); if (i >= 0) { all[i].classList.add('hear'); all[i].scrollIntoView({ block: 'nearest' }); } });
}
export const ReadPage = () => (canSpeak && me()?.set.voice ? <Btn kind="plain" icon="sound" label="Read this page to me" onClick={readPage} /> : null);

/** Somebody says something. Pip, or whoever is given as `who`: a friend gets the mood and moves the mouth too. Beside a board use `Side` from stage.tsx. */
export function Pip({ text, onSpeak, mood = 'happy', speak = true, read, children, who }: { text: string; /** What to say out loud when it is more than the text. */ read?: string; /** Reads more than one line, instead of `read`. */ onSpeak?: () => void; mood?: Mood; speak?: boolean; children?: ComponentChildren; who?: ComponentChildren | ((talk: boolean, mood: Mood) => ComponentChildren) }) {
  useEffect(() => { if (speak && !onSpeak) autoSay(read ?? text); }, [text]);
  const [again, setAgain] = useState(0), talk = useTalk(text + '\u200b'.repeat(again % 3));
  const face = typeof who === 'function' ? who(talk, mood) : isValidElement(who) && typeof who.type === 'function' ? cloneElement(who as preact.VNode<any>, { talk, mood: (who.props as any).mood ?? mood }) : who;
  return (
    <div class="pip"><div class="pip-face">{face ?? <Bird outfit={PIP} round={false} size="100%" mood={mood} talk={talk} />}</div>
      <div class="bubble"><p aria-live="polite"><span key={text} class="line">{rich(text)}</span></p>{children}{canSpeak && <button type="button" class={`speak ${talk ? 'on' : ''}`} aria-label="Read aloud" onClick={() => { setAgain(again + 1); if (onSpeak) onSpeak(); else say(read ?? text); }}><Icon n="sound" size={20} /></button>}</div></div>
  );
}
/** The bird of the child, happy about something that is finished. With rays when it is worth a party. With `at` Pip flies in, and at that moment the two clap wings. */
export function Cheer({ outfit, rays = true, at = 0 }: { outfit: Outfit; rays?: boolean; at?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (calm()) return; const [me, pal] = [...ref.current!.querySelectorAll('.chum')], T: number[] = [], soon = (ms: number, f: () => void) => T.push(window.setTimeout(f, ms));
    glide(me, (k) => ({ translate: `0 ${(130 * (1 - k)).toFixed(1)}px`, scale: `${(1 - 0.1 * (1 - k)).toFixed(3)} ${(1 + 0.16 * (1 - k)).toFixed(3)}`, opacity: Math.min(1, k * 4) }), { hz: 2.8, z: 0.46 }); soon(60, () => perform(me, 'cheer'));
    if (!at) { jump(me, 26, 620, 2); return () => T.forEach(clearTimeout); }
    // Pip comes over in a bow and lands beside the bird.
    pose(pal, [{ translate: '64vw -36vh', rotate: '-24deg', easing: 'cubic-bezier(.3, .1, .5, 1)' }, { translate: '16px -64px', rotate: '-9deg', offset: 0.6, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { translate: '0 0', rotate: '0deg', scale: '1.14 .84', offset: 0.82, easing: 'ease-out' }, { translate: '0 0', rotate: '0deg', scale: '1 1' }], 780, { delay: at - 1010, fill: 'backwards' }); soon(at - 1010, () => { perform(pal, 'land'); lookAt(me, pal ?? null, 1400); });
    const clap = (e: Element | undefined, s: number) => pose(e, [{ translate: '0 0', rotate: '0deg', scale: '1 1', easing: 'ease-in-out' }, { translate: `${-7 * s}px 0`, rotate: `${-7 * s}deg`, scale: '1.07 .88', offset: 0.24, easing: 'cubic-bezier(.2, .7, .5, 1)' }, { translate: `${5 * s}px -34px`, rotate: `${10 * s}deg`, scale: '.95 1.08', offset: 0.46, easing: 'cubic-bezier(.5, 0, .9, .5)' }, { translate: `${-3 * s}px 0`, rotate: '0deg', scale: '1.12 .85', offset: 0.74, easing: 'ease-out' }, { translate: '0 0', rotate: '0deg', scale: '1 1' }], 720, { delay: at - 330 });
    clap(me, 1); clap(pal, -1); soon(at, () => { const p = mid(ref.current, 0.98, 0.32); mark(p, 34); burst(p, { kind: 'feather', n: 7, speed: 330, fan: 220 }); feel('pop'); perform(me, 'cheer'); perform(pal, 'cheer'); });
    // One star is a nod between friends. Three stars are a dance.
    const won = ref.current!.closest('main')?.querySelectorAll('.stars.landing .on').length ?? 3; if (won < 2) soon(at + 620, () => { perform(pal, 'nod'); perform(me, 'proud'); lookAt(pal, me, 1600); }); else { jump(me, 22, at + 640, 2); jump(pal, 16, at + 760, 2); } if (won > 2) { soon(at + 700, () => { perform(me, 'spin'); perform(pal, 'dance'); }); soon(at + 1700, () => { perform(me, 'dance'); perform(pal, 'spin'); }); }
    return () => T.forEach(clearTimeout);
  }, []);
  return <div ref={ref} class={`cheer-spot ${at ? 'two' : ''}`}>{rays && <i class="sunrays" />}<span class="chum"><Bird outfit={outfit} round={false} size="100%" mood="cheer" /></span>{at > 0 && <span class="chum pal"><Bird outfit={PIP} round={false} size="100%" mood="cheer" /></span>}</div>;
}
const STAR = 'M12 2.500l2.900 6 6.600.8-4.900 4.500 1.300 6.500L12 17.100 6.100 20.300l1.300-6.500L2.500 9.300l6.600-.8z';
/** Big stars slam down one after the other. The third one is the heaviest, and everything around it feels that. */
export function Stars({ n, of = 3, size = 22, land = size >= 44 }: { n: number; of?: number; size?: number; land?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!land) return; if (calm()) { if (n) sfx('star'); return; } const el = ref.current!, all = [...el.children], T: number[] = [], near = () => [...(el.parentElement?.children ?? [])].filter((e) => e !== el && !e.matches('.scene-bg'));
    all.forEach((e, i) => glide(e, (k) => ({ scale: String(+k.toFixed(3)) }), { hz: 3.4, z: 0.48, delay: 190 + i * 80 }));
    for (let i = 0; i < n; i++) { const t = starAt(i), big = i > 1; slam(all[i].querySelector('.lit'), t - HIT, big ? 5.2 : 3.3, big ? -64 : i % 2 ? 30 : -34);
      T.push(window.setTimeout(() => { const p = mid(all[i]); sfx('star'); feel(big ? 'big' : 'drop'); mark(p, size, big); hit(near(), big ? 12 : 5, p); all.forEach((e, j) => { if (j !== i) glide(e, (k) => ({ translate: `${((j < i ? -1 : 1) * (big ? 9 : 4) * (1 - k)).toFixed(1)}px 0`, rotate: `${((j < i ? -1 : 1) * (big ? 14 : 6) * (1 - k)).toFixed(1)}deg` }), { hz: 4.6, z: 0.26, early: false }); }); perform(el.closest('main, .sheet')?.querySelector('.cheer-spot, .perches'), big ? 'cheer' : 'hop'); }, t)); }
    return () => T.forEach(clearTimeout);
  }, []);
  return <span ref={ref} class={`stars ${land ? 'landing' : ''}`} role="img" aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 24 24" width={size} height={size} class={i < n ? 'on' : ''}><path d={STAR} />{land && i < n && <g class="lit"><path d={STAR} /><path class="shine" d="M7.700 9.800q1.900-.5 2.900-2.500" /></g>}</svg>)}</span>;
}
/** Fills like a glass: what comes in runs a little too far and swings back. */
export function Bar({ v, max, color, label }: { v: number; max: number; color?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null), was = useRef<number | null>(null), to = Math.min(100, (100 * v) / Math.max(1, max));
  useLayoutEffect(() => {
    const a = was.current ?? (isFresh() ? 0 : to), i = ref.current!.firstElementChild!; was.current = to; if (a === to) return; const first = a === 0 && to > 0 && v > 1;
    glide(i, (k) => ({ transform: `translateX(${(a + (to - a) * k - 100).toFixed(2)}%)` }), { hz: 2.1, z: 0.42, delay: first ? 260 : 0 }); if (to <= a) return;
    glide(ref.current, (k) => ({ scale: `1 ${(1 + 0.3 * (1 - k)).toFixed(3)}` }), { hz: 3.6, z: 0.3, early: false, delay: first ? 430 : 110 }); if (!first) { const t = setTimeout(() => burst(mid(ref.current, to / 100), { n: to === 100 ? 12 : 5, speed: to === 100 ? 240 : 130, size: 11 }), 170); return () => clearTimeout(t); }
  }, [to]);
  return <div ref={ref} class="bar" role="progressbar" aria-label={label ?? 'Progress'} aria-valuenow={Math.min(v, max)} aria-valuemin={0} aria-valuemax={max}><i style={{ transform: `translateX(${to - 100}%)`, background: color }} /></div>;
}
export { Sheet } from './sheet';
/** Paper and feathers from both sides. They are drawn on the canvas for all small things, so this is no element of the page. */
export function Confetti({ n = 54, delay = 320 }: { n?: number; delay?: number }) { useEffect(() => { const t = setTimeout(() => party(n), delay); return () => clearTimeout(t); }, []); return null; }
export function Toggle({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: ComponentChildren }) {
  return <label class="toggle"><span>{children}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => { const v = (e.target as HTMLInputElement).checked, b = (e.target as Element).nextElementSibling; set(v); sfx(v ? 'put' : 'tap'); feel(v ? 'good' : 'slide'); glide(b, (k) => ({ translate: `${((v ? 5 : -5) * (1 - k)).toFixed(1)}px 0`, scale: `${(1 + 0.09 * (1 - k)).toFixed(3)} ${(1 - 0.12 * (1 - k)).toFixed(3)}` }), { hz: 4.4, z: 0.3, delay: 90, early: false }); if (v) setTimeout(() => burst(mid(b, 0.74, 0.5), { n: 5, speed: 170, size: 12 }), 130); }} /><b /></label>;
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
  const soon = () => { for (const ms of [60, 350, 480, 900, 1300]) setTimeout(find, ms); };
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
