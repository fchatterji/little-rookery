// The notebook of the child: a real book on the desk. Every finished lesson has a page, every rank a list of its pages, and the last page is still empty and waits for the next lesson.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import '../styles/notebook.css';
import { RANKS } from '../content/lessons';
import type { Lesson } from '../content/lesson-types';
import { nextLesson, nextTest } from '../core/pace';
import { canSpeak, say, sfx } from '../core/sound';
import { useMe } from '../state/store';
import { glide } from '../anim/keys';
import { lookAt, perform } from '../anim/actor';
import { Board } from './Board';
import { Book } from './book';
import { Btn, Say, Stars, Top } from './common';
import { Bird } from './critters';
import { Icon } from './icons';
import { middle, useTalk } from './motion';
import { NestEgg } from './small';

type Sheet = { r: number; l?: Lesson } | { name: string; text: string; to: string; label: string };
/** Where each child has left its book open. */
const open = new Map<string, number>();
const Pencil = () => <svg class="jot-pencil" viewBox="0 0 150 26" aria-hidden="true"><g stroke="#22304a" stroke-width="2.500" stroke-linejoin="round"><path d="M22 3h104v20H22z" fill="#ffc93c" /><path d="M22 3L3 13l19 10z" fill="#f7dfb4" /><path d="M126 3h8v20h-8z" fill="#c9d3dc" /><path d="M134 3h8q5 0 5 5v10q0 5-5 5h-8z" fill="#ee8f8f" /></g><path d="M9 10L3 13l6 3z" fill="#22304a" /><path d="M22 10h104M22 16.500h104" stroke="#d99b1c" stroke-width="2" /></svg>;

