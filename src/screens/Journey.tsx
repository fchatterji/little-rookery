// The Lantern Journey: the map of the worlds, the path through each, its landmarks and its story.
import { useEffect, useRef, useState } from 'preact/hooks';
import { WORLDS, Spot, Backdrop } from '../content/worlds';
import '../content/worlds2';
import { STORY, sceneAt, recap, type Scene } from '../content/story';
import { THEMES } from '../content/themes';
import { Btn, Pip, Top, Confetti, Loading, Trouble, Say, useLoad, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird } from '../ui/critters';
import { Stage } from '../ui/story';
import { Solver } from '../ui/Solver';
import { RiddleView, Friend } from '../ui/Riddle';
import { KINDS } from '../core/riddles';
import { worldItems, isRiddle, type Item } from '../core/library';
import { ORDER, BEFORE, worldOpen, currentWorld, nextUp, eggReady, meet, newRating } from '../core/pace';
import { Say as Show } from './Steps';
import { sfx } from '../core/sound';
import { useMe, me, update, reward, log, type Profile } from '../state/store';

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

export function Worlds() {
  const p = useMe(), here = currentWorld(p), r = reached(p);
  return <main class="page"><Top title="Lantern Journey" back="#/puzzles" read />
    <a class="card tale-card" href="#/story" style={{ '--c': '#7d4fb0' }} onClick={() => sfx('tap')}><span class="card-ic"><Icon n="learn" size={32} /></span><span><b>The story so far</b><small>Who took the lights? Read it again from the start.</small></span></a>
    <div class="worlds">{ORDER.map((w, i) => { const W = WORLDS[w], ok = worldOpen(p, w), n = lit(p, w), fresh = ok && !p.worlds[w] && i < r; return (
      <a key={W.id} class={`world-card ${ok ? '' : 'locked'} ${W.dark ? 'dark' : ''} ${w === here ? 'here-now' : ''}`} href={ok ? `#/world/${w}` : undefined} aria-disabled={!ok}><Backdrop w={w} class="hero-bg" lit={ok ? p.worlds[w] / 30 : 0} /><Spot w={w} i={5} lit={n >= 6} size={104} />{fresh && <span class="new">New place</span>}<div><b>{W.name}</b><small>{ok ? W.theme : `Light 4 lanterns in ${WORLDS[BEFORE[w]].name} first`}</small><span class="lights">{W.spots.map((_, k) => <i key={k} class={k < n ? 'on' : ''} />)}{!ok && <Icon n="lock" size={20} />}</span></div></a>); })}</div></main>;
}
const TALL = [[24, 86], [72, 74], [28, 60], [73, 46], [27, 32], [66, 17]], WIDE = [[9, 72], [25, 38], [42, 70], [58, 34], [75, 66], [91, 32]], hello = new Set<string>();
export function World({ w }: { w: number }) {
  const p = useMe(), W = WORLDS[w]; const [intro, setIntro] = useState(() => p.worlds[w] === 0 && !hello.has(p.id + w));
  const mq = useRef(matchMedia('(min-width: 760px)')); const [wide, setWide] = useState(mq.current.matches); useEffect(() => { const f = () => setWide(mq.current.matches); mq.current.addEventListener('change', f); return () => mq.current.removeEventListener('change', f); }, []);
  if (!W || !worldOpen(p, w)) return <main class="page"><Top title="Lantern Journey" back="#/worlds" /><p>This world is still asleep.</p></main>;
  if (intro) return <Stage w={w} scene={withPast(p, w, sceneAt(w, 0)!)} lit={0} end="Let's go" done={() => { hello.add(p.id + w); begun(); setIntro(false); }} />;
  const n = p.worlds[w], cur = Math.floor(n / 5), P = wide ? WIDE : TALL;
  const path = P.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1]; return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }).join('');
  return (
    <main class={`page scene-page ${W.dark ? 'dark' : ''}`}><Top title={W.name} back="#/worlds"><Btn kind="plain" icon="learn" label="Hear the story of this world" href={`#/story/${w}`} /><span class="count">{Math.min(6, cur)} / 6</span></Top>
      <div class="scene"><Backdrop w={w} class="scene-bg" lit={n / 30} />
        <svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={path} /></svg>
        {W.spots.map((s, i) => { const on = i < cur, now = i === cur, k = now ? n % 5 : on ? 5 : 0; return (
          <button type="button" key={i} class={`spot ${on ? 'lit' : now ? 'now' : 'dim'}`} style={{ left: P[i][0] + '%', top: P[i][1] + '%' }} disabled={!on && !now} onClick={() => { sfx('tap'); go(`/world/${w}/${i}`); }} aria-label={`${s.name}. ${on ? 'Lantern lit' : now ? `${k} of 5 puzzles solved` : 'Not open yet'}`}>
            <Spot w={w} i={i} lit={on} size="100%" />{i === 5 && <span class="dare"><Friend id={W.guide} size={38} /></span>}<span class="spot-name">{s.name}</span><span class="lights">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k ? 'on' : ''} />)}</span>{now && <span class="here"><Bird outfit={p.outfit} round={false} size={52} /></span>}</button>); })}
      </div>
    </main>
  );
}

