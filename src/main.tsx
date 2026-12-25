import { render, type ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import './style.css';
import './styles/board.css';
import './styles/lessons.css';
import './styles/puzzles.css';
import './styles/play.css';
import './styles/places.css';
import './styles/stage.css';
import './styles/motion.css';
import './styles/characters.css';
import './styles/scenes.css';
import './styles/pages.css';
import { useRoute, wayTo, rowTo, GROUP, Btn, Sheet, Safe, keepFocus, oneTap } from './ui/common';
import { Tabs } from './ui/tabs';
import { hold, turn, visit } from './anim/turn';
import { startPress } from './anim/press';
import { Bird, Critter } from './ui/critters';
import { Home, Purse, Logo } from './screens/Home';
import { Who, Newcomer } from './screens/Players';
import './content/worlds2'; // Home shows the world a child is in, and it can be one of these
import { loadSteps } from './content/lessons';
import { part, loadParts, type Part } from './ui/parts';
import { useStore, me, updateSave, getSave, today, emptyDay, setBadgeCheck, dayOf, storageOk, keepStorage, toast, asking, secondsLeft, type Profile } from './state/store';
import { waiting } from './content/gifts';
import { startPwa, useInstall, applyUpdate, standalone } from './pwa';
import { startMotion, easeOff } from './ui/motion';
import { Toasts, knowBadges } from './ui/notes';

const L = part(() => import('./screens/Learn')), P = part(() => import('./screens/Puzzles')), G = part(() => import('./screens/Play')), T = part(() => import('./screens/Train')), O = part(() => import('./screens/Openings')), M = part(() => import('./screens/Me'));
const S = part(() => Promise.all([import('./screens/Learn'), loadSteps()]).then((x) => x[0])); // these show what is in a lesson
const Learn = L('Learn'), RankTest = L('RankTest'), Certificate = L('Certificate'), LessonPlayer = S('LessonPlayer'), Notebook = S('Notebook'), WarmUp = S('WarmUp');
const Puzzles = P('Puzzles'), Worlds = P('Worlds'), World = P('World'), WorldStop = P('WorldStop'), Story = P('Story'), Chapter = P('Chapter'), Practice = P('Practice'), Themes = P('Themes'), Riddles = P('Riddles'), RiddleRun = P('RiddleRun'), Daily = P('Daily'), Missed = P('Missed'), Race = P('Race'), Survival = P('Survival');
const Play = G('Play'), Setup = G('Setup'), Game = G('Game'), Games = G('Games'), Review = G('Review'), OwnPuzzles = G('OwnPuzzles'), Friend = G('Friend'), Openings = O('Openings');
const Train = T('Train'), Gym = T('Gym'), Vision = T('Vision'), Words = T('Words'), FreeBoard = T('FreeBoard');
const H = part(() => import('./screens/Theatre')), Shows = H('Shows'), Show = H('Show');
/** What each page needs before it can be shown. */
const NEED: Record<string, Part> = { learn: L, test: L, certificate: L, lesson: S, notebook: S, warmup: S, puzzles: P, worlds: P, world: P, story: P, riddles: P, riddle: P, practice: P, themes: P, daily: P, missed: P, race: P, survival: P, play: G, friend: G, setup: G, game: G, games: G, review: G, replay: G, again: G, openings: O, train: T, gym: T, vision: T, words: T, board: T, shows: H, show: H, me: M, shop: M, badges: M, grownups: M };
const need = (r: string[]) => { const x = NEED[r[0]]; return x && !x.here() ? x.load() : null; };
const Me = M('Me'), Shop = M('Shop'), Badges = M('Badges'), Grownups = M('Grownups'), Treasures = part(() => import('./ui/treasure'))('Treasures');
/** Pages where nothing is going on, so that a treasure can come. */
const quiet = (r: string[], p: Profile) => [undefined, 'worlds', 'me', 'shop', 'play', 'puzzles', 'learn'].includes(r[0]) || (r[0] === 'world' && r[2] === undefined && p.worlds[+r[1]] >= 30);

function Screen({ r }: { r: string[] }) {
  const [a, b, c] = r;
  switch (a) {
    case undefined: return <Home />;
    case 'hatch': return <Home hatch />;
    case 'learn': return <Learn />;
    case 'lesson': return <LessonPlayer key={b} id={b} />;
    case 'test': return <RankTest key={b} id={b} />;
    case 'certificate': return <Certificate id={b} />;
    case 'notebook': return <Notebook />;
    case 'warmup': return <WarmUp />;
    case 'puzzles': return <Puzzles />;
    case 'worlds': return <Worlds />;
    case 'world': return c !== undefined ? <WorldStop key={b + c} w={+b} i={+c} /> : <World key={b} w={+b} />;
    case 'story': return b ? <Chapter key={b} w={+b} /> : <Story />;
    case 'riddles': return <Riddles />;
    case 'riddle': return <RiddleRun key={b} kind={b} />;
    case 'practice': return <Practice key={b} theme={b} />;
    case 'themes': return <Themes />;
    case 'daily': return <Daily />;
    case 'missed': return <Missed />;
    case 'race': return <Race />;
    case 'survival': return <Survival />;
    case 'play': return <Play />;
    case 'friend': return <Friend key={b + c} id={b} tale={c} />;
    case 'setup': return <Setup key={b + c} bot={b} mode={c} />;
    case 'game': return <Game />;
    case 'games': return <Games />;
    case 'review': return <Review key={b} id={b} />;
    case 'replay': return <Review key={b} id={b} plain />;
    case 'again': return <OwnPuzzles />;
    case 'openings': return <Openings key={b} id={b} />;
    case 'train': return <Train key={b} part={b} />;
    case 'gym': return <Gym key={b} id={b} />;
    case 'vision': return <Vision key={b} kind={b} />;
    case 'words': return <Words />;
    case 'board': return <FreeBoard />;
    case 'shows': return <Shows />;
    case 'show': return <Show key={b} id={b} />;
    case 'me': return <Me />;
    case 'shop': return <Shop />;
    case 'badges': return <Badges />;
    default: return <main class="page finish"><h1>This path leads nowhere</h1><Btn href="#/">Fly home</Btn></main>;
  }
}
const FOCUS = new Set(['lesson', 'warmup', 'game', 'practice', 'riddle', 'daily', 'missed', 'race', 'survival', 'test', 'gym', 'vision', 'review', 'replay', 'board', 'again', 'show']);

/** Counts minutes while the app is on screen, and gently stops when the daily limit is reached. */
function useClock() {
  const [, tick] = useState(0);
  useEffect(() => {
    let last = Date.now();
    const t = setInterval(() => { const n = Date.now(), s = (n - last) / 1000; last = n; if (document.hidden || s > 30 || !me() || asking()) return; updateSave(() => { const p = me(); (p.days[today()] ??= emptyDay()).sec += s; const keys = Object.keys(p.days).sort(); for (const k of keys.slice(0, -400)) delete p.days[k]; }); const left = secondsLeft(me()); if (left > 0 && left <= 300 && left + s > 300) toast({ kind: 'reward', text: 'Five more minutes to play today' }); tick((x) => x + 1); }, 10000);
    return () => clearInterval(t);
  }, []);
}
/** The page that is there, and for a moment the one before it: see anim/turn.ts. */
function Pages({ at, focus, children }: { at: string[]; focus: boolean; children: ComponentChildren }) {
  const key = at.join('/'), was = useRef<string[] | null>(null);
  useLayoutEffect(() => { const a = was.current; was.current = at; if (!a) return; turn(wayTo(a, at), a.join('/'), key, rowTo(a, at)); dispatchEvent(new Event('page-here')); }, [key]);
  return <div class="pages"><div key={key} class={`pg ${focus ? 'focus' : ''}`}><div class="pgi"><Safe>{children}</Safe></div></div></div>;
}
function App() {
  const s = useStore(), r = useRoute(need), p = me(), { update: fresh } = useInstall(), last = useRef(''); useClock();
  document.documentElement.classList.toggle('calm', !!p?.set.calm); // at once and not in an effect: the scenes of the page begin before that
  /** Pages without the row of tabs: nobody is playing yet. */
  const bare = r[0] === 'grownups' ? <Grownups /> : r[0] === 'new' && s.profiles.length ? <Newcomer /> : !p || asking() || r[0] === 'who' ? <Who asked={!!p && !asking()} /> : null;
  const at = !bare || r[0] === 'grownups' || r[0] === 'new' ? r : ['who'];
  if (last.current !== '/' + at.join('/')) { if (last.current) hold(); visit(at[0] ?? ''); last.current = '/' + at.join('/'); }
  const tab = GROUP[r[0]] ?? r[0] ?? '', focus = !bare && (FOCUS.has(r[0]) || (r[0] === 'world' && r[2] !== undefined) || (r[0] === 'openings' && r[1] !== undefined)), over = !bare && secondsLeft(p) <= 0;
  return (
    <div class={`app ${focus ? 'focus' : ''} ${bare ? 'bare' : ''}`}>
      {!bare && <Tabs tab={tab} before={<a class="brand" href="#/"><Logo /><b>Little Rookery</b></a>} after={<><a class={`nav-me ${tab === 'me' ? 'on' : ''}`} href="#/me"><Bird outfit={p.outfit} size={44} /><span>{p.name}</span></a><div class="nav-purse"><Purse p={p} nav /></div></>} />}
      <Pages at={at} focus={focus}>{bare ?? <Screen r={r} />}</Pages>
      {!bare && (over ? <Break /> : waiting(p).length > 0 && quiet(r, p) && <Treasures />)}
      {!bare && fresh && !focus && <div class="newsbar" role="status">A new version is ready.<Btn kind="gold" onClick={applyUpdate}>Update</Btn></div>}
      {!bare && !storageOk && <div class="newsbar" role="alert">This browser is not saving progress. Private windows often block it.</div>}
    </div>
  );
}
function Break() {
  const [q] = useState(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)]), [v, setV] = useState(''), [ask, setAsk] = useState(false); const p = me();
  return <Sheet label="Time for a break"><Critter kind="hedgehog" size={130} /><h1>Time for a break!</h1><p>You played well today, {p.name}. Your friends will be here tomorrow.</p>{ask ? <form onSubmit={(e) => { e.preventDefault(); if (+v === q[0] * q[1]) updateSave((s) => { const k = p.id + today(); s.extra = { ...s.extra, [k]: Math.max(s.extra[k] ?? 0, Math.ceil(dayOf(p).sec / 60) - p.limit) + 15 }; }); else setV(''); }}><label class="field">Grown-up: what is {q[0]} × {q[1]}?<input ref={(el) => { if (el && !v) el.focus(); }} inputMode="numeric" value={v} onInput={(e) => setV((e.target as HTMLInputElement).value)} /></label><button class="btn main"><span>15 more minutes</span></button></form> : <div class="row center"><Btn onClick={() => updateSave((s) => { s.active = null; })}>Bye for now</Btn><Btn kind="plain" onClick={() => setAsk(true)}>Ask a grown-up</Btn></div>}</Sheet>;
}
render(<><App /><Toasts /></>, document.getElementById('app')!);
if (!CSS.supports('width', '1cqw')) void import('./older');
keepFocus();
oneTap();
startMotion();
startPress();
// The part a page needs is fetched as soon as a finger comes down on the way to it.
document.addEventListener('pointerdown', (e) => { const h = (e.target as Element).closest?.('a[href^="#/"]')?.getAttribute('href'); if (h) void need(h.slice(2).split('/'))?.catch(() => {}); }, { passive: true });
// Badges look at everything there is to do, and that is a lot to load. Nobody can earn one in the first second. What was earned until then is noticed with the next thing that is done.
const badges = (n = 0) => void import('./content/badges').then((m) => { knowBadges(m.BADGES); setBadgeCheck(m.earnedNow); }, () => { if (n < 5) setTimeout(badges, 20000, n + 1); }); setTimeout(badges, 1200);
// The copy for offline use comes last, so that it does not hold up what the child is waiting for.
void Promise.race([loadParts(), new Promise((f) => setTimeout(f, 8000))]).then(() => { startPwa(); easeOff(); });
// Asks the browser not to clear the progress away. Firefox would show a question, so there only the installed app asks.
if (getSave().profiles.length && (standalone() || !/firefox/i.test(navigator.userAgent))) void keepStorage();
