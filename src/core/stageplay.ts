// The shows in the theatre are written as little screenplays (content/shows*.ts). This turns one into pictures in time.
//   pip happy: Hello! [dot in left 20; crowd cheer] Look who is here.
// Who speaks, how they feel, and the words. Directions stand in brackets, right where they happen. A line with only brackets has no words.
// Every step of the story is a whole picture (a Snap), so the player can go back and forth without playing anything again.
import { Chess, START, mFlags, mFrom, mPromo, mTo, sqName, sqOf, F_CASTLE, F_EP } from './chess';
import type { Mood } from '../ui/critters';

export type Way = 'left' | 'right' | 'top' | 'trap' | 'puff' | 'taken' | 'lift';
/** Somebody or something on the stage: a friend, a thing, or a piece from the board. */
export interface Member {
  id: string; /** What to draw. For a piece it is "man". */ kind: string; /** Piece code, for a man. */ p: number; /** Has a name in this show, so it gets a real face. */ star: boolean;
  on: boolean; way: Way; /** 0 to 100, from left to right. */ x: number; /** Lifted, in hundredths of its own size. */ up: number; sq: string | null; mood: Mood; wear: string; big: number; turn: 1 | -1; flat: boolean; /** Stands behind the board. */ back: boolean;
}
export interface Snap {
  scene: string; open: boolean; light: string; spot: string | null; /** How wide the light is, 1 for one person. */ wide: number; cam: { at: string; z: number }; sky: string;
  board: boolean; flip: boolean; fen: string; last: string | null; marks: Record<string, string>; arrows: string[]; things: Record<string, string>; card: string | null; cast: Record<string, Member>;
}
export interface Fx { do: 'sound' | 'tune' | 'crowd' | 'act' | 'fx' | 'move' | 'shake'; what: string; who?: string }
export interface Cue { /** After this many words ... */ word: number; /** ... and this many ms. */ plus: number; snap: Snap; fx: Fx[] }
export interface Beat { who: string | null; name: string; text: string; words: number; cues: Cue[]; /** A silent beat goes on this long after its last cue. */ tail: number; line: number }
export interface Play { beats: Beat[]; trouble: string[]; /** All positions that come from a legal move, for the tests. */ moves: number }

// ---- time ----
/** When a word is said if nobody reads aloud: about as fast as people talk. */
export const wordAt = (i: number) => 280 + i * 330;
/** Time to read a line, for a child who has just learned to. */
export const readFor = (words: number) => 1200 + words * 520;
export const cueAt = (c: Cue) => (c.word ? wordAt(c.word) : 0) + c.plus;
export const beatFor = (b: Beat) => { const last = Math.max(0, ...b.cues.map(cueAt)); return b.words ? Math.max(readFor(b.words), last + 1100) : last + b.tail; };
export const playFor = (p: Play) => p.beats.reduce((s, b) => s + beatFor(b), 0);

const MOODS = new Set(['happy', 'think', 'cheer', 'oops', 'sad', 'sleep']), WAYS = new Set(['left', 'right', 'top', 'trap', 'puff', 'lift']);
export const FRIENDS: Record<string, string> = { pip: 'Pip', dot: 'Dot', tumble: 'Tumble', waffles: 'Waffles', pebble: 'Pebble', ziggy: 'Ziggy', marzipan: 'Marzipan', bramble: 'Bramble', fizz: 'Captain Fizz', juniper: 'Juniper', otis: 'Otis', maple: 'Maple', sable: 'Sable', quill: 'Professor Quill', ember: 'Old Ember' };
const SQ = /^[a-h][1-8]$/, UCI = /^[a-h][1-8][a-h][1-8][nbrq]?$/, num = (s?: string) => (s !== undefined && /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null);
const FIRST: Snap = { scene: 'stage', open: false, light: 'day', spot: null, wide: 1, cam: { at: 'all', z: 1 }, sky: '', board: false, flip: false, fen: '8/8/8/8/8/8/8/8 w - - 0 1', last: null, marks: {}, arrows: [], things: {}, card: null, cast: {} };

