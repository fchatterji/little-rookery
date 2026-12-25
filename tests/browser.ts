// The few browser things the store needs, so it can run in Node. Import this before the store.
const mem = new Map<string, string>(), G = globalThis as any;
G.localStorage ??= { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); }, clear: () => mem.clear() };
const on = { addEventListener: () => {}, removeEventListener: () => {} };
G.window ??= Object.assign(G, on); G.document ??= { ...on, hidden: false, querySelector: () => null, documentElement: { toggleAttribute: () => {} } };
