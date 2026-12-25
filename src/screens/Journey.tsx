// The Lantern Journey: the map of the worlds, the path through each, its landmarks and its story.
import { useEffect, useRef, useState } from 'preact/hooks';
import { WORLDS, Spot, Backdrop, type World } from '../content/worlds';
import '../content/worlds2';
import { botById } from '../content/bots';
import { STORY, sceneAt, recap, type Scene } from '../content/story';
import { THEMES } from '../content/themes';
import { Btn, Pip, Say, Top, Loading, Trouble, useLoad, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Book, Marks } from '../ui/book';
import { Happens } from '../ui/events';
import { Journey } from '../ui/journey';
import { Ambience } from '../anim/ambience';
import { airIn } from '../ui/lantern';
import { Body, useTurn } from '../anim/acting';
import { lookAt, perform } from '../anim/actor';
import { calm } from '../anim/loop';
import { burst, mid } from '../anim/particles';
import { LanternLit } from '../ui/lantern';
import { Critter } from '../ui/critters';
import { Piece } from '../ui/pieces';
import { nameOf, Stage } from '../ui/story';
import { Side } from '../ui/stage';
import { mix } from '../ui/small';
import { Solver } from '../ui/Solver';
import { RiddleView } from '../ui/Riddle';
import { KINDS } from '../core/riddles';
import { worldItems, isRiddle, type Item } from '../core/library';
import { ORDER, BEFORE, worldOpen, currentWorld, nextUp, eggReady, meet, newRating, piecesKnown, nextLesson } from '../core/pace';
import { Say as Show } from './Steps';
import { canSpeak, say, sfx } from '../core/sound';
import { useMe, me, update, reward, log, type Profile } from '../state/store';

export { Worlds } from './Atlas';

/** Shared bookkeeping for one finished puzzle or riddle. What was not solved at the first try waits in the Try again box. */
export function note(q: Profile, x: Item, clean: boolean) {
  log(q, 'puzzles'); q.tried++; if (clean) q.solved++;
  if (isRiddle(x)) { const t = (q.riddles[x.kind] ??= [0, 0]); t[1]++; if (clean) t[0]++; } else for (const c of x.themes) if (c !== 'z') { const t = (q.themes[c] ??= [0, 0]); t[1]++; if (clean) t[0]++; }
  const rest = q.missed.filter((y) => y !== x.id); q.missed = clean ? rest : [x.id, ...rest].slice(0, 60);
}
const lit = (p: Profile, w: number) => Math.floor(p.worlds[w] / 5);
/** How far along the road the child has come. */
const reached = (p: Profile) => Math.max(ORDER.indexOf(currentWorld(p)), ...ORDER.map((w, i) => (p.worlds[w] ? i : 0)));
/** The scenes a child may hear again: everything up to where it stands. */
const heard = (p: Profile, w: number) => { const i = ORDER.indexOf(w), r = reached(p); return STORY[w].scenes.filter((x) => i < r || (i === r && x.at <= lit(p, w))); };
/** Somebody who comes in later first hears what happened before. */
const withPast = (p: Profile, w: number, x: Scene): Scene => (p.tale ? x : { ...x, lines: [...recap(ORDER.indexOf(w) || (x.at ? 1 : 0)), ...x.lines] });
const begun = () => update((q) => { q.tale = 1; });
/** A place the child cannot go yet. Somebody says why, and one button leads to where the road goes on. */
function NotYet({ title, back, nap, say }: { title: string; back: string; /** Who sleeps here until the lanterns come closer. */ nap?: string; say: string }) {
  const p = useMe(), w = currentWorld(p);
  return <main class="page finish not-yet"><Top title={title} back={back} />{nap && <Critter kind={botById(nap).animal} bare size={170} mood="sleep" />}<Pip text={say} /><div class="row center"><Btn big kind="gold" href={`#/world/${w}`}>Go to {WORLDS[w].name}</Btn><Btn big kind="soft" href="#/worlds">See all worlds</Btn></div></main>;
}

