import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './style.css';
import './styles/board.css';
import './styles/lessons.css';
import './styles/puzzles.css';
import { useRoute, Btn, Sheet, Safe, keepFocus } from './ui/common';
import { Icon } from './ui/icons';
import { Bird, Critter } from './ui/critters';
import { Home, Who, Purse, Logo } from './screens/Home';
import { Learn, LessonPlayer, RankTest, Certificate, Notebook, WarmUp } from './screens/Learn';
import { Puzzles, Worlds, World, WorldStop, Story, Chapter, Practice, Themes, Riddles, RiddleRun, Daily, Missed, Race, Survival } from './screens/Puzzles';
import { Play, Setup, Game, Games, Review } from './screens/Play';
import { Train, Gym, Vision, Words, FreeBoard } from './screens/Train';
import { Me, Shop, Badges, Grownups, BadgePic } from './screens/Me';
import { useStore, me, updateSave, getSave, useToasts, today, emptyDay, setBadgeCheck, dayOf, storageOk, toast } from './state/store';
import { earnedNow, BADGES } from './content/badges';
import { startPwa, useInstall, applyUpdate } from './pwa';

setBadgeCheck(earnedNow);

function Screen({ r }: { r: string[] }) {
  const [a, b, c] = r;
  switch (a) {
    case undefined: return <Home />;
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
    case 'setup': return <Setup key={b + c} bot={b} mode={c} />;
    case 'game': return <Game />;
    case 'games': return <Games />;
    case 'review': return <Review key={b} id={b} />;
    case 'replay': return <Review key={b} id={b} plain />;
    case 'train': return <Train />;
    case 'gym': return <Gym key={b} id={b} />;
    case 'vision': return <Vision key={b} kind={b} />;
    case 'words': return <Words />;
    case 'board': return <FreeBoard />;
    case 'me': return <Me />;
    case 'shop': return <Shop />;
    case 'badges': return <Badges />;
    default: return <main class="page finish"><h1>This path leads nowhere</h1><Btn href="#/">Fly home</Btn></main>;
  }
}
const TABS = [['', 'Home', 'home'], ['learn', 'Lessons', 'learn'], ['puzzles', 'Puzzles', 'puzzle'], ['play', 'Play', 'play'], ['train', 'Training', 'gym']] as const;
const GROUP: Record<string, string> = { lesson: 'learn', notebook: 'learn', warmup: 'learn', test: 'learn', certificate: 'learn', worlds: 'puzzles', world: 'puzzles', story: 'puzzles', riddles: 'puzzles', riddle: 'puzzles', practice: 'puzzles', themes: 'puzzles', daily: 'puzzles', missed: 'puzzles', race: 'puzzles', survival: 'puzzles', setup: 'play', game: 'play', games: 'play', review: 'play', replay: 'play', board: 'play', gym: 'train', vision: 'train', words: 'train', shop: 'me', badges: 'me' };
const FOCUS = new Set(['lesson', 'warmup', 'game', 'practice', 'riddle', 'daily', 'missed', 'race', 'survival', 'test', 'gym', 'vision', 'review', 'replay', 'board']);

