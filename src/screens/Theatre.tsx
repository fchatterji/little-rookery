import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import '../styles/theatre.css';
import { compile, cueAt, beatFor, playFor, wordAt, type Beat, type Play, type Snap } from '../core/stageplay';
import { voiceOf, stageSound } from '../core/stagesound';
import { canSpeak, hush, sfx, tell } from '../core/sound';
import { AGES, SHOWS, showById, type Door, type Show as ShowText } from '../content/shows';
import { lessonById } from '../content/lessons';
import { botById } from '../content/bots';
import { rankOpen } from '../core/pace';
import { log, me, reward, update, useMe, type Profile } from '../state/store';
import { Btn, Top, go } from '../ui/common';
import { Icon } from '../ui/icons';
import { Bird, Critter, PIP } from '../ui/critters';
import { calm } from '../ui/motion';
import { Piece } from '../ui/pieces';
import { DayBack } from '../ui/glade';
import { headAt, Stage, Thing, type StageApi } from '../ui/theatre';
import { PROPS } from '../ui/props';

const PLAYS = new Map<string, Play>();
const playOf = (s: ShowText) => { let p = PLAYS.get(s.id); if (!p) PLAYS.set(s.id, p = compile(s.script)); return p; };
/** A door a child can walk through today: open, and if possible not done yet. */
export function doorFor(p: Profile, doors: Door[]): Door {
  const lesson = (d: Door) => (d.to.startsWith('/lesson/') ? lessonById(d.to.slice(8)) : undefined), open = (d: Door) => { const l = lesson(d); return !l || rankOpen(p, l.rank); };
  return doors.find((d) => open(d) && !(lesson(d) && p.lessons[lesson(d)!.id])) ?? doors.find(open) ?? doors[doors.length - 1];
}
const Sign = ({ d, size = 30 }: { d: string; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>;
const PLAY = 'M8 5l11 7-11 7z', PAUSE = 'M7 5h3v14H7zM14 5h3v14h-3z', AGAIN = 'M11 6L4 12l7 6zM20 6l-7 6 7 6z', ON = 'M13 6l7 6-7 6zM4 6l7 6-7 6z';

function Face({ who, s }: { who: string; s: Snap }) {
  const m = s.cast[who]; if (!who) return <div class="who-pic"><Thing id="ghost" size={54} /></div>; if (who === 'pip') return <Bird outfit={PIP} size={54} class="who-pic" mood={m?.mood} />;
  if (m && PROPS[m.kind]) return <div class="who-pic"><Thing id={m.kind} mood={m.mood} size={54} /></div>;
  return m?.kind === 'man' ? <div class="who-pic"><Piece p={m.p} set="friends" /></div> : <Critter kind={botById(m?.kind ?? who).animal} size={54} class="who-pic" mood={m?.mood} />;
}
/** The size of the room the stage can have. */
function useRoom() {
  const ref = useRef<HTMLDivElement>(null), [room, set] = useState<[number, number] | null>(null);
  useLayoutEffect(() => { const el = ref.current!, f = () => { const w = el.clientWidth, h = el.clientHeight - 6; const W = Math.round(Math.min(w - (w > 700 ? 40 : 14), h * 1.95, 1220)), H = Math.round(Math.min(h, W * 1.42)); set((o) => (o && o[0] === W && o[1] === H ? o : [W, H])); }; f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, room] as const;
}

export function Show({ id }: { id: string }) { const s = showById(id); useEffect(() => { if (!s) go('/shows'); }, []); return s ? <Player show={s} /> : null; }
function Player({ show }: { show: ShowText }) {
  const p = useMe(), play = useMemo(() => playOf(show), [show]), beats = play.beats, book = calm(), aloud = p.set.voice && canSpeak;
  const [at, setAt] = useState(() => ({ b: 0, c: 0 })), [on, setOn] = useState(true), [talk, setTalk] = useState(false), [over, setOver] = useState(false), [cut, setCut] = useState(false);
  const [room, size] = useRoom(), api = useRef<StageApi | null>(null), seen = useRef<Set<number>>(new Set());
  // The book turns pages: one for every line. What happens without words is on the next page.
  const pages = useMemo(() => beats.map((b, i) => (b.words ? i : -1)).filter((i) => i >= 0), [beats]);
  const t = useRef({ ms: 0, b: 0, c: 0, said: 0 as 0 | 1 | 2, asked: 0, on: true, over: false, talk: false, aloud, book }); t.current.aloud = aloud; t.current.book = book;
  const mouth = (v: boolean) => { if (t.current.talk !== v) { t.current.talk = v; setTalk(v); } };
  const read = (b: Beat) => {
    const x = t.current; x.said = 0; x.asked = 0; if (!x.aloud || !b.words) return; x.asked = performance.now(); const m = beats[x.b].cues[0].snap.cast[b.who ?? ''], [pitch, rate] = voiceOf(m?.kind ?? b.who ?? '', m?.p), starts = [...b.text.matchAll(/\S+/g)].map((q) => q.index!);
    tell(b.text, pitch, rate, { start: () => { x.said = 1; mouth(true); }, at: (n) => { let w = 0; while (w < starts.length && starts[w] <= n) w++; if (!x.book) x.ms = Math.max(x.ms, wordAt(w) - 60); }, done: () => { if (x.said === 1) x.said = 2; mouth(false); } });
  };
  const fire = (b: number, c: number) => { const q = beats[b].cues[c]; for (const f of q.fx) { if (f.do === 'move') sfx(f.what as 'move'); else if (f.do === 'sound' || f.do === 'tune' || f.do === 'crowd') stageSound(f.do, f.what); api.current?.fx(f, q.snap); } };
  const jump = (b: number, slow = false) => {
    const x = t.current; if (b >= beats.length) { finish(); return; } x.b = Math.max(0, b); x.ms = 0; x.c = x.book ? beats[x.b].cues.length - 1 : 0; x.over = false; setOver(false); setCut(!slow); setAt({ b: x.b, c: x.c }); hush(); mouth(false); read(beats[x.b]); if (!x.book) requestAnimationFrame(() => fire(x.b, 0)); else seen.current.add(x.b);
  };
  const finish = () => {
    const x = t.current; if (x.over) return; x.over = true; setOver(true); hush(); mouth(false); const need = x.book ? pages.length : beats.length;
    if (seen.current.size >= need * 0.7) { seen.current.clear(); update((q) => { const first = !q.shows[show.id]; q.shows[show.id] = (q.shows[show.id] ?? 0) + 1; log(q, 'shows'); if (first) reward(q, 1, 0, 'A new show!'); }); if (!x.book) stageSound('crowd', 'clap'); }
  };
  useEffect(() => {
    jump(book ? pages[0] : 0, true); if (book) return; let id = 0, last = performance.now();
    const f = (now: number) => {
      id = requestAnimationFrame(f); const x = t.current, dt = Math.min(120, now - last); last = now; if (!x.on || x.over || document.hidden) return;
      x.ms += dt; const b = beats[x.b]; let c = x.c; while (c + 1 < b.cues.length && cueAt(b.cues[c + 1]) <= x.ms) { c++; fire(x.b, c); } if (c !== x.c) { x.c = c; setCut(false); setAt({ b: x.b, c }); }
      if (x.ms > 1200) seen.current.add(x.b);
      // Without a voice the mouth moves for about as long as it takes to say the words, and then there is time to read.
      const voice = x.asked > 0 && (x.said > 0 || now - x.asked < 1800); if (!voice) mouth(b.words > 0 && x.ms > 160 && x.ms < wordAt(b.words)); const end = voice ? (x.said === 2 ? Math.max(cueAt(b.cues[b.cues.length - 1]) + 900, 1200) : Infinity) : beatFor(b);
      if (x.ms >= end) { if (x.b + 1 >= beats.length) finish(); else jump(x.b + 1, true); }
    };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [book, show]);
  useEffect(() => () => hush(), []);
  const hold = (v: boolean) => { const x = t.current; if (x.book || x.over || x.on === v) return; x.on = v; setOn(v); api.current?.freeze(!v); if (!v) { hush(); mouth(false); } else { if (x.aloud) { if (x.said !== 2) x.ms = 0; } read(beats[x.b]); } };
  const step = (d: 1 | -1) => {
    const x = t.current; if (x.book) { const k = pages.indexOf(x.b) + d; if (k >= pages.length) finish(); else if (k >= 0) jump(pages[k]); return; }
    if (!x.on) { x.on = true; setOn(true); api.current?.freeze(false); }
    if (d > 0) jump(x.b + 1); else jump(x.over ? beats.length - 1 : x.ms > 2200 ? x.b : x.b - 1);
  };
  const voice = () => { const v = !p.set.voice; update((q) => { q.set.voice = v; }); t.current.aloud = v && canSpeak; if (v) { t.current.ms = 0; read(beats[t.current.b]); } else { hush(); t.current.asked = 0; } };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {}); keys.current = (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') go('/shows'); else if (e.key === ' ' && !(e.target as Element).closest('button, a')) { e.preventDefault(); if (over) return; if (book) step(1); else hold(!on); } };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  const b = beats[at.b], shot = b.cues[Math.min(at.c, b.cues.length - 1)].snap, snap = at.b || shot.open || book ? shot : { ...shot, card: show.title }, speaking = b.words && b.who ? b.who : null, said = b.words > 0, bow = useMemo(() => bows(beats), [beats]), now = over ? { ...snap, open: false } : book && snap.light === 'dark' ? { ...snap, light: 'night' } : snap;
  const [W, H] = size ?? [0, 0], tail = speaking && W ? headAt(speaking, snap, W, H) : null, k = pages.indexOf(at.b);
  return (
    <main class="show" aria-label={show.title}>
      <div class="show-top"><button class="show-key" aria-label="Leave the theatre" onClick={() => go('/shows')}><Icon n="close" size={26} /></button><h1>{show.title}</h1>{canSpeak ? <button class={`show-key ${p.set.voice ? '' : 'off'}`} aria-pressed={p.set.voice} aria-label="Read aloud" onClick={voice}><Icon n="sound" size={26} /></button> : <span class="show-key" style={{ visibility: 'hidden' }} />}</div>
      <div class="show-mid">
        <div class="show-room" ref={room} onClick={() => hold(!on)}>{size && <Stage snap={now} talk={talk && !over ? speaking : null} still={book || cut} w={W} h={H} lamps={book ? pages.length : beats.length} lit={over ? 99 : book ? k + 1 : at.b + 1} api={api} bow={over ? bow : undefined}>
          {!on && !over && <div class="show-hold"><i><Sign d={PLAY} size={54} /></i></div>}
        </Stage>}</div>
        <div class="show-side">{over ? <End show={show} p={p} again={() => { seen.current.clear(); t.current.on = true; setOn(true); jump(book ? pages[0] : 0); }} /> : <>
          <div class="show-under"><div class={`words-box ${b.words ? '' : 'none'}`} aria-live={aloud ? 'off' : 'polite'}>
            {tail !== null && !!b.words && <svg class="tail" viewBox="0 0 24 15" style={{ left: `max(30px, min(100% - 30px, calc((100% - ${W}px) / 2 + ${(tail / 100) * W}px)))` }}><path d="M0 15L14 0q0 9 10 15z" fill="#fffdf6" /></svg>}
            {said && <><Face who={speaking ?? ''} s={snap} /><p class="line" key={at.b}><b>{b.name}</b>{b.text}</p></>}
          </div></div>
          {book ? <div class="show-page"><Btn kind="soft" icon="back" disabled={k <= 0} onClick={() => step(-1)}>Back</Btn><span>{k + 1} of {pages.length}</span><Btn kind="gold" onClick={() => step(1)}>{k + 1 < pages.length ? 'Next page' : 'The end'}</Btn></div>
            : <div class="show-keys"><button class="show-key" aria-label="Back a bit" onClick={() => step(-1)}><Sign d={AGAIN} /></button><button class="show-play" aria-label={on ? 'Pause' : 'Go on'} onClick={() => hold(!on)}><Sign d={on ? PAUSE : PLAY} size={38} /></button><button class="show-key" aria-label="Next bit" onClick={() => step(1)}><Sign d={ON} /></button></div>}
        </>}</div>
      </div>
    </main>
  );
}
/** At the end everybody who spoke stands in front of the curtain. */
function bows(beats: Beat[]) {
  const cast = beats[beats.length - 1].cues.slice(-1)[0].snap.cast, lines = new Map<string, [number, string]>(); for (const b of beats) if (b.words && b.who) lines.set(b.name, [(lines.get(b.name)?.[0] ?? 0) + 1, b.who]);
  const best = [...lines].filter((x) => cast[x[1][1]]).sort((x, y) => y[1][0] - x[1][0]).slice(0, 5).map((x) => x[0]); return [...lines].filter((x) => best.includes(x[0])).map((x) => cast[x[1][1]]);
}
function End({ show, p, again }: { show: ShowText; p: Profile; again: () => void }) {
  const d = doorFor(p, show.doors), ref = useRef<HTMLDivElement>(null); useEffect(() => { ref.current?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true }); if (p.set.voice && canSpeak) tell(`The end. ${show.fact}`, 1.25, 1, { start() {}, at() {}, done() {} }); }, []);
  return <div class="show-end" ref={ref}><p class="fact"><b>One true thing</b>{show.fact}</p><Btn kind="gold" big href={'#' + d.to}>{d.text}</Btn><div class="row"><Btn kind="soft" onClick={again}>Watch again</Btn><Btn kind="soft" href="#/shows">More shows</Btn></div></div>;
}

// ---- the lobby ----
function Poster({ s }: { s: ShowText }) {
  const n = s.poster.cast.length, t = s.poster.thing ? PROPS[s.poster.thing] : null;
  return <div class="poster-art" style={{ background: `radial-gradient(circle at 50% 30%, ${s.poster.bg[0]}, ${s.poster.bg[1]})` }}>{s.poster.cast.map((c, i) => <div class="poster-who" style={{ left: `${n === 1 ? 50 : 26 + (i * 48) / (n - 1)}%`, width: PROPS[c] ? `${Math.min(66, (74 * PROPS[c].w) / PROPS[c].h)}%` : undefined }}>{c.startsWith('man') ? <Piece p={+c.slice(3)} set="friends" /> : c === 'pip' ? <Bird outfit={PIP} size="100%" round={false} /> : PROPS[c] ? <Thing id={c} size="100%" /> : <Critter kind={botById(c).animal} size="100%" round={false} bare />}</div>)}{t && <svg class="poster-thing" viewBox={`0 0 ${t.w} ${t.h}`} preserveAspectRatio="xMidYMax meet">{t.art()}</svg>}</div>;
}
/** The upper edge of the big curtain hangs over the page. */
const Valance = () => <svg class="valance" viewBox="0 0 1200 74" preserveAspectRatio="xMidYMin slice" aria-hidden="true">{Array.from({ length: 13 }, (_, k) => <g key={k}><path d={`M${k * 100 - 50} 0h100v44q-14 26-50 26t-50-26z`} fill={k % 2 ? '#d23f45' : '#c0353f'} stroke="#22304a" stroke-width="3" /><path d={`M${k * 100 - 24} 0q-6 34 4 62M${k * 100 + 22} 0q8 34-2 60`} fill="none" stroke="#8f2438" stroke-width="3" opacity=".6" /><path d={`M${k * 100 - 50} 44q14 26 50 26t50-26`} fill="none" stroke="#ffcf4a" stroke-width="6" /></g>)}</svg>;
export function Shows() {
  const p = useMe(), next = SHOWS.find((s) => !p.shows[s.id]), some = Object.keys(p.shows).length > 0;
  return <main class="page shows day-place"><DayBack /><Valance /><Top title="The treetop theatre" back="#/" read />
    {next && <a class="bill" href={'#/show/' + next.id}><div class="bill-stage"><Poster s={next} /><i /><i /></div><div class="bill-text"><small>{some ? 'Your next show' : 'Your first show'}</small><b>{next.title}</b><span class="btn gold"><span>Curtain up!</span></span></div></a>}
    {AGES.map((a, i) => { const list = SHOWS.filter((s) => s.age === i); return list.length > 0 && <section key={a}><h2>{a}</h2><div class="posters">{list.map((s) => <a class="poster" key={s.id} href={'#/show/' + s.id}><Poster s={s} />{!!p.shows[s.id] && <span class="stamp">Seen</span>}<b>{s.title}</b><small>{Math.max(1, Math.round(playFor(playOf(s)) / 60000))} min</small></a>)}</div></section>; })}
  </main>;
}
