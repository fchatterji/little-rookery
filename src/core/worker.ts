import { Engine, type SearchOpts } from './engine';
const e = new Engine();
onmessage = (ev: MessageEvent<{ id: number; fen: string; opts: SearchOpts }>) => {
  const { id, fen, opts } = ev.data;
  try { postMessage({ id, lines: e.think(fen, opts) }); } catch (err) { postMessage({ id, lines: [], error: String(err) }); }
};