const label = (x: Item) => (isRiddle(x) ? KINDS[x.kind].name : THEMES[x.themes[0] === 'z' && x.themes[1] ? x.themes[1] : x.themes[0]].name);
export function WorldStop({ w, i }: { w: number; i: number }) {
  const p = useMe(); const W = WORLDS[w]; const [all, bad, again] = useLoad(worldItems, []);
  const replay = useRef(p.worlds[w] >= (i + 1) * 5); const [k, setK] = useState(() => (replay.current ? 0 : p.worlds[w] % 5)); const [ok, setOk] = useState(false), [fin, setFin] = useState(false), [tell, setTell] = useState(false), [told, setTold] = useState(false), [met, setMet] = useState(-1), [dared, setDared] = useState(false), hard = useRef(0);
  if (!W || !W.spots[i] || !worldOpen(p, w) || i > lit(p, w)) return <main class="page"><Top title="Lantern Journey" back="#/worlds" /><p>This lantern is not ready yet.</p></main>;
  if (bad) return <Trouble again={again} />; if (!all) return <Loading />;
  const five = all.slice(w * 30 + i * 5, w * 30 + i * 5 + 5), z = five[k], up = hard.current > 3 && !eggReady(p) ? { text: 'Some easier puzzles', to: '/practice' } : nextUp(p), trick = replay.current || met === k || ok ? null : meet(p, w, i * 5 + k), first = trick?.steps[0], scene = replay.current ? undefined : sceneAt(w, i + 1);
  if (tell) return <Stage w={w} scene={withPast(p, w, scene!)} end={i === 5 ? 'Hooray!' : 'Go on'} done={() => { begun(); setTell(false); setTold(true); }} />;
  if (fin) { const story = scene && !told; return <main class={`page finish lantern ${W.dark ? 'dark' : ''}`}><Backdrop w={w} class="scene-bg" lit={1} /><Say text={`${W.spots[i].name} is glowing!`} />{!replay.current && !told && <Confetti />}<div class="big-spot"><Spot w={w} i={i} lit size={230} /></div><h1>{W.spots[i].name} is glowing!</h1><p>{i === 5 && !replay.current ? `All six lanterns of ${W.name} are lit!` : 'One more lantern shines in the dark.'}</p><div class="row center">{story ? <Btn big kind="gold" icon="learn" onClick={() => setTell(true)}>The story goes on</Btn> : <>{up && <Btn big kind="gold" href={`#${up.to}`}>{up.text}</Btn>}<Btn big kind={up ? 'soft' : 'gold'} href={i === 5 ? '#/worlds' : `#/world/${w}`}>{i === 5 ? 'See all worlds' : 'Back to the path'}</Btn></>}</div></main>; }
  if (i === 5 && !k && !dared) return <main class="page game"><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="duo solo"><div class="side"><Pip text={STORY[w].dare} who={<Friend id={W.guide} />} mood="cheer" /><ol class="tasks">{five.map((x, j) => <li key={j}><b>{j + 1}</b>{label(x)}</li>)}</ol><Btn big kind="gold" onClick={() => setDared(true)}>I am ready</Btn></div></div></main>;
  if (trick && first?.t === 'say') return <main class="page game"><Top title={`New trick: ${trick.name}`} back={`#/world/${w}`} /><Show s={first} next={() => setMet(k)} /></main>;
  const book = (clean: boolean) => { if (!clean) hard.current++; update((q) => { note(q, z, clean); if (!replay.current) { if (!isRiddle(z)) q.rating = newRating(q, z.rating, clean); q.worlds[w] = Math.max(q.worlds[w], i * 5 + k + 1); reward(q, clean ? 2 : 1, 1); if (k === 4) reward(q, 3, i === 5 ? 20 : 8, 'Lantern lit!'); } }); };
  const on = () => { setOk(false); if (k < 4) setK(k + 1); else { sfx('lantern'); setFin(true); } };
  return <main class="page game"><Top title={W.spots[i].name} back={`#/world/${w}`} /><div class="lights big">{[0, 1, 2, 3, 4].map((j) => <i key={j} class={j < k + (ok ? 1 : 0) ? 'on' : ''} />)}</div>
    {isRiddle(z) ? <RiddleView key={z.id} r={z} next={(clean) => { book(clean); on(); }} />
      : <Solver p={z} onDone={(r) => { setOk(true); book(r.mistakes + r.hints === 0); }} side={ok ? <Btn big onClick={on}>{k < 4 ? 'Next puzzle' : 'Light the lantern!'}</Btn> : null} />}</main>;
}

/** The book of the story. Every chapter the child has been to can be heard again. */
export function Story() {
  const p = useMe();
  return <main class="page"><Top title="The story so far" back="#/worlds" read /><ol class="tale-book">{ORDER.map((w, i) => { const W = WORLDS[w], s = heard(p, w), ok = s.length > 0; return (
    <li key={w}><a class={`chapter-card ${W.dark ? 'dark' : ''} ${ok ? '' : 'locked'}`} href={ok ? `#/story/${w}` : undefined} aria-disabled={!ok} onClick={() => ok && sfx('tap')}><Backdrop w={w} class="hero-bg" lit={ok ? s.length / 4 : 0} />{ok ? <Friend id={W.guide} size={72} /> : <span class="who-knows"><Icon n="lock" size={26} /></span>}<div><small>Chapter {i + 1}</small><b>{ok ? W.name : 'What happens next?'}</b><span class="lights">{STORY[w].scenes.map((x) => <i key={x.at} class={s.includes(x) ? 'on' : ''} />)}</span></div></a></li>); })}</ol></main>;
}
export function Chapter({ w }: { w: number }) {
  const s = useRef(STORY[w] && WORLDS[w] ? heard(me(), w) : []).current, [i, setI] = useState(0); const back = () => { begun(); go('/story'); };
  if (!s.length) return <main class="page"><Top title="The story so far" back="#/story" /><p>This chapter is still to come.</p></main>;
  return <Stage key={i} w={w} scene={s[i]} lit={s[i].at / 6} end={i + 1 < s.length ? 'Go on' : 'The end of this chapter'} done={() => (i + 1 < s.length ? setI(i + 1) : back())} />;
}