export function Notebook() {
  const p = useMe(), ranks = RANKS.map((r, i) => ({ i, L: r.lessons.filter((l) => l.page && p.lessons[l.id]) })).filter((x) => x.L.length), nl = nextLesson(p), nt = nextTest(p);
  const sheets: Sheet[] = ranks.flatMap(({ i, L }): Sheet[] => [{ r: i }, ...L.map((l) => ({ r: i, l }))]);
  if (nl) sheets.push({ name: 'An empty page', text: `Finish the lesson "${nl.name}", and this page is yours.`, to: `/lesson/${nl.id}`, label: `Next: ${nl.name}` }); else if (nt >= 0) sheets.push({ name: 'An empty page', text: `The ${RANKS[nt].name} test opens many new pages.`, to: `/test/${RANKS[nt].id}`, label: `${RANKS[nt].name} test` });
  // It opens at the page that was written last.
  const n = sheets.length, fresh = () => sheets.reduce((a, s, i) => ('l' in s && s.l && (p.learned?.[s.l.id] ?? '') >= day(a) ? i : a), 0), day = (i: number) => { const s = sheets[i]; return 'l' in s && s.l ? p.learned?.[s.l.id] ?? '' : ''; };
  const [at, setAt] = useState(() => Math.min(open.get(p.id) ?? fresh(), n - 1)), [aim, setAim] = useState(at), turn = useRef<((i: number) => void) | null>(null), bird = useRef<HTMLSpanElement>(null);
  const mq = useRef(matchMedia('(min-width: 760px)')), [wide, setWide] = useState(mq.current.matches); useEffect(() => { const f = () => setWide(mq.current.matches); mq.current.addEventListener('change', f); return () => mq.current.removeEventListener('change', f); }, []);
  const go = (i: number) => { open.set(p.id, i); setAt(i); setAim(i); }, rankOf = (i: number) => { const s = sheets[i]; return 'r' in s ? s.r : -1; }, name = (i: number) => { const s = sheets[i]; return 'name' in s ? s.name : s.l?.name ?? `${RANKS[s.r].name} pages`; };
  const read = (i: number) => { const s = sheets[i]; return 'name' in s ? `${s.name}. ${s.text}` : s.l ? `${s.l.name}. ${s.l.page!.text}` : `${RANKS[s.r].name}. Tap a page to open it.`; };
  // Whoever reads along looks at the page, and nods when it is a new one. Read out loud, it reads.
  const [loud, setLoud] = useState(0), talk = useTalk(loud ? read(at) + '\u200b'.repeat(loud % 3) : ''); useLayoutEffect(() => setLoud(0), [at]);
  const once = useRef(true); useEffect(() => { const el = bird.current, b = document.querySelector('.jot-desk .jot-pic, .jot-desk .jot-list'); if (once.current) { once.current = false; if (el) glide(el, (k) => ({ translate: `0 ${(62 * (1 - k)).toFixed(1)}%` }), { hz: 1.9, z: 0.5, delay: 420 }); const T = setTimeout(() => { lookAt(el, b ? middle(b) : null, 2200); perform(el, 'wave'); }, 900); return () => clearTimeout(T); } lookAt(el, b ? middle(b) : null, 2600); const T = setTimeout(() => perform(el, at % 3 ? 'nod' : 'clap'), 260); return () => clearTimeout(T); }, [at]);

  const pic = (i: number) => { const s = sheets[i]; if ('name' in s) return <div class="jot-pic blank" aria-hidden="true"><i class="jot-grid" /><Pencil /></div>; if (!s.l) return <div class="jot-pic egg" aria-hidden="true"><NestEgg i={s.r} size={wide ? 220 : 64} /></div>; const g = s.l.page!; return <div class="jot-pic"><Board fen={g.fen} flip={g.flip} arrows={g.arrows} marks={g.marks} quiet coords={s.l.id === 'board'} label={`Picture: ${s.l.name}`} /></div>; };
  const page = (i: number) => {
    const s = sheets[i]; if ('name' in s) return <div class="jot"><h2>{s.name}</h2>{!wide && pic(i)}<p>{s.text}</p><Btn kind="gold" href={`#${s.to}`}>{s.label}</Btn></div>;
    if (s.l) return <div class="jot" style={{ '--c': RANKS[s.r].color }}><h2><i><Icon n={s.l.icon} size={22} /></i>{s.l.name}</h2>{!wide && pic(i)}<p>{s.l.page!.text}</p><div class="jot-foot"><Stars n={p.lessons[s.l.id]} size={24} land={false} /><Btn kind="soft" icon="again" href={`#/lesson/${s.l.id}`}>Fly it again</Btn></div></div>;
    const all = RANKS[s.r].lessons.filter((l) => l.page), have = all.filter((l) => p.lessons[l.id]).length;
    return <div class="jot" style={{ '--c': RANKS[s.r].color }}><h2>{!wide && pic(i)}{RANKS[s.r].name}</h2><p class="muted">{have === all.length ? `All ${have} pages are full!` : `${have} of ${all.length} pages`}</p><div class="jot-list">{all.map((l) => { const to = sheets.findIndex((x) => 'l' in x && x.l === l); return to < 0 ? <span key={l.id} aria-hidden="true"><i /></span> : <button type="button" key={l.id} onClick={() => { sfx('tap'); turn.current?.(to); }}><i><Icon n={l.icon} size={22} /></i>{l.name}</button>; })}</div></div>;
  };
  return <main class="page scene-page book-page jot-desk"><Say text={read(aim)} /><Top title="My notebook" back="#/learn">{canSpeak && <Btn kind="plain" icon="sound" label="Read this page to me" onClick={() => { setLoud(loud + 1); say(read(at)); }} />}</Top>
    <span class="jot-bird" ref={bird} aria-hidden="true"><Bird outfit={p.outfit} round={false} size="100%" mood="happy" talk={talk ? read(at) : false} /></span>
    <Book n={n} at={at} go={go} wide={wide} left={pic} right={page} name={name} aim={setAim} remote={turn} />
    {ranks.length > 1 && <nav class="marks jot-marks" aria-label="Ranks">{ranks.map(({ i }) => <button type="button" key={i} class={rankOf(aim) === i ? 'on' : ''} aria-current={rankOf(aim) === i ? 'page' : undefined} aria-label={RANKS[i].name} style={{ '--c': RANKS[i].color }} onClick={() => { sfx('tap'); turn.current?.(sheets.findIndex((s) => 'r' in s && s.r === i)); }}><NestEgg i={i} size={34} /></button>)}</nav>}</main>;
}
