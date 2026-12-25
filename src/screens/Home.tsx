import { useEffect, useRef, useState } from 'preact/hooks';
import { Btn, Bar, Sheet, Say, ReadPage } from '../ui/common';
import { Icon } from '../ui/icons';
import { useCount, burst, calm, fly, middle } from '../ui/motion';
import { WORLDS } from '../content/worlds';
import { RANKS } from '../content/lessons';
import { Twigs } from '../ui/nest';
import { Tree, Sky, Meadow, School, Gate, Table, Playhouse, Glow, NestTop } from '../ui/hometree';
import { NestBird, useNest } from '../ui/nestbird';
import { Ambience } from '../anim/ambience';
import { Chick, EggPic, Hatching } from '../ui/hatching';
import { nextLesson, nextTest, currentWorld, suggested, pawnsFirst, playLink, eggReady, nextUp, piecesKnown } from '../core/pace';
import { useMe, useStore, update, updateSave, streak, level, GOALS, goalCount, goalsDone, today, type Profile } from '../state/store';
import { PlayerChip, greeted } from './Players';
import { botById as BOT } from '../content/bots';
import { autoSay, sfx } from '../core/sound';
import { jump, plop } from '../anim/joy';
import { pose } from '../anim/keys';
import { lookAt, perform } from '../anim/actor';
import { nudge } from '../anim/ambience';
import { canInstall, install, useInstall, isIos, standalone, saveBackup } from '../pwa';

/** Stars and gems. The numbers count up from where the child last saw them. */
const shownAt: Record<string, [number, number]> = {};
export function Purse({ p, nav }: { p: Profile; /** The one in the menu, which is always there. */ nav?: boolean }) {
  const [a] = useState(() => (nav ? null : shownAt[p.id]) ?? [p.stars, p.gems]), s = useCount(p.stars, a[0], 800, nav ? 700 : 500), g = useCount(p.gems, a[1], 800, nav ? 700 : 500);
  useEffect(() => { if (!nav) shownAt[p.id] = [p.stars, p.gems]; }, [p.stars, p.gems]);
  return <span class="purse"><span title="Stars" aria-label={`${p.stars} stars`} class={s < p.stars ? 'up' : ''}><Icon n="star" size={20} class="gold" />{s}</span><a href="#/shop" aria-label={`${p.gems} gems. Open the shop`} class={g < p.gems ? 'up' : ''}><Icon n="gem" size={20} class="blue" />{g}</a></span>;
}

/** What the child saw on the last visit, to show what has grown since. Only for looks, so it is not part of the save. */
const SEEN = 'little-rookery-seen';
function grewSince(p: Profile, lv: number): number { try { const s = JSON.parse(localStorage.getItem(SEEN) || '{}'), was = s[p.id]; if (was !== lv) localStorage.setItem(SEEN, JSON.stringify({ ...s, [p.id]: lv })); return typeof was === 'number' && was < lv ? was : 0; } catch { return 0; } }
const HEY = ['That tickles!', 'Chirp!', 'Hello there!', 'Ready to fly?', 'Hee hee!'];
const timeOf = (h: number) => (h < 5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h < 18 ? 'day' : 'dusk');