/** `props` are the things that can be drawn, `scenes` the places. The names are checked, so that a slip of the pen shows up in the tests. */
export function compile(script: string, known?: { props: string[]; scenes: string[] }): Play {
  const beats: Beat[] = [], trouble: string[] = [], names: Record<string, string> = {}, labels: Record<string, string> = {}; let s: Snap = FIRST, g = new Chess(FIRST.fen), free = false, serial = 0, moves = 0, no = 0;
  const bad = (t: string) => trouble.push(`line ${no}: ${t}`);
  const member = (id: string, up: Partial<Member>) => { const m = s.cast[id]; if (!m) return; s = { ...s, cast: { ...s.cast, [id]: { ...m, ...up } } }; };
  const manOn = (sq: string) => Object.values(s.cast).find((m) => m.kind === 'man' && m.on && m.sq === sq)?.id;
  const fresh = (id: string, kind: string, up: Partial<Member>): Member => ({ id, kind, p: 0, star: false, on: false, way: 'left', x: 50, up: 0, sq: null, mood: 'happy', wear: '', big: 1, turn: 1, flat: false, back: false, ...up });
  /** Who is meant: a piece with a name, the piece on a square, a friend or a thing. */
  const find = (n: string): string | undefined => names[n] ?? (SQ.test(n) ? manOn(n) : undefined) ?? (s.cast[n] ? n : undefined);
  const group = (n: string): string[] | null => {
    const men = Object.values(s.cast).filter((m) => m.kind === 'man' && m.on);
    if (n === 'whites') return men.filter((m) => m.p < 8).map((m) => m.id); if (n === 'blacks') return men.filter((m) => m.p > 8).map((m) => m.id); if (n === 'men') return men.map((m) => m.id);
    if (n === 'pawns') return men.filter((m) => (m.p & 7) === 1).map((m) => m.id); if (n === 'others') return men.filter((m) => !m.star).map((m) => m.id);
    if (n === 'friends') return Object.values(s.cast).filter((m) => m.on && m.kind in FRIENDS).map((m) => m.id); if (n === 'all') return Object.values(s.cast).filter((m) => m.on).map((m) => m.id);
    return null;
  };
  const sync = () => { s = { ...s, fen: g.fen() }; };
  const setBoard = (a: string[]) => {
    const [what = 'empty', turn = 'w', castle = '-'] = a; const keep: Record<string, Member> = {}; for (const m of Object.values(s.cast)) if (m.kind !== 'man') keep[m.id] = m; else if (m.star && !m.sq) keep[m.id] = m;
    if (what === 'off') { for (const m of Object.values(s.cast)) if (m.kind === 'man' && m.sq) keep[m.id] = { ...m, on: false, way: 'lift' }; g = new Chess(FIRST.fen); s = { ...s, cast: keep, board: false, last: null, marks: {}, arrows: [], things: {}, fen: g.fen() }; return; }
    try { g = new Chess(what === 'start' ? START : `${what === 'empty' ? '8/8/8/8/8/8/8/8' : what} ${turn} ${castle} - 0 1`); } catch { bad(`cannot set up ${what}`); return; }
    const old = Object.values(s.cast).filter((m) => m.kind === 'man' && m.sq), cast = keep;
    for (let q = 0; q < 64; q++) if (g.b[q]) { const sq = sqName(q), same = old.find((m) => m.on && m.sq === sq && m.p === g.b[q]); const m = same ?? fresh(`m${++serial}`, 'man', { p: g.b[q], sq, on: true, way: 'top' }); cast[m.id] = m; }
    for (const m of old) if (!cast[m.id]) cast[m.id] = { ...m, on: false, way: 'lift' };
    s = { ...s, cast, board: true, last: null, marks: {}, arrows: [], things: {}, fen: g.fen() };
  };
  const play = (uci: string) => {
    const f = sqOf(uci); if (free && g.b[f]) g.turn = (g.b[f] >> 3) as 0 | 1;
    const m = g.find(uci); if (m === undefined) { bad(`${uci} is not a legal move in ${g.fen()}`); return; }
    const from = sqName(mFrom(m)), to = sqName(mTo(m)), man = manOn(from), fl = mFlags(m), gone = manOn(fl & F_EP ? to[0] + from[1] : to); g.make(m); moves++;
    if (gone) member(gone, { on: false, way: 'taken' }); if (man) member(man, { sq: to, p: mPromo(m) ? g.b[mTo(m)] : s.cast[man].p });
    if (fl & F_CASTLE) { const k = to[0] === 'g', r = manOn((k ? 'h' : 'a') + from[1]); if (r) member(r, { sq: (k ? 'f' : 'd') + from[1] }); }
    s = { ...s, last: from + to }; sync(); return { taken: !!gone, check: g.king[g.turn] >= 0 && g.inCheck(), who: man };
  };

  for (const raw of script.split('\n')) {
    no++; const line = raw.trim(); if (!line || line.startsWith('#')) continue;
    const head = line.startsWith('[') ? null : /^([a-z][a-z_0-9]*)(?: ([a-z]+))?: (.+)$/.exec(line); if (!head && !line.startsWith('[')) { bad(`who says this? ${line.slice(0, 40)}`); continue; }
    const cues: Cue[] = []; let word = 0, plus = 0, tail = 900, text = '';
    const cue = () => { const c = cues[cues.length - 1]; if (c && c.word === word && c.plus === plus) return c; const n: Cue = { word, plus, snap: s, fx: [] }; cues.push(n); return n; };
    const speaker = head?.[1] ?? null, id = speaker && speaker !== 'voice' ? names[speaker] ?? speaker : null;
    if (speaker && speaker !== 'voice' && !names[speaker] && !(speaker in FRIENDS) && !s.cast[speaker]) bad(`nobody is called ${speaker}`);
    if (head?.[2]) { if (!MOODS.has(head[2])) bad(`no mood ${head[2]}`); else if (id && s.cast[id]) member(id, { mood: head[2] as Mood }); }
    cue().snap = s;

    const step = (d: string) => {
      const a = d.trim().split(/\s+/), [v, ...r] = a; if (!v) return; const fx: Fx[] = [];
      const end = () => { const c = cue(); c.snap = s; c.fx.push(...fx); };
      if (v === 'wait') { const n = num(r[0]); if (n === null) bad(d); plus += n ?? 0; tail = 200; return; }
      tail = 900;
      if (UCI.test(v)) { for (const u of a) { const m = play(u); cue().snap = s; if (m) cue().fx.push({ do: 'move', what: m.check ? 'check' : m.taken ? 'capture' : 'move', who: m.who }); plus += 700; } plus -= 700; tail = 1000; return; }
      switch (v) {
        case 'scene': if (known && !known.scenes.includes(r[0])) bad(`no scene ${r[0]}`); s = { ...s, scene: r[0] }; break;
        case 'open': s = { ...s, open: true }; fx.push({ do: 'sound', what: 'curtain' }); break; case 'close': s = { ...s, open: false }; fx.push({ do: 'sound', what: 'curtain' }); break;
        case 'light': s = { ...s, light: r[0] }; break; case 'sky': s = { ...s, sky: r[0] === 'off' ? '' : r[0] }; break;
        case 'spot': { const w = r[0] === 'off' ? null : names[r[0]] ?? r[0]; if (w && !SQ.test(w) && !s.cast[w]) bad(`no spot on ${r[0]}`); s = { ...s, spot: w, wide: num(r[1]) ?? 1 }; break; }
        case 'cam': { const at = r[0] === 'all' || r[0] === 'board' ? r[0] : SQ.test(r[0]) ? r[0] : find(r[0]); if (!at) bad(`cam ${r[0]}`); s = { ...s, cam: { at: at ?? 'all', z: num(r[1]) ?? (r[0] === 'all' ? 1 : r[0] === 'board' ? 1.12 : 1.7) } }; break; }
        case 'board': setBoard(r); if (r[0] !== 'off' && r[0] !== 'empty') fx.push({ do: 'sound', what: 'setup' }); break;
        // A move against the rules, for a story in which somebody cheats. Everything else on the board is checked.
        case 'cheat': { const id = manOn(r[0].slice(0, 2)), q = r[0].slice(2, 4); if (!id || !SQ.test(q) || manOn(q) || g.find(r[0]) !== undefined) { bad(d); break; } g.b[sqOf(q)] = g.b[sqOf(r[0])]; g.b[sqOf(r[0])] = 0; member(id, { sq: q }); s = { ...s, last: r[0] }; sync(); fx.push({ do: 'sound', what: 'boing' }); break; }
        case 'flip': s = { ...s, flip: !s.flip }; break; case 'free': free = r[0] !== 'off'; break;
        case 'mark': { const k = SQ.test(r[r.length - 1]) ? 'look' : r.pop()!; if (r.some((x) => !SQ.test(x))) bad(d); s = { ...s, marks: { ...s.marks, ...Object.fromEntries(r.map((x) => [x, k])) } }; break; }
        case 'unmark': { const m = { ...s.marks }; if (r.length) r.forEach((x) => delete m[x]); s = { ...s, marks: r.length ? m : {} }; break; }
        case 'arrow': s = { ...s, arrows: r[0] === 'off' ? [] : [...s.arrows, ...r] }; if (r[0] !== 'off' && r.some((x) => !/^[a-h][1-8][a-h][1-8](:\w+)?$/.test(x))) bad(d); break;
        case 'put': if (known && !known.props.includes(r[0].replace(/\d+$/, ''))) bad(`no thing ${r[0]}`); s = { ...s, things: { ...s.things, ...Object.fromEntries(r.slice(1).map((x) => [x, r[0]])) } }; break;
        case 'take': { const t = { ...s.things }; for (const x of r) { if (!t[x]) bad(`nothing lies on ${x}`); delete t[x]; } s = { ...s, things: t }; break; }
        case 'name': { const m = manOn(r[1]) ?? (s.cast[r[1]] ? r[1] : undefined); if (!m) bad(`no piece on ${r[1]}`); else { names[r[0]] = m; member(m, { star: true }); if (r[2]) labels[r[0]] = r.slice(2).join(' '); } break; }
        case 'call': labels[r[0]] = r.slice(1).join(' '); break;
        case 'sound': case 'tune': case 'crowd': fx.push({ do: v, what: r[0] }); break; case 'shake': fx.push({ do: 'shake', what: r[0] ?? '1' }); break;
        case 'fx': { const w = r[1] ? (SQ.test(r[1]) ? r[1] : find(r[1])) : undefined; if (r[1] && !w) bad(d); fx.push({ do: 'fx', what: r[0], who: w }); break; }
        case 'card': s = { ...s, card: r[0] === 'off' ? null : r.join(' ') }; break;
        default: whose(v, r, fx, d);
      }
      end();
    };
    const whose = (n: string, r: string[], fx: Fx[], d: string) => {
      const kind = n.replace(/\d+$/, ''), [verb, ...rest] = r; let ids = group(n) ?? (find(n) ? [find(n)!] : null);
      if (verb === 'in') {
        if (!ids) { if (known && !(kind in FRIENDS) && !known.props.includes(kind)) { bad(`nobody and nothing is called ${n}`); return; } s = { ...s, cast: { ...s.cast, [n]: fresh(n, kind, {}) } }; ids = [n]; }
        const way = rest.find((x) => WAYS.has(x)) as Way | undefined, x = rest.map(num).find((y) => y !== null) ?? 50, sq = rest.find((y) => SQ.test(y)) ?? null;
        for (const i of ids) member(i, { on: true, way: way ?? (x < 50 ? 'left' : 'right'), x, sq, back: rest.includes('back'), flat: false, up: 0, ...(rest.includes('back') ? {} : { turn: x <= 50 ? 1 : -1 }) }); return;
      }
      if (!ids) { bad(`${n} is not on the stage: ${d}`); return; }
      if (verb === 'out') { for (const i of ids) { const m = s.cast[i], w = rest.find((x) => WAYS.has(x)) as Way | undefined; if (m.kind === 'man' && m.sq) { g.b[sqOf(m.sq)] = 0; } member(i, { on: false, way: w ?? (m.x < 50 ? 'left' : 'right') }); } sync(); }
      else if (verb === 'to') {
        const x = num(rest[0]);
        for (const i of ids) {
          const m = s.cast[i];
          if (x !== null) { if (m.kind === 'man' && m.sq) { g.b[sqOf(m.sq)] = 0; if ((m.p & 7) === 6) g.king[m.p >> 3] = -1; sync(); } member(i, { x, sq: null, turn: m.sq ? (x <= 50 ? 1 : -1) : x > m.x ? 1 : x < m.x ? -1 : m.turn }); }
          else if (SQ.test(rest[0] ?? '')) { const q = sqOf(rest[0]); if (m.kind === 'man') { if (g.b[q]) bad(`${rest[0]} is not free`); if (m.sq) bad(`a piece on the board has to make a move: ${d}`); g.b[q] = m.p; if ((m.p & 7) === 6) g.king[m.p >> 3] = q; } member(i, { sq: rest[0] }); sync(); }
          else bad(d);
        }
      } else if (verb === 'do') { if (!rest[0]) bad(d); for (const i of ids) fx.push({ do: 'act', what: rest[0], who: i }); }
      else if (verb === 'up') ids.forEach((i) => member(i, { up: num(rest[0]) ?? 0 })); else if (verb === 'big') ids.forEach((i) => member(i, { big: num(rest[0]) ?? 1 }));
      else if (verb === 'wears') ids.forEach((i) => member(i, { wear: rest[0] === 'nothing' ? '' : rest[0], star: true })); else if (verb === 'turn') ids.forEach((i) => member(i, { turn: rest[0] === 'left' ? -1 : rest[0] === 'right' ? 1 : (-s.cast[i].turn as 1 | -1) }));
      else if (verb === 'flat') ids.forEach((i) => member(i, { flat: true })); else if (verb === 'rise') ids.forEach((i) => member(i, { flat: false }));
      else if (MOODS.has(verb)) ids.forEach((i) => member(i, { mood: verb as Mood })); else bad(`cannot ${verb}: ${d}`);
    };
    for (const part of (head ? head[3] : line).split(/(\[[^\]]*\])/)) {
      if (part.startsWith('[')) { part.slice(1, -1).split(';').forEach(step); }
      else { text += part; word = text.trim() ? text.trim().split(/\s+/).length : 0; if (part.trim()) { const c = cues[cues.length - 1]; plus = Math.max(0, cueAt(c) - wordAt(word)); } }
    }
    text = text.replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim(); const n = speaker ?? '';
    beats.push({ who: id, name: labels[n] ?? FRIENDS[n] ?? (n === 'voice' ? 'A voice' : undefined) ?? (n ? n[0].toUpperCase() + n.slice(1).replace(/_/g, ' ').replace(/\d+$/, '') : ''), text, words: text ? text.split(/\s+/).length : 0, cues, tail, line: no });
  }
  return { beats, trouble, moves };
}
