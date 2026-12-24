import { useRef, useState } from 'preact/hooks';
import { RANKS, LESSONS, lessonById } from '../content/lessons';
import type { Lesson, Page, Step } from '../content/lesson-types';
import { Btn, Pip, Stars, Bar, Top, Confetti, Loading, Trouble, Say as Aloud, go, useLoad } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird } from '../ui/critters';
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
      {next && <a class="hero learn" href={`#/lesson/${next.id}`}><div><small>{p.place?.id === next.id ? 'Carry on' : 'Next lesson'}</small><h2>{next.name}</h2><p>{next.about}</p><span class="btn gold"><span>{p.place?.id === next.id ? 'Carry on' : 'Start'}</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {test >= 0 && <a class="hero learn" href={`#/test/${RANKS[test].id}`}><div><small>All lessons done</small><h2>{RANKS[test].name} test</h2><p>Show what you can do!</p><span class="btn gold"><span>Start</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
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
      <main class="page finish"><Confetti /><Aloud text={`Lesson done! You have ${s} star${s > 1 ? 's' : ''}. ${up ? `${up.text}.` : ''}`} /><Bird outfit={p.outfit} round={false} size={170} mood="cheer" /><h1>Lesson done!</h1><Stars n={s} size={52} /><p>{s === 3 ? 'Perfect flying!' : 'Well done! Play it again any time to earn three stars.'}{p.egg === today() && ' This is a good place to stop, too.'}</p>{lesson.page && <PageCard page={lesson.page} title="For your notebook" />}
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
  return <main class="page"><Top title="My notebook" back="#/learn" />{mine.length ? mine.map(({ r, L }) => <section key={r.id}><h2 class="sub">{r.name}</h2><div class="leaves">{L.map((l) => <PageCard key={l.id} page={l.page!} title={l.name} to={`#/lesson/${l.id}`} />)}</div></section>) : <Pip text="Your notebook is still empty. Each lesson you finish adds a page." />}</main>;
}
/** Five questions from lessons that were finished a while ago. */
export function WarmUp() {
  const p = useMe(), [set] = useState(() => warmSteps(p)), [i, setI] = useState(0), slips = useRef(0), first = useRef(p.warmDay !== today());
  if (!set.length) return <main class="page"><Top title="Warm-up" back="#/learn" /><Pip text="Finish a lesson first. Then I can ask you about it!" /><Btn href="#/learn">To the lessons</Btn></main>;
  if (i >= set.length) return <main class="page finish"><Confetti /><Aloud text="Warm-up done! Your wings are ready." /><Bird outfit={p.outfit} round={false} size={170} mood="cheer" /><h1>Warm-up done!</h1><p>{slips.current ? 'Good work! These will come back another day, so you never forget them.' : 'Everything right at the first try!'}</p><div class="row center"><Btn big kind="gold" href={`#${nextUp(p)?.to ?? '/'}`}>{nextUp(p)?.text ?? 'Fly home'}</Btn><Btn big kind="soft" href="#/learn">All lessons</Btn></div></main>;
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
    return <main class="page finish"><Aloud text={pass ? `You passed! You are a ${r.name}!` : 'So close! Practise a little and try again. You can do this.'} />{pass && <Confetti />}<NestEgg i={i} size={130} /><h1>{pass ? `You passed! You are a ${r.name}!` : 'So close!'}</h1><p>{good} of {TOTAL} right.{pass ? '' : ' Practise a little and try again. You can do this.'}</p><div class="row center">{pass ? <><Btn big kind="gold" icon="print" href={`#/certificate/${r.id}`}>My certificate</Btn><Btn big kind="soft" href="#/learn">{i < RANKS.length - 1 ? `Open ${RANKS[i + 1].name} lessons` : 'All lessons'}</Btn></> : <><Btn big kind="gold" onClick={() => { setRes([]); setK(-1); setSalt(String(Date.now() % 1000)); }}>Try again</Btn><Btn big kind="soft" href="#/learn">Back to lessons</Btn></>}</div></main>;
  }
  return <main class="page game"><Top title={`${r.name} test`} back="#/learn"><span class="count">{Math.min(k + 1, TOTAL)} / {TOTAL}</span></Top><div class="pips">{ps.map((_, j) => <i key={j} class={res[j] === undefined ? '' : res[j] ? 'yes' : 'no'} />)}</div>
    <Solver p={ps[k]} noHint onDone={(x) => {
      const n = [...res, x.mistakes + x.hints === 0]; setRes(n); setWait(true);
      if (n.length >= TOTAL) update((q) => { log(q, 'lessons'); if (n.filter(Boolean).length >= NEED) { const first = !q.tests[r.id]; q.tests[r.id] ||= Date.now(); reward(q, first ? 10 : 0, first ? 25 : 2); } });
    }} side={wait ? <Btn big onClick={() => { setWait(false); if (res.length < TOTAL) setK(k + 1); else sfx(good >= NEED ? 'win' : 'lose'); }}>{res.length < TOTAL ? 'Next puzzle' : 'See my result'}</Btn> : null} /></main>;
}
export function Certificate({ id }: { id: string }) {
  const p = useMe(), i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], when = r && p.tests[r.id];
  if (!when) return <main class="page"><Top title="Certificate" back="#/learn" /><p>Pass the test to get this certificate.</p></main>;
  return <main class="page"><Top title="Certificate" back="#/learn"><Btn icon="print" onClick={() => print()}>Print</Btn></Top>
    <article class="cert" style={{ '--c': r.color }}><NestEgg i={i} size={110} /><small>Little Rookery</small><h2>{r.name}</h2><p>This certificate is proudly given to</p><h1>{p.name}</h1><p>for learning: {r.about.toLowerCase()}.</p><div class="cert-foot"><span>{new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span><Bird outfit={p.outfit} size={84} /><span>Pip, head of the nest</span></div></article></main>;
}