/** The friend of a world stands at its last lantern, waves, and looks out for the child's bird. */
function Host({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement>(null), b = useRef<Body | null>(null); useEffect(() => { b.current = new Body(ref.current!); return () => b.current!.free(); }, []);
  useTurn(() => ref.current, () => { const el = ref.current!, k = Math.floor(Math.random() * 3), bird = document.querySelector('.traveller'); if (k === 0) { lookAt(el, mid(bird), 2200); perform(el, 'wave'); b.current!.to({ r: -9 }); setTimeout(() => b.current?.to({ r: 0 }), 1300); return 1.8; } if (k === 1) { b.current!.hop(15, 0.32, undefined, () => b.current?.hop(9, 0.26)); return 1.2; } perform(el, 'habit'); b.current!.to({ x: 5, r: 6 }); setTimeout(() => b.current?.to({ x: 0, r: 0 }), 1500); return 1.9; });
  return <span ref={ref} class="host" aria-hidden="true"><Critter kind={botById(id).animal} bare size="100%" /></span>;
}
/** A place that still sleeps turns over when it is touched, and sleeps on. */
const stir = (e: PointerEvent) => { if (calm()) return; for (const a of document.querySelectorAll('.spot.dim .spot-art')) { const r = a.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue; a.animate([{ transform: 'none' }, { transform: 'scale(1.08, .88)', offset: 0.14 }, { transform: 'rotate(-5deg) scale(.96, 1.06)', offset: 0.34 }, { transform: 'rotate(4deg)', offset: 0.56 }, { transform: 'rotate(-2deg)', offset: 0.78 }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' }); burst(mid(a, 0.5, 0.95), { kind: 'dust', n: 4, speed: 80, dir: -90, fan: 190, size: 12 }); sfx('tap'); } };
const TALL = [[24, 86], [72, 74], [28, 60], [73, 46], [27, 32], [66, 17]], WIDE = [[9, 72], [25, 38], [42, 70], [58, 34], [75, 66], [91, 32]], hello = new Set<string>();
export function World({ w }: { w: number }) {
  const p = useMe(), W = WORLDS[w]; const [intro, setIntro] = useState(() => p.worlds[w] === 0 && !hello.has(p.id + w));
  const mq = useRef(matchMedia('(min-width: 760px) and (min-aspect-ratio: 1/1)')); const [wide, setWide] = useState(mq.current.matches); useEffect(() => { const f = () => setWide(mq.current.matches); mq.current.addEventListener('change', f); return () => mq.current.removeEventListener('change', f); }, []);
  if (!W || !worldOpen(p, w)) return <NotYet title={W?.name ?? 'Lantern Journey'} back="#/worlds" nap={W?.guide} say={W ? `Shh! ${W.name} is still asleep. It wakes up when 4 lanterns shine in ${WORLDS[BEFORE[w]].name}.` : 'There is no world here. Let us go back to the road.'} />;
  if (intro) return <Stage w={w} scene={withPast(p, w, sceneAt(w, 0)!)} lit={0} end="Let's go" done={() => { hello.add(p.id + w); begun(); setIntro(false); }} />;
  const n = p.worlds[w], cur = Math.floor(n / 5), P = wide ? WIDE : TALL;
  return (
    <main class={`page scene-page ${W.dark ? 'dark' : ''}`}><Top title={W.name} back="#/worlds"><Btn kind="plain" icon="learn" label="Hear the story of this world" href={`#/story/${w}`} /><span class="count">{Math.min(6, cur)} / 6</span></Top>
      <div class="scene" onPointerDown={stir}><Backdrop w={w} class="scene-bg" lit={n / 30} air={airIn(w, cur)} seats={() => [...document.querySelectorAll('.spot .spot-art')].map((e) => mid(e, 0.5, 0.12)!)} />
        <Happens w={w} wide={wide} /><Journey w={w} P={P} at={cur} bird={p.outfit} />
        {W.spots.map((s, i) => { const on = i < cur, now = i === cur, k = now ? n % 5 : on ? 5 : 0; return (
          <button type="button" key={i} class={`spot ${on ? 'lit' : now ? 'now' : 'dim'}`} style={{ left: P[i][0] + '%', top: P[i][1] + '%' }} disabled={!on && !now} onClick={() => { sfx('tap'); go(`/world/${w}/${i}`); }} aria-label={`${s.name}. ${on ? 'Lantern lit' : now ? `${k} of 5 puzzles solved` : 'Not open yet'}`}>
            <Spot w={w} i={i} lit={on} size="100%" />{i === 5 && <Host id={W.guide} />}<span class="spot-name">{s.name}</span><span class="lights">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k ? 'on' : ''} />)}</span></button>); })}
      </div>
    </main>
  );
}

const label = (x: Item) => (isRiddle(x) ? KINDS[x.kind].name : THEMES[x.themes[0] === 'z' && x.themes[1] ? x.themes[1] : x.themes[0]].name);
/** The puzzles of a lantern are solved in its own world. */
const Around = ({ w, lit }: { w: number; lit: number }) => <div class={`around ${WORLDS[w].dark ? 'dark' : ''}`} aria-hidden="true"><Backdrop w={w} lit={0.6 + lit * 0.4} /><Ambience kind={airIn(w, Math.floor(lit * 6))} quiet class="in-around" /></div>;
/** The spot where the helper stands has the colour of the land: grass, sand, snow. */
const ground = ({ hills: [far, mid, near], dark }: World) => ({ '--turf': dark ? mix(mid, 78, '#ffffff') : mix(near, 86, '#eef7f6'), '--turf-back': dark ? mix(far, 78, '#ffffff') : mix(far, 80, '#eef7f6') });
export function WorldStop({ w, i }: { w: number; i: number }) {
  const p = useMe(); const W = WORLDS[w]; const [all, bad, again] = useLoad(worldItems, []);
  const replay = useRef(p.worlds[w] >= (i + 1) * 5); const [k, setK] = useState(() => (replay.current ? 0 : p.worlds[w] % 5)); const [ok, setOk] = useState(false), [fin, setFin] = useState(false), [tell, setTell] = useState<Scene | null>(null), [brave, setBrave] = useState(false), [met, setMet] = useState(-1), [dared, setDared] = useState(false), hard = useRef(0);
  if (!W || !W.spots[i] || !worldOpen(p, w) || i > lit(p, w)) return <NotYet title={W?.name ?? 'Lantern Journey'} back={W && worldOpen(p, w) ? `#/world/${w}` : '#/worlds'} say="This lantern is not ready yet. The ones before it light the way." />;
  if (bad) return <Trouble again={again} />; if (!all) return <Loading />;
  const five = all.slice(w * 30 + i * 5, w * 30 + i * 5 + 5), z = five[k], up = hard.current > 3 && !eggReady(p) ? { text: 'Some easier puzzles', to: '/practice' } : nextUp(p), trick = replay.current || met === k || ok ? null : meet(p, w, i * 5 + k), first = trick?.steps[0], scene = replay.current ? undefined : sceneAt(w, i + 1);
  // What comes now: what today still needs, then the next world or the way back.
  const nw = currentWorld(p), road = i < 5 ? { text: 'Back to the path', to: `/world/${w}` } : nw !== w && p.worlds[nw] < 30 ? { text: `On to ${WORLDS[nw].name}`, to: `/world/${nw}` } : { text: 'See all worlds', to: '/worlds' };
  const ways = [...(up && !(i === 5 && up.to.startsWith('/world/')) ? [up] : []), road].map((x, j) => <Btn key={x.to} big kind={j ? 'soft' : 'gold'} href={`#${x.to}`}>{x.text}</Btn>);
  if (tell) return <Stage w={w} scene={tell} after={ways} />;
  if (fin) return <LanternLit w={w} i={i} first={!replay.current} bird={p.outfit} line={`All six lanterns of ${W.name} are lit!`}>{scene ? <Btn big kind="gold" icon="learn" onClick={() => { setTell(withPast(p, w, scene)); begun(); }}>{w === 11 && i === 5 ? 'Look up!' : 'The story goes on'}</Btn> : ways}</LanternLit>;
  if (!piecesKnown(p) && !k && !brave) { const l = nextLesson(p); return <main class={`page game in-world ${W.dark ? 'night' : ''}`} style={ground(W)}><Around w={w} lit={(i * 5 + k) / 30} /><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="duo solo"><Side text="Six kinds of pieces play here. You know the dark ones already! Learn the others first, or just try."><div class="friends-met" aria-hidden="true">{['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'].map((x, j) => <span key={x} class={p.lessons[x] ? 'on' : ''}><Piece p={j + 1} set={p.pieces} /></span>)}</div><div class="row center">{l && <Btn big kind="gold" href={`#/lesson/${l.id}`}>Next: {l.name}</Btn>}<Btn big kind="soft" onClick={() => setBrave(true)}>Just try</Btn></div></Side></div></main>; }
  if (i === 5 && !k && !dared) return <main class={`page game in-world ${W.dark ? 'night' : ''}`} style={ground(W)}><Around w={w} lit={(i * 5 + k) / 30} /><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="duo solo"><Side who={W.guide} text={STORY[w].dare} mood="cheer"><ol class="tasks">{five.map((x, j) => <li key={j}><b>{j + 1}</b>{label(x)}</li>)}</ol><Btn big kind="gold" onClick={() => setDared(true)}>I am ready</Btn></Side></div></main>;
  if (trick && first?.t === 'say') return <main class={`page game in-world ${W.dark ? 'night' : ''}`} style={ground(W)}><Around w={w} lit={(i * 5 + k) / 30} /><Top title={`New trick: ${trick.name}`} back={`#/world/${w}`} /><Show s={first} trick next={() => setMet(k)} /></main>;
  const book = (clean: boolean) => { if (!clean) hard.current++; update((q) => { note(q, z, clean); if (!replay.current) { if (!isRiddle(z)) q.rating = newRating(q, z.rating, clean); q.worlds[w] = Math.max(q.worlds[w], i * 5 + k + 1); reward(q, clean ? 2 : 1, 1); if (k === 4) reward(q, 3, i === 5 ? 20 : 8, 'Lantern lit!'); } }); };
  const on = () => { setOk(false); if (k < 4) setK(k + 1); else setFin(true); };
  return <main class={`page game in-world ${W.dark ? 'night' : ''}`} style={ground(W)}><Around w={w} lit={(i * 5 + k) / 30} /><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k + (ok ? 1 : 0) ? 'on' : ''} />)}</div>
    {isRiddle(z) ? <RiddleView key={z.id} r={z} next={(clean) => { book(clean); on(); }} />
      : <Solver p={z} who={W.guide} onDone={(r) => { setOk(true); book(r.mistakes + r.hints === 0); }} side={ok ? <Btn big onClick={on}>{k < 4 ? 'Next puzzle' : 'Light the lantern!'}</Btn> : null} />}</main>;
}

