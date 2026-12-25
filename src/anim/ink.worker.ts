// Paints the characters, so that the page does not have to (see anim/ink.ts).
import { Painters, type Ink } from './brush';
const all = new Painters(), turn = new MessageChannel(); let due = false; const first: number[] = [];
// When this one is behind, several pictures lie in the box already: then only the last one is painted.
turn.port1.onmessage = () => { due = false; all.paint(); if (first.length) postMessage(first.splice(0)); };
/** The beat for the page, when nothing but the characters moves. */
const next = (n: number) => { const f = (t: number) => postMessage({ n, t: t + performance.timeOrigin }); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(f); else setTimeout(() => f(performance.now()), 16); };
onmessage = (e: MessageEvent<Ink[] | number>) => { if (typeof e.data === 'number') { next(e.data); return; } for (const o of e.data) { all.take(o); if (o.list || o.like) first.push(o.id); } if (!due) { due = true; turn.port2.postMessage(0); } };
