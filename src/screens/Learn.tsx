import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { RANKS, LESSONS, lessonById } from '../content/lessons';
import type { Lesson, Page, Step } from '../content/lesson-types';
import { Btn, Pip, Stars, Bar, Top, Confetti, Loading, Trouble, Say as Aloud, go, useLoad } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter } from '../ui/critters';
import { burst, calm, middle, useScript } from '../ui/motion';
import { BOTS } from '../content/bots';
import { Solver } from '../ui/Solver';
import { StepView } from './Steps';
import { Card } from './Puzzles';
import { Board } from '../ui/Board';
import { setFor, type Puzzle } from '../core/library';
import { rankOpen, nextLesson, nextTest, nextUp, warmSteps } from '../core/pace';
import { sfx } from '../core/sound';
import { useMe, SHAPE, update, reward, log, today } from '../state/store';

/** The lessons of a rank, chapter by chapter. */
function chapters(list: Lesson[]) { const out: { name?: string; lessons: Lesson[] }[] = []; for (const l of list) { if (l.part || !out.length) out.push({ name: l.part, lessons: [] }); out[out.length - 1].lessons.push(l); } return out; }
export function Learn() {
  const p = useMe(), next = nextLesson(p), test = next ? -1 : nextTest(p);
  const cur = next?.rank ?? (test < 0 ? RANKS.length - 1 : test);
  const [open, setOpen] = useState(cur);
  return (
    <main class="page"><Top title="Lessons" read />
      {next && <a class="hero learn" href={`#/lesson/${next.id}`}><Chalk /><div><small>{p.place?.id === next.id ? 'Carry on' : 'Next lesson'}</small><h2>{next.name}</h2><p>{next.about}</p><span class="btn gold"><span>{p.place?.id === next.id ? 'Carry on' : 'Start'}</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {test >= 0 && <a class="hero learn" href={`#/test/${RANKS[test].id}`}><Chalk /><div><small>All lessons done</small><h2>{RANKS[test].name} test</h2><p>Show what you can do!</p><span class="btn gold"><span>Start</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {Object.keys(p.lessons).length > 0 && <div class="cards"><Card to="#/warmup" icon="fire" c="#ef6351" t="Warm-up" d={p.warmDay === today() ? 'Done for today' : 'Five quick questions from your lessons'} done={p.warmDay === today()} /><Card to="#/notebook" icon="pencil" c="#7d4fb0" t="My notebook" d={`${LESSONS.filter((l) => l.page && p.lessons[l.id]).length} pages`} /></div>}
      <div class="ranks">
        {RANKS.map((r, i) => {
          const ok = rankOpen(p, i), done = r.lessons.filter((l) => p.lessons[l.id]).length, on = open === i;
          return (
            <section key={r.id} class={`rank ${ok ? '' : 'locked'} ${on ? 'open' : ''}`} style={{ '--c': r.color }}>
              <button type="button" class="rank-head" aria-expanded={on} onClick={() => { setOpen(on ? -1 : i); sfx('tap'); }}>
                <NestEgg i={i} /><span><b>{r.name}</b><small>{r.about}</small></span>
                <em>{p.tests[r.id] ? <Icon n="crown" size={26} /> : ok ? `${done} / ${r.lessons.length}` : <Icon n="lock" size={24} />}</em>
              </button>
              {on && <div class="rank-body">
                {!ok && <p class="note">Pass the {RANKS[i - 1].name} test to open these lessons.</p>}
                {chapters(r.lessons).map((c, n) => <div key={n} class="chapter">{c.name && <h3>{c.name}</h3>}<ol class="tiles">{c.lessons.map((l) => ok ? (
                  <li key={l.id}><a class={`tile ${next?.id === l.id ? 'next' : ''}`} href={`#/lesson/${l.id}`}>{!!p.tests[r.id] && !p.lessons[l.id] && <i class="new">New</i>}<span class="tile-ic"><Icon n={l.icon} size={34} /></span><b>{l.name}</b><small>{l.about}</small><Stars n={p.lessons[l.id] ?? 0} size={18} /></a></li>
                ) : <li key={l.id}><div class="tile"><span class="tile-ic"><Icon n="lock" size={30} /></span><b>{l.name}</b><small>{l.about}</small></div></li>)}</ol></div>)}
                <div class="row center">
                  {(ok || i === 0 || rankOpen(p, i - 1)) && <Btn kind={done === r.lessons.length && !p.tests[r.id] ? 'gold' : 'soft'} icon="crown" href={`#/test/${r.id}`}>{p.tests[r.id] ? 'Try the test again' : ok ? `${r.name} test` : `Skip ahead: ${r.name} test`}</Btn>}
                  {!!p.tests[r.id] && <Btn kind="soft" icon="print" href={`#/certificate/${r.id}`}>Certificate</Btn>}
                </div>
              </div>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
/** Drawings on the blackboard behind the next lesson. */
const Chalk = () => <svg class="chalk" viewBox="0 0 400 190" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".17"><path d="M205 34h12v9h9v-9h12v9h9v-9h12v18q0 6-6 6h-42q-6 0-6-6zM212 60l-4 34h48l-4-34M200 102h64" /><path d="M352 26l6 13 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2zM40 150q30-30 62-14m-12-8l12 8-10 11M196 148h52v26h-52zM222 148v26M196 161h52M330 96q24 8 30 40m-10-9l10 9 7-12" /><circle cx="152" cy="30" r="13" /><path d="M146 44l-7 26h26l-7-26M134 76h36" /></g><path d="M0 184h400v6H0z" fill="#00000026" /><path d="M250 182h26M284 183h14" stroke="#ffe27a" stroke-width="5" stroke-linecap="round" /></svg>;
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

export function LessonPlayer({ id }: { id: string }) {
  const lesson = lessonById(id); const p = useMe(); const place = p.place?.id === id && lesson && p.place.i < lesson.steps.length ? p.place : null;
  const [i, setI] = useState(place?.i ?? 0); const [done, setDone] = useState(false); const slips = useRef(place?.slips ?? 0);
  if (!lesson) return <main class="page"><Top title="Lessons" back="#/learn" /><p>I could not find that lesson.</p></main>;
  if (!rankOpen(p, lesson.rank)) return <main class="page"><Top title={lesson.name} back="#/learn" /><Pip text="This lesson is still locked. Pass the test before it to open it." /><Btn href="#/learn">Back to lessons</Btn></main>;
  const step = lesson.steps[i];
  const next = () => {
    if (i + 1 < lesson.steps.length) { setI(i + 1); update((q) => { q.place = { id, i: i + 1, slips: slips.current, v: SHAPE }; }); return; }
    const stars = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1;
    update((q) => { const old = q.lessons[id] ?? 0; q.lessons[id] = Math.max(old, stars); log(q, 'lessons'); q.place = null; reward(q, Math.max(0, stars - old), old ? 1 : 5, ''); });
    sfx('win'); setDone(true);
  };
  if (done) {
    const s = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1; const l = nextLesson(p), t = nextTest(p), more = l ? { text: `Next: ${l.name}`, to: `/lesson/${l.id}` } : t >= 0 ? { text: `${RANKS[t].name} test`, to: `/test/${RANKS[t].id}` } : null, up = nextUp(p, id) ?? more;
    return (
      <main class="page finish"><Confetti n={18 * s} delay={300 + s * 380} /><Aloud text={`Lesson done! You have ${s} star${s > 1 ? 's' : ''}. ${up ? `${up.text}.` : ''}`} /><div class="cheer-spot"><i class="sunrays" /><Bird outfit={p.outfit} round={false} size={170} mood="cheer" /></div><h1>Lesson done!</h1><Stars n={s} size={52} /><p>{s === 3 ? 'Perfect flying!' : 'Well done! Play it again any time to earn three stars.'}{p.egg === today() && ' This is a good place to stop, too.'}</p>{lesson.page && <PageCard page={lesson.page} title="For your notebook" />}
        <div class="row center">{up && <Btn big kind="gold" href={`#${up.to}`}>{up.text}</Btn>}{more && more.to !== up?.to && <Btn big kind="soft" href={`#${more.to}`}>{more.text}</Btn>}<Btn big kind={more && more.to !== up?.to ? 'plain' : 'soft'} href="#/learn">All lessons</Btn></div>
      </main>
    );
  }
  return (
    <main class="page game">
      <Top title={lesson.name} back="#/learn"><span class="count">{i + 1} / {lesson.steps.length}</span></Top>
      <Bar v={i} max={lesson.steps.length} label="Lesson progress" />
      <StepView key={id + i} s={step} next={next} slip={() => { slips.current++; }} back={i ? () => setI(i - 1) : undefined} />
    </main>
  );
}

/** One page of the notebook. */
function PageCard({ page, title, to }: { page: Page; title: string; to?: string }) {
  const inner = <><Board fen={page.fen} flip={page.flip} arrows={page.arrows} marks={page.marks} quiet coords={false} /><span><b>{title}</b><small>{page.text}</small></span></>;
  return to ? <a class="leaf" href={to}>{inner}</a> : <div class="leaf">{inner}</div>;
}
export function Notebook() {
  const p = useMe(), mine = RANKS.map((r) => ({ r, L: r.lessons.filter((l) => l.page && p.lessons[l.id]) })).filter((x) => x.L.length);
  return <main class="page"><Top title="My notebook" back="#/learn" />{mine.length ? mine.map(({ r, L }) => <section key={r.id}><h2 class="sub">{r.name}</h2><div class="leaves">{L.map((l) => <PageCard key={l.id} page={l.page!} title={l.name} to={`#/lesson/${l.id}`} />)}</div></section>) : <><Pip text="Your notebook is still empty. Each lesson you finish adds a page." mood="think" /><svg class="blank" viewBox="0 0 220 130" aria-hidden="true"><path d="M10 24q50-16 100 6 50-22 100-6v92q-50-14-100 8-50-22-100-8z" fill="#7d4fb0" /><path d="M18 18q46-14 92 6v92q-46-20-92-8z" fill="#fffdf4" /><path d="M202 18q-46-14-92 6v92q46-20 92-8z" fill="#fffdf4" /><g stroke="#cfe0ee" stroke-width="3" fill="none"><path d="M30 38q34-6 68 6M30 56q34-6 68 6M30 74q34-6 68 6M122 44q34-12 68-6M122 62q34-12 68-6M122 80q34-12 68-6" /></g><path class="leafing" d="M110 24q40-18 84-12v90q-44-6-84 14z" fill="#fff" stroke="#dde8f0" stroke-width="2" /></svg><div class="row center"><Btn href="#/learn">To the lessons</Btn></div></>}</main>;
}
/** Five questions from lessons that were finished a while ago. */
export function WarmUp() {
  const p = useMe(), [set] = useState(() => warmSteps(p)), [i, setI] = useState(0), slips = useRef(0), first = useRef(p.warmDay !== today());
  if (!set.length) return <main class="page"><Top title="Warm-up" back="#/learn" /><Pip text="Finish a lesson first. Then I can ask you about it!" /><Btn href="#/learn">To the lessons</Btn></main>;
  if (i >= set.length) return <main class="page finish"><Confetti /><Aloud text="Warm-up done! Your wings are ready." /><div class="cheer-spot"><i class="sunrays" /><Bird outfit={p.outfit} round={false} size={170} mood="cheer" /></div><h1>Warm-up done!</h1><p>{slips.current ? 'Good work! These will come back another day, so you never forget them.' : 'Everything right at the first try!'}</p><div class="row center"><Btn big kind="gold" href={`#${nextUp(p)?.to ?? '/'}`}>{nextUp(p)?.text ?? 'Fly home'}</Btn><Btn big kind="soft" href="#/learn">All lessons</Btn></div></main>;
  const { step, lesson } = set[i];
  const next = () => { if (i + 1 === set.length) { update((q) => { for (const x of set) q.warm[x.lesson.id] = today(); q.warmDay = today(); log(q, 'training'); reward(q, first.current ? 2 : 0, first.current ? 4 : 1, 'Warmed up!'); }); sfx('win'); } setI(i + 1); };
  return <main class="page game"><Top title="Warm-up" back="#/learn"><span class="count">{i + 1} / {set.length}</span></Top><p class="from">From the lesson: {lesson.name}</p><StepView key={i} s={step as Step} next={next} slip={() => { slips.current++; }} /></main>;
}

const NEED = 6, TOTAL = 8;
export function RankTest({ id }: { id: string }) {
  const i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], p = useMe(); const [salt, setSalt] = useState(() => String(Date.now() % 1000));
  const [ps, bad, again] = useLoad<Puzzle[]>(async () => (r ? setFor(r.test, TOTAL, salt) : []), [id, salt]);
  const [k, setK] = useState(-1), [res, setRes] = useState<boolean[]>([]), [wait, setWait] = useState(false);
  if (!r) return <main class="page"><Top title="Test" back="#/learn" /></main>;
  if (bad) return <Trouble again={again} />; if (!ps) return <Loading />;
  const good = res.filter(Boolean).length, over = res.length >= TOTAL && !wait;
  if (k < 0) return <main class="page finish"><NestEgg i={i} size={120} /><h1>{r.name} test</h1><p>Solve {NEED} of {TOTAL} puzzles on your first try, without hints. You can take the test as often as you like.</p><div class="row center"><Btn big kind="gold" onClick={() => setK(0)}>I am ready</Btn><Btn big kind="soft" href="#/learn">Not yet</Btn></div></main>;
  if (over) {
    const pass = good >= NEED;
    if (pass) return <Promotion i={i} good={good}><Btn big kind="gold" icon="print" href={`#/certificate/${r.id}`}>My certificate</Btn><Btn big kind="soft" href="#/learn">{i < RANKS.length - 1 ? `Open ${RANKS[i + 1].name} lessons` : 'All lessons'}</Btn></Promotion>;
    return <main class="page finish"><Aloud text="So close! Practise a little and try again. You can do this." /><Bird outfit={p.outfit} round={false} size={150} mood="sad" /><h1>So close!</h1><p>{good} of {TOTAL} right. Practise a little and try again. You can do this.</p><div class="row center">{<><Btn big kind="gold" onClick={() => { setRes([]); setK(-1); setSalt(String(Date.now() % 1000)); }}>Try again</Btn><Btn big kind="soft" href="#/learn">Back to lessons</Btn></>}</div></main>;
  }
  return <main class="page game"><Top title={`${r.name} test`} back="#/learn"><span class="count">{Math.min(k + 1, TOTAL)} / {TOTAL}</span></Top><div class="pips">{ps.map((_, j) => <i key={j} class={res[j] === undefined ? '' : res[j] ? 'yes' : 'no'} />)}</div>
    <Solver p={ps[k]} noHint onDone={(x) => {
      const n = [...res, x.mistakes + x.hints === 0]; setRes(n); setWait(true);
      if (n.length >= TOTAL) update((q) => { log(q, 'lessons'); if (n.filter(Boolean).length >= NEED) { const first = !q.tests[r.id]; q.tests[r.id] ||= Date.now(); reward(q, first ? 10 : 0, first ? 25 : 2); } });
    }} side={wait ? <Btn big onClick={() => { setWait(false); if (res.length < TOTAL) setK(k + 1); else if (good < NEED) sfx('lose'); }}>{res.length < TOTAL ? 'Next puzzle' : 'See my result'}</Btn> : null} /></main>;
}
/** A new rank: the curtain opens, the old picture turns into the new one, and the friends cheer. The buttons are there from the start, and a tap goes straight to the end. */
function Promotion({ i, good, children }: { i: number; good: number; children: ComponentChildren }) {
  const r = RANKS[i], p = useMe(), [k, skip] = useScript([500, 1350, 2000]), up = k >= 2, pic = useRef<HTMLSpanElement>(null), title = `You passed! You are a ${r.name}!`;
  useEffect(() => { if (k === 1) sfx('crack'); if (up && k === 2 || k === 3 && calm()) sfx('win'); if (k === 2) burst(middle(pic.current), { n: 22, r: 150, size: 22, ms: 950 }); }, [k]);
  return <main class={`page finish ceremony k${k} ${up ? 'is-new' : ''}`} style={{ '--c': r.color }} onClick={(e) => { if (!(e.target as Element).closest('a, button')) skip(); }}>{up && <><Aloud text={title} /><Confetti n={70} /></>}
    <div class="theatre"><i class="cone" /><i class="cone b" /><i class="sunrays" /><i class="hoop" />
      {[0, 1, 2, 3].map((j) => <span key={j} class={`fan f${j}`}><Critter kind={BOTS[(i * 2 + j * 3) % BOTS.length].animal} size="100%" bare mood={up ? 'cheer' : 'happy'} /></span>)}
      <svg class="podium" viewBox="0 0 160 70" aria-hidden="true"><path d="M8 70V34h144v36z" fill="color-mix(in srgb, var(--c) 78%, #22304a)" /><path d="M36 34V14h88v20z" fill="var(--c)" /><path d="M36 14h88v6H36zM8 34h144v6H8z" fill="#fff" opacity=".35" /></svg>
      <span class="hero-bird"><Bird outfit={p.outfit} round={false} size="100%" mood={up ? 'cheer' : 'think'} /></span>
      <span ref={pic} class="rank-pic"><span class="was">{i ? <NestEgg i={i - 1} size={104} /> : <svg viewBox="0 0 64 64" width="104" height="104" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#fff" /><path d="M32 12c9 0 14 12 14 20a14 14 0 0 1-28 0c0-8 5-20 14-20z" fill="#e6edf1" stroke="#22304a" stroke-width="2.200" /></svg>}</span><span class="now"><NestEgg i={i} size={104} /></span></span>
      <i class="curtain" /><i class="curtain b" /><i class="pelmet" /></div>
    <h1 class="late">{title}</h1><p class="late">{good} of {TOTAL} right.</p><div class="row center">{children}</div></main>;
}
export function Certificate({ id }: { id: string }) {
  const p = useMe(), i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], when = r && p.tests[r.id];
  if (!when) return <main class="page"><Top title="Certificate" back="#/learn" /><p>Pass the test to get this certificate.</p></main>;
  return <main class="page"><Top title="Certificate" back="#/learn"><Btn icon="print" onClick={() => print()}>Print</Btn></Top>
    <article class="cert" style={{ '--c': r.color }}><NestEgg i={i} size={110} /><small>Little Rookery</small><h2>{r.name}</h2><p>This certificate is proudly given to</p><h1>{p.name}</h1><p>for learning: {r.about.toLowerCase()}.</p><div class="cert-foot"><span>{new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span><Bird outfit={p.outfit} size={84} /><span>Pip, head of the nest</span></div><svg class="seal" viewBox="0 0 80 80" aria-hidden="true"><path d="M26 46L16 78l12-5 7 7 8-28zM54 46l10 32-12-5-7 7-8-28z" fill="color-mix(in srgb, var(--c) 70%, #22304a)" /><circle cx="40" cy="32" r="28" fill="var(--c)" stroke="#fff" stroke-width="3" stroke-dasharray="6 4" /><path d="M26 20h6v4h5v-4h6v4h5v-4h6v11q0 4-4 4H30q-4 0-4-4zM31 37h18l3 9H28z" fill="#fff" /></svg></article></main>;
}