/** Where each child had its finger in the book. */
const finger = new Map<string, number>();
/** The book of the story. Every chapter the child has been to can be heard again; the others are still closed. */
export function Story() {
  const p = useMe(), told = ORDER.map((w) => heard(p, w)), last = Math.max(0, told.map((s) => s.length > 0).lastIndexOf(true)), [at, setAt] = useState(() => Math.min(finger.get(p.id) ?? last, 11)), [aim, setAim] = useState(at), now = currentWorld(p);
  const mq = useRef(matchMedia('(min-width: 760px)')), [wide, setWide] = useState(mq.current.matches); useEffect(() => { const f = () => setWide(mq.current.matches); mq.current.addEventListener('change', f); return () => mq.current.removeEventListener('change', f); }, []);
  const go = (i: number) => { finger.set(p.id, i); setAt(i); setAim(i); }, closed = (i: number) => !told[i].length, name = (i: number) => (closed(i) ? 'What happens next?' : WORLDS[ORDER[i]].name);
  const picture = (i: number) => { const w = ORDER[i], W = WORLDS[w], shut = closed(i); return <div class={`plate-pic ${shut ? 'bk-shut' : ''}`} aria-hidden="true"><Backdrop w={w} class="hero-bg" lit={shut ? 0 : told[i].length / 4} />{shut ? <span class="who-comes"><Critter kind={botById(W.guide).animal} bare size="100%" /></span> : <><span class="pic-spot"><Spot w={w} i={Math.max(0, told[i][told[i].length - 1].at - 1)} lit={told[i].length > 1} size="100%" /></span><span class="pic-guide"><Critter kind={botById(W.guide).animal} bare size="100%" mood={told[i].length > 3 ? 'cheer' : 'happy'} /></span></>}</div>; };
  const page = (i: number) => { const w = ORDER[i], s = told[i], shut = closed(i), end = s[s.length - 1], line = end?.lines[0], before = WORLDS[ORDER[i - 1]]?.name; return <div class={`bk-paper ${shut ? 'bk-shut' : ''}`}>{!wide && picture(i)}<div class="bk-text"><small>Chapter {i + 1}</small><h2>{name(i)}</h2><span class="lights">{STORY[w].scenes.map((x) => <i key={x.at} class={s.includes(x) ? 'on' : ''} />)}</span>
    {shut ? <><p>This page is still closed. {i === last + 1 ? `The story goes on when you light the lanterns in ${WORLDS[now].name}.` : `First comes ${closed(i - 1) ? `chapter ${i}` : before}.`}</p><span class="bk-seal"><Icon n="lock" size={30} /></span></> : <><blockquote>{line.say}<cite>{nameOf(line.who)}</cite></blockquote><Btn big kind="gold" icon="learn" href={`#/story/${w}`}>Tell me</Btn></>}
    {shut && i === last + 1 && <Btn kind="gold" href={`#/world/${now}`}>Go to {WORLDS[now].name}</Btn>}</div></div>; };
  const s = told[at], aloud = closed(at) ? `Chapter ${at + 1}. What happens next?` : `Chapter ${at + 1}. ${name(at)}. ${nameOf(s[s.length - 1].lines[0].who)}: ${s[s.length - 1].lines[0].say}`;
  return <main class="page scene-page book-page"><Say text={aloud} /><Top title="The story so far" back="#/worlds">{canSpeak && <Btn kind="plain" icon="sound" label="Read this page to me" onClick={() => say(aloud)} />}</Top>
    <Book n={12} at={at} go={go} wide={wide} left={picture} right={page} name={name} aim={setAim} />
    <Marks n={12} at={aim} go={go} name={name} closed={closed} face={(i) => (closed(i) ? <Icon n="lock" size={18} /> : <b>{i + 1}</b>)} /></main>;
}
export function Chapter({ w }: { w: number }) {
  const s = useRef(STORY[w] && WORLDS[w] ? heard(me(), w) : []).current, [i, setI] = useState(0); const back = () => { begun(); go('/story'); };
  if (!s.length) return <NotYet title="The story so far" back="#/story" say="This chapter is still to come. Every second lantern tells a bit more." />;
  return <Stage key={i} w={w} scene={s[i]} lit={s[i].at / 6} end={i + 1 < s.length ? 'Go on' : 'Close the book'} done={() => (i + 1 < s.length ? setI(i + 1) : back())} />;
}