/** Counts minutes while the app is on screen, and gently stops when the daily limit is reached. */
function useClock() {
  const [, tick] = useState(0);
  useEffect(() => {
    let last = Date.now();
    const t = setInterval(() => { const n = Date.now(), s = (n - last) / 1000; last = n; if (document.hidden || s > 30 || !me()) return; updateSave(() => { const p = me(); (p.days[today()] ??= emptyDay()).sec += s; const keys = Object.keys(p.days).sort(); for (const k of keys.slice(0, -400)) delete p.days[k]; }); const S = getSave(), p = me(), left = S.limit * 60 + (S.extra[p.id + today()] ?? 0) * 60 - dayOf(p).sec; if (S.limit && left > 0 && left <= 300 && left + s > 300) toast({ kind: 'reward', text: 'Five more minutes to play today' }); tick((x) => x + 1); }, 10000);
    return () => clearInterval(t);
  }, []);
}
function App() {
  const s = useStore(), r = useRoute(), p = me(), { update: fresh } = useInstall(); useClock();
  useEffect(() => { document.documentElement.classList.toggle('calm', !!p?.set.calm); }, [p?.set.calm]);
  if (r[0] === 'grownups') return <Grownups />;
  if (!p) return <Who />;
  const tab = GROUP[r[0]] ?? r[0] ?? '', focus = FOCUS.has(r[0]) || (r[0] === 'world' && r[2] !== undefined);
  const over = s.limit > 0 && dayOf(p).sec >= (s.limit + (s.extra[p.id + today()] ?? 0)) * 60;
  return (
    <div class={`app ${focus ? 'focus' : ''}`}>
      <nav class="tabs" aria-label="Main">
        <a class="brand" href="#/"><Logo /><b>Little Rookery</b></a>
        {TABS.map(([to, n, ic]) => <a key={to} href={'#/' + to} class={tab === to ? 'on' : ''} aria-current={tab === to ? 'page' : undefined}><Icon n={ic} size={28} /><span>{n}</span></a>)}
        <a class={`nav-me ${tab === 'me' ? 'on' : ''}`} href="#/me"><Bird outfit={p.outfit} size={44} /><span>{p.name}</span></a>
        <div class="nav-purse"><Purse p={p} /></div>
      </nav>
      <Safe key={r.join('/')}><Screen key={r[0]} r={r} /></Safe>
      {over && <Break />}
      {fresh && !focus && <div class="fresh" role="status">A new version is ready.<Btn kind="gold" onClick={applyUpdate}>Update</Btn></div>}
      {!storageOk && <div class="fresh" role="alert">This browser is not saving progress. Private windows often block it.</div>}
    </div>
  );
}
function Break() {
  const [q] = useState(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)]), [v, setV] = useState(''), [ask, setAsk] = useState(false); const p = me();
  return <Sheet label="Time for a break"><Critter kind="hedgehog" size={130} /><h1>Time for a break!</h1><p>You played well today, {p.name}. Your friends will be here tomorrow.</p>{ask ? <form onSubmit={(e) => { e.preventDefault(); if (+v === q[0] * q[1]) updateSave((s) => { const k = p.id + today(); s.extra = { ...s.extra, [k]: Math.max(s.extra[k] ?? 0, Math.ceil(dayOf(p).sec / 60) - getSave().limit) + 15 }; }); else setV(''); }}><label class="field">Grown-up: what is {q[0]} × {q[1]}?<input ref={(el) => { if (el && !v) el.focus(); }} inputMode="numeric" value={v} onInput={(e) => setV((e.target as HTMLInputElement).value)} /></label><button class="btn main"><span>15 more minutes</span></button></form> : <div class="row center"><Btn onClick={() => updateSave((s) => { s.active = null; })}>Bye for now</Btn><Btn kind="plain" onClick={() => setAsk(true)}>Ask a grown-up</Btn></div>}</Sheet>;
}
function Toasts() {
  const t = useToasts();
  return <div class="toasts" aria-live="polite">{t.map((x) => <div key={x.id} class={`toast ${x.kind === 'reward' ? '' : 'badge'}`}>{x.kind === 'badge' ? <>{x.badges!.slice(0, 3).map((id) => { const b = BADGES.find((y) => y.id === id); return <BadgePic key={id} icon={b?.icon ?? 'star'} color={b?.color ?? '#f5a524'} size={46} />; })}<span><small>{x.badges!.length > 1 ? 'New badges' : 'New badge'}</small><b>{x.text}</b></span><span class="extra"><Icon n="gem" size={20} class="blue" /> +{x.gems}</span></> : x.kind === 'level' ? <><BadgePic icon="home" color="#2f9488" size={46} /><span><small>Your nest grew!</small><b>{x.text}</b></span></> : <>{x.text && <b>{x.text}</b>}{!!x.stars && <span><Icon n="star" size={20} class="gold" /> +{x.stars}</span>}{!!x.gems && <span><Icon n="gem" size={20} class="blue" /> +{x.gems}</span>}</>}</div>)}</div>;
}
render(<><App /><Toasts /></>, document.getElementById('app')!);
keepFocus();
startPwa();
