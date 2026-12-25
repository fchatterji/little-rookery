import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { RANKS, LESSONS, lessonById } from '../content/lessons';
import type { Lesson, Page, Step } from '../content/lesson-types';
import { Btn, Cheer, Pip, Stars, Bar, Top, Confetti, Loading, Trouble, Say as Aloud, useLoad } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter } from '../ui/critters';
import { calm, middle, useScript } from '../ui/motion';
import { burst } from '../anim/particles';
import { glide, pose } from '../anim/keys';
import { lookAt, perform } from '../anim/actor';
import { BOTS } from '../content/bots';
import { Solver } from '../ui/Solver';
import { StepView } from './Steps';
import { Card, NestEgg, mix } from '../ui/small';
import { Board } from '../ui/Board';
import { setFor, type Puzzle } from '../core/library';
import { rankOpen, nextLesson, nextTest, nextUp, warmSteps } from '../core/pace';
import { sfx, say, canSpeak } from '../core/sound';
import { useMe, SHAPE, update, reward, log, today, holdNotes, type Profile } from '../state/store';
import { feel, HIT, hit, jump, mark, party, slam, starAt } from '../anim/joy';
import { lift } from '../anim/turn';

interface Part { name?: string; lessons: Lesson[] }
/** The lessons of a rank, chapter by chapter. */
function chapters(list: Lesson[]) { const out: Part[] = []; for (const l of list) { if (l.part || !out.length) out.push({ name: l.part, lessons: [] }); out[out.length - 1].lessons.push(l); } return out; }
const count = (p: Profile, L: Lesson[]) => L.filter((l) => p.lessons[l.id]).length;
/** One bead for each lesson: filled when it is done, with a ring around the one that is next. */
const Beads = ({ list, now, size = 15 }: { list: Lesson[]; now?: string; size?: number }) => { const p = useMe(); return <span class="beads" aria-hidden="true">{list.map((l) => <i key={l.id} class={`${p.lessons[l.id] ? 'on' : ''} ${l.id === now ? 'now' : ''}`}><Icon n={l.icon} size={size} /></i>)}</span>; };
/** What was open above folds up, so what was tapped must not slide off the screen. */
const stay = (el: Element) => requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' }));
/** Every rank opens at one chapter: the one with the next lesson, or the first that is not finished. */
function Chapters({ i, ok, next }: { i: number; ok: boolean; next?: (typeof LESSONS)[number] }) {
  const p = useMe(), r = RANKS[i], C = chapters(r.lessons), at = C.findIndex((c) => c.lessons.some((l) => (next?.rank === i ? l.id === next.id : !p.lessons[l.id]))), [open, setOpen] = useState(Math.max(0, at));
  return <>{C.map((c, n) => { const on = open === n, done = count(p, c.lessons), all = done === c.lessons.length; return <section key={n} class={`chapter ${on ? 'open' : ''}`}>
    <button type="button" class="chap-head" aria-expanded={on} onClick={(e) => { setOpen(on ? -1 : n); sfx('tap'); stay(e.currentTarget); }}><span><b>{c.name ?? r.name}</b><Beads list={c.lessons} now={next?.id} /></span><em>{all ? <Icon n="check" size={24} /> : ok ? `${done} / ${c.lessons.length}` : <Icon n="lock" size={20} />}</em></button>
    {on && <ol class="tiles">{c.lessons.map((l) => ok ? (
      <li key={l.id}><a class={`tile ${next?.id === l.id ? 'next' : ''} ${p.lessons[l.id] ? 'done' : ''}`} href={`#/lesson/${l.id}`}>{!!p.tests[r.id] && !p.lessons[l.id] && <i class="new">New</i>}<span class="tile-ic"><Icon n={l.icon} size={34} /></span><b>{l.name}</b><small>{l.about}</small><Stars n={p.lessons[l.id] ?? 0} size={18} /></a></li>
    ) : <li key={l.id}><div class="tile"><span class="tile-ic"><Icon n="lock" size={30} /></span><b>{l.name}</b><small>{l.about}</small></div></li>)}</ol>}
  </section>; })}</>;
}
export function Learn() {
  const p = useMe(), next = nextLesson(p), test = next ? -1 : nextTest(p);
  const cur = next?.rank ?? (test < 0 ? RANKS.length - 1 : test);
  const [open, setOpen] = useState(cur);
  return (
    <main class="page"><Top title="Lessons" read />
      {next && <a class="hero learn" href={`#/lesson/${next.id}`}><Chalk /><div><small>{p.place?.id === next.id ? 'Carry on' : 'Next lesson'}</small><h2>{next.name}</h2><p>{next.about}</p><span class="btn gold"><span>{p.place?.id === next.id ? 'Carry on' : 'Start'}</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {test >= 0 && <a class="hero learn" href={`#/test/${RANKS[test].id}`}><Chalk /><div><small>All lessons done</small><h2>{RANKS[test].name} test</h2><p>Show what you can do!</p><span class="btn gold"><span>Start</span></span></div><Bird outfit={p.outfit} round={false} size={130} mood="cheer" /></a>}
      {Object.keys(p.lessons).length > 0 && <div class="cards"><Card to="#/warmup" icon="fire" c="#ef6351" t="Warm-up" d={p.warmDay === today() ? 'Done for today' : 'Five quick questions from your lessons'} done={p.warmDay === today()} /><Card to="#/notebook" icon="pencil" c="#7d4fb0" t="My notebook" d={((n) => `${n} page${n === 1 ? '' : 's'}`)(LESSONS.filter((l) => l.page && p.lessons[l.id]).length)} /></div>}
      <div class="ranks">
        {RANKS.map((r, i) => {
          const ok = rankOpen(p, i), done = count(p, r.lessons), left = r.lessons.length - done, on = open === i;
          return (
            <section key={r.id} class={`rank ${ok ? '' : 'locked'} ${on ? 'open' : ''}`} style={{ '--c': r.color }}>
              <button type="button" class="rank-head" aria-expanded={on} onClick={(e) => { setOpen(on ? -1 : i); sfx('tap'); stay(e.currentTarget); }}>
                <NestEgg i={i} /><span><b>{r.name}</b><small>{r.about}</small>{ok && done > 0 && left > 0 && <Bar v={done} max={r.lessons.length} color={r.color} />}</span>
                <em>{p.tests[r.id] ? <><Icon n="crown" size={26} />{done > 0 && left > 0 && <small>{left} new</small>}</> : ok ? `${done} / ${r.lessons.length}` : <Icon n="lock" size={24} />}</em>
              </button>
              {on && <div class="rank-body">
                {!ok && <p class="note">Pass the {RANKS[i - 1].name} test to open these lessons.</p>}
                <Chapters i={i} ok={ok} next={next} />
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
export function LessonPlayer({ id }: { id: string }) {
  const lesson = lessonById(id); const p = useMe(); const place = p.place?.id === id && lesson && p.place.i < lesson.steps.length ? p.place : null;
  const [i, setI] = useState(place?.i ?? 0); const [done, setDone] = useState(false); const slips = useRef(place?.slips ?? 0);
  if (!lesson) return <main class="page"><Top title="Lessons" back="#/learn" /><p>I could not find that lesson.</p></main>;
  if (!rankOpen(p, lesson.rank)) return <main class="page"><Top title={lesson.name} back="#/learn" /><Pip text="This lesson is still locked. Pass the test before it to open it." /><Btn href="#/learn">Back to lessons</Btn></main>;
  const step = lesson.steps[i];
  const next = () => {
    if (i + 1 < lesson.steps.length) { setI(i + 1); update((q) => { q.place = { id, i: i + 1, slips: slips.current, v: SHAPE }; }); return; }
    const stars = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1; lift(); holdNotes(starAt(stars - 1) + 1900); // the stars first, the purse after them
    update((q) => { const old = q.lessons[id] ?? 0; q.lessons[id] = Math.max(old, stars); log(q, 'lessons'); q.place = null; reward(q, Math.max(0, stars - old), old ? 1 : 5, ''); });
    sfx('win'); setDone(true);
  };
  if (done) {
    const s = slips.current <= 1 ? 3 : slips.current <= 4 ? 2 : 1; const l = nextLesson(p), t = nextTest(p), more = l ? { text: `Next: ${l.name}`, to: `/lesson/${l.id}` } : t >= 0 ? { text: `${RANKS[t].name} test`, to: `/test/${RANKS[t].id}` } : null, up = nextUp(p, id) ?? more;
    const part = chapters(RANKS[lesson.rank].lessons).find((c) => c.lessons.some((x) => x.id === id))!, whole = count(p, part.lessons) === part.lessons.length;
    const how = whole && part.name ? `You finished the chapter "${part.name}"!` : s === 3 ? 'Perfect flying!' : 'Well done! Play it again any time to earn three stars.';
    return (
      <main class="page finish">{(s === 3 || whole) && <Confetti n={whole ? 90 : 56} delay={starAt(s - 1)} />}<Aloud text={`Lesson done! You have ${s} star${s > 1 ? 's' : ''}. ${whole ? how : ''} ${lesson.page ? `For your notebook: ${lesson.page.text}` : ''} ${up ? `${up.text}.` : ''}`} /><Cheer outfit={p.outfit} at={starAt(s - 1) + 1180} /><h1>Lesson done!</h1><Stars n={s} size={62} /><div class="chapter-beads" style={{ '--c': RANKS[lesson.rank].color }}><Beads list={part.lessons} now={id} size={18} /></div><p>{how}{p.egg === today() && ' This is a good place to stop, too.'}</p>{lesson.page && <PageCard page={lesson.page} title="For your notebook" />}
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
  return <div class="leaf">{to ? <a href={to} aria-label={`Lesson: ${title}`}>{inner}</a> : inner}{canSpeak && <button type="button" class="speak" aria-label={`Read aloud: ${title}`} onClick={() => say(`${title}. ${page.text}`)}><Icon n="sound" size={20} /></button>}</div>;
}
/** The pages of one rank at a time, the newest rank first: that is where a child looks something up. */
export function Notebook() {
  const p = useMe(), mine = RANKS.map((r) => ({ r, L: r.lessons.filter((l) => l.page && p.lessons[l.id]) })).filter((x) => x.L.length).reverse(), [k, setK] = useState(0), now = mine[k];
  return <main class="page"><Top title="My notebook" back="#/learn" />{now ? <>{mine.length > 1 && <div class="chips" role="group" aria-label="Choose a rank">{mine.map(({ r, L }, j) => <button type="button" key={r.id} class={j === k ? 'on' : ''} aria-pressed={j === k} onClick={() => { setK(j); sfx('tap'); }}>{r.name} ({L.length})</button>)}</div>}<div key={k} class="leaves">{now.L.map((l) => <PageCard key={l.id} page={l.page!} title={l.name} to={`#/lesson/${l.id}`} />)}</div></> : <><Pip text="Your notebook is still empty. Each lesson you finish adds a page." mood="think" /><svg class="blank" viewBox="0 0 220 130" aria-hidden="true"><path d="M10 24q50-16 100 6 50-22 100-6v92q-50-14-100 8-50-22-100-8z" fill="#7d4fb0" /><path d="M18 18q46-14 92 6v92q-46-20-92-8z" fill="#fffdf4" /><path d="M202 18q-46-14-92 6v92q46-20 92-8z" fill="#fffdf4" /><g stroke="#cfe0ee" stroke-width="3" fill="none"><path d="M30 38q34-6 68 6M30 56q34-6 68 6M30 74q34-6 68 6M122 44q34-12 68-6M122 62q34-12 68-6M122 80q34-12 68-6" /></g><path class="leafing" d="M110 24q40-18 84-12v90q-44-6-84 14z" fill="#fff" stroke="#dde8f0" stroke-width="2" /></svg><div class="row center"><Btn href="#/learn">To the lessons</Btn></div></>}</main>;
}
/** Five questions from lessons that were finished a while ago. */
export function WarmUp() {
  const p = useMe(), [set] = useState(() => warmSteps(p)), [i, setI] = useState(0), slips = useRef(0), first = useRef(p.warmDay !== today());
  if (!set.length) return <main class="page"><Top title="Warm-up" back="#/learn" /><Pip text="Finish a lesson first. Then I can ask you about it!" /><Btn href="#/learn">To the lessons</Btn></main>;
  if (i >= set.length) return <main class="page finish"><Confetti n={slips.current ? 24 : 54} delay={420} /><Aloud text="Warm-up done! Your wings are ready." /><Cheer outfit={p.outfit} at={1100} /><h1>Warm-up done!</h1><p>{slips.current ? 'Good work! These will come back another day, so you never forget them.' : 'Everything right at the first try!'}</p><div class="row center"><Btn big kind="gold" href={`#${nextUp(p)?.to ?? '/'}`}>{nextUp(p)?.text ?? 'Fly home'}</Btn><Btn big kind="soft" href="#/learn">All lessons</Btn></div></main>;
  const { step, lesson } = set[i];
  const next = () => { if (i + 1 === set.length) { update((q) => { for (const x of set) q.warm[x.lesson.id] = today(); q.warmDay = today(); log(q, 'training'); reward(q, first.current ? 2 : 0, first.current ? 4 : 1, 'Warmed up!'); }); sfx('win'); lift(); } setI(i + 1); };
  return <main class="page game"><Top title="Warm-up" back="#/learn"><span class="count">{i + 1} / {set.length}</span></Top><p class="from">From the lesson: {lesson.name}</p><StepView key={i} s={step as Step} next={next} slip={() => { slips.current++; }} /></main>;
}

const NEED = 6, TOTAL = 8, RULES = `Solve ${NEED} of ${TOTAL} puzzles on your first try, without hints. You can take the test as often as you like.`;
export function RankTest({ id }: { id: string }) {
  const i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], p = useMe(); const [salt, setSalt] = useState(() => String(Date.now() % 1000));
  const [ps, bad, again] = useLoad<Puzzle[]>(async () => (r ? setFor(r.test, TOTAL, salt) : []), [id, salt]);
  useEffect(() => () => holdNotes(0), []); // the ceremony comes first, then the badge
  const [k, setK] = useState(-1), [res, setRes] = useState<boolean[]>([]), [wait, setWait] = useState(false);
  if (!r) return <main class="page"><Top title="Test" back="#/learn" /></main>;
  if (bad) return <Trouble again={again} />; if (!ps) return <Loading />;
  const good = res.filter(Boolean).length, over = res.length >= TOTAL && !wait;
  if (k < 0) return <main class="page finish"><Aloud text={`${r.name} test. ${RULES}`} /><NestEgg i={i} size={120} /><h1>{r.name} test</h1><p>{RULES}</p><div class="row center"><Btn big kind="gold" onClick={() => { lift(); setK(0); }}>I am ready</Btn><Btn big kind="soft" href="#/learn">Not yet</Btn></div></main>;
  if (over) {
    const pass = good >= NEED;
    if (pass) return <Promotion i={i} good={good}><Btn big kind="gold" icon="print" href={`#/certificate/${r.id}`}>My certificate</Btn><Btn big kind="soft" href="#/learn">{i < RANKS.length - 1 ? `Open ${RANKS[i + 1].name} lessons` : 'All lessons'}</Btn></Promotion>;
    const near = good >= NEED - 2, head = near ? 'So close!' : 'Good try!', more = near ? 'Take a little break, and try again. You can do this!' : 'Some of these were new for you. The lessons show how they work. Then try again!', retry = () => { setRes([]); setK(-1); setSalt(String(Date.now() % 1000)); };
    return <main class="page finish"><Aloud text={`${head} ${good} of ${TOTAL} right. ${more}`} /><Bird outfit={p.outfit} round={false} size={150} mood="happy" /><h1>{head}</h1><p>{good} of {TOTAL} right. {more}</p><div class="row center"><Btn big kind={near ? 'gold' : 'soft'} onClick={retry}>Try again</Btn><Btn big kind={near ? 'soft' : 'gold'} href="#/learn">To the lessons</Btn></div></main>;
  }
  return <main class="page game"><Top title={`${r.name} test`} back="#/learn"><span class="count">{Math.min(k + 1, TOTAL)} / {TOTAL}</span></Top><div class="pips">{ps.map((_, j) => <i key={j} class={res[j] === undefined ? '' : res[j] ? 'yes' : 'no'} />)}</div>
    <Solver p={ps[k]} noHint onDone={(x) => {
      const n = [...res, x.mistakes + x.hints === 0]; setRes(n); setWait(true);
      if (n.length >= TOTAL) holdNotes(20000); if (n.length >= TOTAL) update((q) => { log(q, 'lessons'); if (n.filter(Boolean).length >= NEED) { const first = !q.tests[r.id]; q.tests[r.id] ||= Date.now(); reward(q, first ? 10 : 0, first ? 25 : 2); } });
    }} side={wait ? <Btn big onClick={() => { if (res.length >= TOTAL) { lift(); holdNotes(good < NEED ? 900 : 4300); } setWait(false); if (res.length < TOTAL) setK(k + 1); else if (good < NEED) sfx('lose'); }}>{res.length < TOTAL ? 'Next puzzle' : 'See my result'}</Btn> : null} /></main>;
}
/** A new rank: the curtain opens, the old picture turns into the new one, and the friends cheer. The buttons are there from the start, and a tap goes straight to the end. */
function Promotion({ i, good, children }: { i: number; good: number; children: ComponentChildren }) {
  const r = RANKS[i], p = useMe(), [k, skip] = useScript([950, 1800, 2450]), up = k >= 2, pic = useRef<HTMLSpanElement>(null), title = `You passed! You are ${/^[AEIOU]/.test(r.name) ? 'an' : 'a'} ${r.name}!`;
  useLayoutEffect(() => {
    if (k === 1) sfx('crack'); if (up && k === 2 || k === 3 && calm()) sfx('win'); if (calm()) return; const el = pic.current!, box = el.parentElement!, guests = [...box.querySelectorAll('.guest')], bird = box.querySelector('.hero-bird'), at = middle(el);
    // Everybody looks up, the old picture trembles more and more, and draws itself together before it bursts.
    if (k === 1) { feel('take'); guests.concat(bird!).forEach((e) => lookAt(e, el, 1200)); const was = el.querySelector('.was'); pose(was, Array.from({ length: 13 }, (_, i) => ({ rotate: `${(i % 2 ? 1 : -1) * i * 0.9}deg`, scale: String(1 + i * 0.012) })).concat([{ rotate: '0deg', scale: '.62' }]), 850, { fill: 'forwards' }); }
    if (k !== 2) return; feel('win'); mark(at, 92, true); burst(at, { kind: ['paper', 'feather', 'star'], n: 26, speed: 640, colors: [r.color, '#ffc93c', '#fff'] }); party(84, 260);
    pose(el.querySelector('.now'), [{ transform: 'scale(.4) rotate(-50deg)', easing: 'cubic-bezier(.1, .8, .3, 1)' }, { transform: 'scale(1.55) rotate(9deg)', offset: 0.24, easing: 'ease-in-out' }, { transform: 'scale(1.42) rotate(-3deg)', offset: 0.4, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { transform: 'scale(.84)', offset: 0.6, easing: 'ease-out' }, { transform: 'scale(1.1)', offset: 0.78, easing: 'ease-in-out' }, { transform: 'none' }], 1050);
    hit(box.querySelectorAll('.podium, .curtain'), 9, at); jump(bird, 34, 90, 3, 620); perform(bird, 'cheer'); guests.forEach((e, i) => { jump(e, 18, 160 + i * 95, 4, 540); setTimeout(() => perform(e, i % 2 ? 'clap' : 'cheer'), 160 + i * 95); });
  }, [k]);
  return <main class={`page finish ceremony k${k} ${up ? 'is-new' : ''}`} style={{ '--c': r.color }} onClick={(e) => { if (!(e.target as Element).closest('a, button')) skip(); }}>{up && <Aloud text={title} />}
    <div class="theatre"><i class="cone" /><i class="cone b" /><i class="sunrays" /><i class="hoop" />
      {[0, 1, 2, 3].map((j) => <span key={j} class={`guest f${j}`}><Critter kind={BOTS[(i * 2 + j * 3) % BOTS.length].animal} size="100%" bare mood={up ? 'cheer' : 'happy'} /></span>)}
      <svg class="podium" viewBox="0 0 160 70" aria-hidden="true"><path d="M8 70V34h144v36z" fill={mix(r.color, 78)} /><path d="M36 34V14h88v20z" fill="var(--c)" /><path d="M36 14h88v6H36zM8 34h144v6H8z" fill="#fff" opacity=".35" /></svg>
      <span class="hero-bird"><Bird outfit={p.outfit} round={false} size="100%" mood={up ? 'cheer' : 'think'} /></span>
      <span ref={pic} class="rank-pic"><span class="was">{i ? <NestEgg i={i - 1} size={104} /> : <svg viewBox="0 0 64 64" width="104" height="104" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#fff" /><path d="M32 12c9 0 14 12 14 20a14 14 0 0 1-28 0c0-8 5-20 14-20z" fill="#e6edf1" stroke="#22304a" stroke-width="2.200" /></svg>}</span><span class="now"><NestEgg i={i} size={104} /></span></span>
      <i class="curtain" /><i class="curtain b" /><i class="pelmet" /></div>
    <h1 class="late">{title}</h1><p class="late">{good} of {TOTAL} right.</p><div class="row center">{children}</div></main>;
}
/** A name that can be written letter by letter. Scripts that join their letters stay in one piece. */
const Written = ({ name }: { name: string }) => <><span class="sr">{name}</span><span aria-hidden="true">{name.normalize('NFC').split(' ').map((w, i) => <>{i ? ' ' : ''}<span class="word">{(/^[\u0020-\u052f\u1e00-\u1fff]+$/.test(w) ? [...w] : [w]).map((c) => <i>{c}</i>)}</span></>)}</span></>;
export function Certificate({ id }: { id: string }) {
  const p = useMe(), i = RANKS.findIndex((r) => r.id === id), r = RANKS[i], when = r && p.tests[r.id], ref = useRef<HTMLElement>(null);
  // The paper swings on its nail, the name is written, and then the seal comes down on it with all its weight.
  useLayoutEffect(() => {
    const el = ref.current; if (!el || calm()) return; const q = (c: string) => el.querySelector(c), L = [...el.querySelectorAll('h1 i')], t0 = 480, each = Math.min(75, 620 / L.length), down = t0 + L.length * each + 330;
    glide(el, (k) => ({ rotate: `${(-5 * (1 - k)).toFixed(2)}deg`, translate: `0 ${(-22 * (1 - k)).toFixed(1)}px` }), { hz: 1.7, z: 0.3 }); glide(q('svg'), (k) => ({ scale: String(+(0.4 + 0.6 * k).toFixed(3)) }), { hz: 3, z: 0.36, delay: 170 });
    L.forEach((e, n) => pose(e, [{ transform: 'translateY(.5em) scale(.2, .5)', opacity: 0, easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: 'translateY(-.24em) scale(.94, 1.14)', opacity: 1, offset: 0.45, easing: 'cubic-bezier(.6, 0, .9, .5)' }, { transform: 'scale(1.14, .82)', offset: 0.74, easing: 'ease-in-out' }, { transform: 'none', opacity: 1 }], 340, { delay: t0 + n * each, fill: 'backwards' }));
    const seal = q('.seal')!; slam(seal, down - HIT, 3.6, -46); const at = setTimeout(() => {
      sfx('star'); feel('big'); mark(middle(seal), 52, true); glide(el, (k) => ({ scale: String(+(1 - 0.026 * (1 - k)).toFixed(4)), rotate: `${(0.9 * (1 - k)).toFixed(2)}deg` }), { hz: 4.2, z: 0.26, early: false }); hit([...el.children].filter((e) => e !== seal), 6, middle(seal)); jump(q('.cert-foot svg'), 20, 260, 2);
    }, down); return () => clearTimeout(at);
  }, [id]);
  if (!when) return <main class="page"><Top title="Certificate" back="#/learn" /><p>Pass the test to get this certificate.</p></main>;
  return <main class="page"><Top title="Certificate" back="#/learn"><Btn icon="print" onClick={() => print()}>Print</Btn></Top>
    <article ref={ref} class="cert" style={{ '--c': r.color }}><NestEgg i={i} size={110} /><small>Little Rookery</small><h2>{r.name}</h2><p>This certificate is proudly given to</p><h1><Written name={p.name} /></h1><p>for learning: {r.about.toLowerCase()}.</p><div class="cert-foot"><span>{new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</span><Bird outfit={p.outfit} size={84} /><span>Pip, head of the nest</span></div><svg class="seal" viewBox="0 0 80 80" aria-hidden="true"><path d="M26 46L16 78l12-5 7 7 8-28zM54 46l10 32-12-5-7 7-8-28z" fill={mix(r.color, 70)} /><circle cx="40" cy="32" r="28" fill="var(--c)" stroke="#fff" stroke-width="3" stroke-dasharray="6 4" /><path d="M26 20h6v4h5v-4h6v4h5v-4h6v11q0 4-4 4H30q-4 0-4-4zM31 37h18l3 9H28z" fill="#fff" /></svg></article></main>;
}
