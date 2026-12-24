// When a character speaks, and about what. The lines are in content/voices.ts.
import type { Bot } from '../content/bots';
import type { Event } from '../content/voices';
import type { Profile } from '../state/store';
import type { Mood as Look } from '../ui/critters';
import type { Deed } from './spot';

let said: string[] = [];
/** A line for an event that was not heard lately. */
export function lineFor(bot: Bot, e: Event, fill: { n?: string; o?: string } = {}, rnd = Math.random): string {
  const L = bot.voice[e], fresh = L.filter((x) => !said.includes(bot.id + x)), t = fresh.length ? fresh[Math.floor(rnd() * fresh.length)] : [...L].sort((a, b) => said.lastIndexOf(bot.id + a) - said.lastIndexOf(bot.id + b))[0];
  said = [...said.filter((x) => x !== bot.id + t), bot.id + t].slice(-90); return t.replace('{n}', fill.n ?? '').replace('{o}', fill.o ?? '').replace(' ,', ',').replace(' !', '!');
}
/** Everything this one could say about it was heard a moment ago. */
export const stale = (bot: Bot, e: Event) => bot.voice[e].every((t) => said.slice(-5).includes(bot.id + t));
/** The hello depends on what happened the last time. */
export function hello(p: Profile, bot: Bot): Event {
  const g = p.games.filter((x) => x.bot === bot.id); if (!g.length && !p.bots[bot.id]?.some(Boolean)) return 'hi';
  return g[0]?.result === 'loss' && Date.now() - g[0].date < 6e8 ? 'after' : g[0]?.result === 'win' ? 'beat' : 'again';
}
/** The opening a child has played most, once it is a habit. */
export const favourite = (p: Profile) => { const [id, n] = Object.entries(p.opens).sort((a, b) => b[1] - a[1])[0] ?? []; return id && n! > 2 ? id : null; };
export interface Mood { /** Moves since the character last spoke. */ still: number; /** Things it said just to say something. */ idles: number; /** Things said once in a game. */ once: Set<Event>; /** Points the child is ahead now, and at the worst moment. */ ahead: number; worst: number; /** Knights, bishops, rooks and queens left, in points. */ left: number }
/** What a character says about a move, or null to keep quiet. Big things are always worth a word, small ones now and then. */
export function remark(d: Deed, own: boolean, m: Mood, rnd = Math.random): Event | null {
  const now = (e: Event, chance: number): Event | null => (rnd() < chance ? e : null), first = (e: Event) => !m.once.has(e);
  if (own) return d.promo === 5 ? 'queen' : d.took >= 4 && d.gain > 1 ? 'big' : d.fork.length && first('fork') ? 'fork' : d.castle ? 'castle' : d.check ? now('check', first('check') ? 1 : 0.55)
    : d.took > 1 ? (d.back || d.gain < 1 ? now('trade', 0.55) : now('take', 0.85)) : d.took ? now('take', 0.35) : m.left <= 13 && first('few') ? 'few' : m.still > 2 + m.idles && m.idles < 6 ? now('idle', 0.45) : null;
  if (!d.mate && m.worst <= -5 && m.ahead >= 0 && first('turn')) return 'turn';
  return d.promo === 5 ? 'queened' : d.took === 5 && d.gain > 1 ? 'gone' : d.fork.length && d.piece !== 6 ? now('forked', first('forked') ? 0.9 : 0.3) : d.castle ? 'castled' : d.took > 1 ? (d.back || d.gain < 1 ? now('trade', 0.5) : now('ouch', 0.9)) : d.check ? now('checked', first('checked') ? 1 : 0.4) : d.took ? now('ouch', 0.3) : null;
}
/** How the face moves with an event. */
export const FACE: Partial<Record<Event, string>> = { take: 'hop', big: 'hop', fork: 'hop', queen: 'spin', check: 'nod', castle: 'nod', ouch: 'shake', gone: 'shake', checked: 'shake', forked: 'shake', turn: 'nod', castled: 'nod', queened: 'nod', poke: 'spin', lose: 'nod', win: 'hop', draw: 'nod' };
/** What a face shows with an event. Not everybody jumps for joy, and Tumble is sorry when he takes something. */
const LOOK: Partial<Record<Event, Look>> = { take: 'cheer', big: 'cheer', fork: 'cheer', queen: 'cheer', castle: 'cheer', ouch: 'oops', gone: 'sad', checked: 'oops', forked: 'oops', lose: 'cheer', win: 'cheer', draw: 'cheer' };
const COOL = ['marzipan', 'bramble', 'maple', 'sable', 'quill', 'ember'];
export const lookOf = (bot: Bot, e: Event): Look => { const m = LOOK[e] ?? 'happy'; return bot.id === 'tumble' && ['take', 'big', 'fork'].includes(e) ? 'oops' : m === 'cheer' && COOL.includes(bot.id) && !['win', 'lose', 'queen'].includes(e) ? 'happy' : m; };
/** What a move does to both faces, also when nobody speaks: first the one who moved, then the other. */
export const feeling = (d: Deed): [Event | null, Event | null] => d.promo === 5 ? ['queen', 'checked'] : d.took > 1 && d.gain > 0 ? [d.took > 3 ? 'big' : 'take', d.took === 5 ? 'gone' : 'ouch'] : d.fork.length && d.piece !== 6 ? ['fork', 'forked'] : d.castle ? ['castle', null] : d.check ? [null, 'checked'] : [null, null];