export function Home({ hatch: asked }: { /** The child has just tapped "Hatch your egg" on another page. */ hatch?: boolean }) {
  const p = useMe(), s = useStore(), l = nextLesson(p), t = nextTest(p), w = currentWorld(p), b = suggested(p), pawns = pawnsFirst(p), lv = level(p.stars), st = streak(p), dn = goalsDone(p), ready = eggReady(p), done = p.egg === today(); const [egg, setEgg] = useState(0), out = done && !egg; useInstall(); const [ios, setIos] = useState(false);
  const clock = new Date(), h = clock.getHours(); const hello = h < 12 ? 'Good morning' : h < 18 ? 'Hello' : 'Good evening', time = timeOf(h);
  const hatch = () => { const g = 8 + Math.floor(Math.random() * 13); update((q) => { if (q.egg === today()) return; q.egg = today(); q.gems += g; }); setEgg(g); };
  const visit = Object.keys(p.lessons).length + p.solved + p.games.length, bot = p.current ? BOT(p.current.bot) : b, n = p.worlds[w], up = nextUp(p)?.to ?? '', known = piecesKnown(p), all = n >= 30, badges = Object.keys(p.badges).length;
  // A new child starts with lessons, so they stand first, and the signs come up when there is something behind them.
  const more = s.profiles.length === 1 && !s.moreHint && visit > 0;
  const goals = known ? GOALS : [GOALS[1], GOALS[2], GOALS[0]];
  const [hi] = useState(() => { if (greeted.has(p.id)) return ''; greeted.add(p.id); return `${hello}, ${p.name}! ${ready ? 'Your egg is ready to hatch!' : done ? 'What shall we play?' : l ? (visit ? `Your next lesson is: ${l.name}. It is in the red school.` : 'Tap the red school to start your first lesson.') : t >= 0 ? `You are ready for the ${RANKS[t].name} test. It is in the red school.` : 'What shall we play today?'}`; });
  const nest = useRef<HTMLDivElement>(null), rocker = useRef<HTMLDivElement>(null), [grew] = useState(() => grewSince(p, lv.level)), [bubble, setBubble] = useState(''), off = useRef(0); useNest(rocker);
  const note = (x: string, ms = 2000) => { setBubble(x); clearTimeout(off.current); off.current = window.setTimeout(() => setBubble(''), ms); };
  // Whoever tapped "Hatch your egg" elsewhere has said so already: the nest is seen for a moment, and then it begins.
  useEffect(() => { if (!asked || !ready) return; const t = setTimeout(hatch, 1000); return () => clearTimeout(t); }, []);
  /** The egg answers too. It hatches when it can, and else it knocks from inside, and the bird says what is missing. */
  const knock = () => {
    const el = nest.current!, egg = el.querySelector(out ? '.nest-egg .chick' : '.egg-in'), bird = el.querySelector('.nb'); if (ready) return hatch(); sfx(out ? 'lift' : 'move'); lookAt(bird, middle(egg), 1800);
    if (out) { jump(egg, 20, 0, 2, 420); perform(egg, 'cheer'); note('Peep! Hello! Tomorrow there is a new egg.', 3600); autoSay('Peep! Hello! Tomorrow there is a new egg.'); return; }
    pose(egg, [0, -13, 12, -9, 7, -3, 0].map((x) => ({ rotate: `${x}deg` })), 620); jump(egg, 9, 60, 1, 380); nudge(rocker.current, 2.6); setTimeout(() => perform(bird, 'gasp'), 180); const t = dn ? 'One more to do, then it hatches!' : 'Do two things, then it hatches!'; note(t, 3800); autoSay(t);
  };
  /** Down to the list that makes the egg hatch. What is still open there gives a little hop. */
  const toList = () => { sfx('tap'); const el = nest.current?.closest('main')?.querySelector('.today'); if (!el) return; el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => { el.querySelectorAll('li:not(.ok) .tick').forEach((x, i) => setTimeout(() => plop(x, 6), i * 130)); autoSay(el.querySelector('.egg-note')?.textContent ?? ''); }, calm() ? 0 : 620); };
  // The nest shows what is new.
  useEffect(() => {
    const T = grew ? [setTimeout(() => { note(`Our nest grew! Level ${lv.level}`, 4200); sfx('lantern'); const m = middle(nest.current); burst(m, { n: 16, r: 120, size: 22 }); }, 900)] : [];
    return () => { T.forEach(clearTimeout); clearTimeout(off.current); };
  }, []);
  const goalTo = (k: string, to: string) => (k === 'games' ? (p.current ? '#/game' : `#${playLink(p)}`) : to);
  return (
    <main class={`page home ${time}`}>{hi && <Say text={hi} />}
      <Glow /><Sky time={time} hour={h + clock.getMinutes() / 60} /><Tree /><Meadow /><Ambience kind={time} class="in-air" seats={seats} />
      <div class="home-land">
        <header class="hello"><h1>{hello}, {p.name}!</h1><PlayerChip p={p} /><div class="lvl"><b>Nest level {lv.level}</b><Bar v={lv.have} max={lv.need} color="var(--gold)" label="Nest level progress" /></div><div class="facts">{st > 0 && <span class="days"><Icon n="fire" size={20} class="red" /> {st} day{st > 1 ? 's' : ''}</span>}<Purse p={egg ? { ...p, gems: p.gems - egg } : p} /><ReadPage /></div></header>
        <section class={`nest-spot ${ready ? 'ready' : ''}`} ref={nest} aria-label="My nest"><div class="rocker" ref={rocker}><Twigs lining={p.outfit.nest} />
          <NestBird outfit={p.outfit} lands={!!hi} mood={grew > 0 && bubble ? 'cheer' : undefined} talk={!!bubble} night={time === 'night'} egg={!done} onTap={() => note(HEY[Math.floor(Math.random() * HEY.length)])} />
          <button type="button" class={`nest-egg ${ready ? 'ready' : ''} ${out ? 'out' : ''}`} aria-label={out ? 'The chick of today' : ready ? 'My egg is ready. Hatch it' : 'My egg'} onClick={knock}>{out ? <Chick size="100%" /> : <span class="egg-in"><EggPic n={dn} /></span>}</button><Twigs front level={lv.level} was={grew} lining={p.outfit.nest} /><NestTop level={lv.level} /></div>
          {bubble && <span class="chirp" role="status">{bubble}</span>}
          <div class="nest-row"><a class="tag" href="#/me" onClick={() => sfx('tap')}><Icon n="gift" size={20} />My nest</a>{ready ? <Btn kind="gold" onClick={hatch}>Hatch it</Btn> : !done && <button type="button" class="tag warm" aria-label={`Egg: ${Math.min(2, dn)} of 2 done. Show me what to do`} onClick={toList}><Icon n="egg" size={18} />{[0, 1].map((i) => <i key={i} class={i < dn ? 'on' : ''} />)}</button>}</div>
        </section>
        <nav class="places" aria-label="Where to go">
          <a class={`place learn ${up.startsWith('/lesson') || up.startsWith('/test') ? 'next' : ''}`} href={l ? `#/lesson/${l.id}` : t >= 0 ? `#/test/${RANKS[t].id}` : '#/learn'} onClick={() => sfx('tap')}><School rank={l ? l.rank : t >= 0 ? t : RANKS.length - 1} icon={l ? l.icon : 'crown'} /><span class="sign"><small>{l ? (visit ? 'Next lesson' : 'Start here') : t >= 0 ? 'You are ready' : 'Lessons'}</small><b>{l ? l.name : t >= 0 ? `${RANKS[t].name} test` : 'You know it all!'}</b><i>{l ? l.about : t >= 0 ? 'Show what you know' : 'Play your favourites again'}</i></span></a>
          <a class={`place world ${up.startsWith('/world') ? 'next' : ''}`} href={all ? '#/worlds' : `#/world/${w}`} onClick={() => sfx('tap')}><Gate w={w} i={Math.min(5, Math.floor(n / 5))} lit={n / 30} done={all} /><span class="sign"><small>Lantern Journey</small><b>{all ? 'All 72 shine!' : WORLDS[w].name}</b><i>{all ? 'Visit your lanterns, or hear the story again' : `${Math.floor(n / 5)} of 6 lanterns lit`}</i></span></a>
          <a class={`place bot ${up.startsWith('/setup') ? 'next' : ''}`} href={p.current ? '#/game' : `#${playLink(p)}`} onClick={() => sfx('tap')}><Table kind={bot.animal} mood={p.current ? 'think' : undefined} /><span class="sign"><small>{p.current ? 'Carry on playing' : pawns ? 'Pawn race' : 'Play a game'}</small><b>{bot.name}</b><i>{p.current ? `Move ${Math.floor(p.current.moves.length / 2) + 1}` : pawns ? 'A small game with only pawns' : b.blurb}</i></span></a>
          <a class="place shows" href="#/shows" onClick={() => sfx('tap')}><Playhouse /><span class="sign"><small>Sit back and watch</small><b>Theatre</b><i>The friends put on a show</i></span></a>
        </nav>
        <section class="today"><h2>Today</h2><ul>{goals.map((g) => { const c = goalCount(p, g.key), ok = c >= g.need; return <li key={g.key} class={ok ? 'ok' : ''}><a href={goalTo(g.key, g.to)}><span class="tick">{ok && <Icon n="check" size={20} />}</span>{g.text}{g.need > 1 && <em>{Math.min(c, g.need)} / {g.need}</em>}</a></li>; })}</ul>
          <p class="egg-note">{done ? 'Hatched! A new egg comes tomorrow. Play on or stop, both are fine.' : ready ? 'Your egg is ready!' : `Do ${2 - dn} more to hatch the egg`}</p></section>
        {(known || p.tried > 0 || badges > 0) && <nav class="planks" aria-label="More to do">{(known || p.tried > 0) && <><Plank to="#/daily" icon="star" c="#f5a524" t="Puzzle of the day" d={p.daily[today()] === undefined ? 'A fresh one every day' : 'Done for today'} done={p.daily[today()] !== undefined} /><Plank to="#/race" icon="bolt" c="#ef6351" t="Puzzle race" d="Two minutes. Go!" /></>}{badges > 0 && <Plank to="#/badges" icon="crown" c="#7d4fb0" t="My badges" d={`${badges} earned`} />}</nav>}
        {more && <div class="install more"><p><b>Does another child play here too?</b> Everyone can have their own bird, lessons, stars and settings.</p><div class="row"><Btn kind="soft" icon="plus" href="#/new">Add a child</Btn><Btn kind="plain" onClick={() => updateSave((q) => { q.moreHint = true; })}>Just me</Btn></div></div>}
        {!more && !standalone() && !s.installHint && (canInstall() || isIos()) && visit > (isIos() ? 0 : 2) && <div class="install"><p><b>Keep Little Rookery on this device.</b> {isIos() ? 'Ask a grown-up! It opens like an app, works without internet and keeps your stars safe.' : 'It opens like an app and works without internet.'}</p><div class="row">{canInstall() ? <Btn kind="soft" icon="down" onClick={() => { void install(); }}>Install</Btn> : <Btn kind="soft" onClick={() => setIos(true)}>Show me how</Btn>}<Btn kind="plain" onClick={() => updateSave((q) => { q.installHint = true; })}>Not now</Btn></div></div>}
      </div>
      {ios && <Sheet label="Add to Home Screen" onClose={() => setIos(false)}><h2>Add to your Home Screen</h2><ol class="how"><li>Tap the Share button in Safari.</li><li>Choose "Add to Home Screen".</li><li>Tap Add. Done!</li></ol><p class="note"><b>For grown-ups:</b> Safari clears a page that nobody has opened for a week. The app on the Home Screen is safe from that. It starts empty, so save a backup now. Then open it in the app: "I have a backup" on the first page.</p><Btn kind="soft" icon="down" onClick={() => { void saveBackup(); }}>Save a backup</Btn></Sheet>}
      {egg > 0 && <Hatching gems={egg} n={dn} onClose={() => { setEgg(0); const from = middle(nest.current); if (from) void fly('gem', Math.min(6, egg), from, () => middle(nest.current?.parentElement?.querySelector('.hello .purse a')), () => sfx('tap'), 180); }} />}
    </main>
  );
}
const Plank = ({ to, icon, c, t, d, done }: { to: string; icon: string; c: string; t: string; d: string; done?: boolean }) => <a class="plank" href={to} style={{ '--c': c }} onClick={() => sfx('tap')}><Icon n={icon} size={28} /><span><b>{t}</b><small>{d}</small></span>{done && <Icon n="check" class="done" />}</a>;
/** Where a butterfly can sit down: on the edge of a sign, or of the nest. */
const seats = () => [...document.querySelectorAll('.home .sign, .home .nest-front, .home .today')].flatMap((e, i) => { const r = e.getBoundingClientRect(); return [{ x: r.left + r.width * (0.2 + 0.6 * ((i * 0.37) % 1)), y: r.top - (i ? 2 : -12) }]; });

export const Logo = () => <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#1f6f66" /><path d="M16 14h7v5h5v-5h8v5h5v-5h7v13q0 4-4 4H20q-4 0-4-4z" fill="#ffc93c" /><path d="M21 31h22l3 19H18z" fill="#fff3d9" /><circle cx="28" cy="39" r="2.600" fill="#22304a" /><circle cx="36" cy="39" r="2.600" fill="#22304a" /><path d="M28.500 43h7L32 48z" fill="#ef6351" /></svg>;
