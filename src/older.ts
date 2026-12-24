// Only for browsers without container sizes (Safari 15): keeps 1 % of the width and height of each container in --cqw and --cqh.
// The rules that count with them are made by scripts/older-css.ts.
const BOXES = '.board, .tree, .deep-sky, .deep-land';
const size = new ResizeObserver((all) => { for (const { target, contentRect: r } of all) { const e = target as HTMLElement; if (!e.isConnected) size.unobserve(e); else { e.style.setProperty('--cqw', r.width / 100 + 'px'); e.style.setProperty('--cqh', r.height / 100 + 'px'); } } });
const watch = (n: Node) => { if (!(n instanceof HTMLElement)) return; if (n.matches(BOXES)) size.observe(n); n.querySelectorAll(BOXES).forEach((e) => size.observe(e)); };
watch(document.body); new MutationObserver((all) => { for (const m of all) m.addedNodes.forEach(watch); }).observe(document.body, { childList: true, subtree: true });
// Clouds, snow and fish have their place written in these sizes. An old tablet is better off without them anyway.
const css = document.createElement('style'); css.textContent = '.l-cloud, .l-flake, .l-swim { display: none; }'; document.head.append(css);
export {};
