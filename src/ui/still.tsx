// A drawing that never changes, as one finished picture. A page with thousands of little shapes in it makes every other movement on it slow.
import { render, type VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';

const pictures = new Map<string, Promise<string>>();
function picture(id: string, drawing: VNode) {
  const old = pictures.get(id); if (old) return old;
  const box = document.createElement('div'); render(drawing, box); const svg = box.firstElementChild!, v = svg.getAttribute('viewBox')!.split(' '); svg.setAttribute('width', v[2]); svg.setAttribute('height', v[3]); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.insertAdjacentHTML('afterbegin', '<style>.unlit .glow{fill:#8a93a6}</style>'); const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })); render(null, box);
  const im = new Image(), p = new Promise<string>((ok, no) => { im.onload = () => ok(url); im.onerror = no; }); im.src = url; pictures.set(id, p); return p;
}
/** Shows the drawing itself until its picture is ready. `id` names what it looks like; with `later` nothing is drawn before that. */
export function Still({ id, wait = 700, later, children }: { id: string; wait?: number; later?: boolean; children: VNode }) {
  const [src, setSrc] = useState(''); useEffect(() => { let on = true; const t = setTimeout(() => picture(id, children).then((u) => on && setSrc(u), () => {}), wait); return () => { on = false; clearTimeout(t); }; }, [id]);
  return src ? <img class={(children.props as { class?: string }).class ?? 'a-still'} src={src} alt="" decoding="sync" draggable={false} /> : later ? null : children;
}
