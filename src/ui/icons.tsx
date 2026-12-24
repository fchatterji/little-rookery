import type { ComponentChildren } from 'preact';
import { Piece } from './pieces';
const P: Record<string, ComponentChildren> = {
  home: <path d="M4 11.500L12 4l8 7.500V20h-5.500v-5.500h-5V20H4z" />,
  learn: <path d="M12 6.500C9.500 4.500 6 4.300 3 5v13.500c3-.7 6.500-.5 9 1.500 2.500-2 6-2.200 9-1.500V5c-3-.7-6.500-.5-9 1.500zM12 6.500V20" />,
  puzzle: <path d="M9 4.500a2.200 2.200 0 0 1 4.400 0V6H18v4.600h1.300a2.200 2.200 0 0 1 0 4.400H18V20h-4.500v-1.300a2.200 2.200 0 0 0-4.400 0V20H4v-5h1.200a2.200 2.200 0 0 0 0-4.400H4V6h5z" />,
  play: <path d="M12 3a3.500 3.500 0 0 1 2 6.300h1.500L14.500 12c0 3 1 4.500 3 6v2.500h-11V18c2-1.500 3-3 3-6l-1-2.700H10A3.500 3.500 0 0 1 12 3z" />,
  me: <><circle cx="12" cy="8" r="4.500" /><path d="M4 20.500c.6-4.500 3.600-7 8-7s7.400 2.500 8 7z" /></>,
  back: <path d="M14.500 5L7.500 12l7 7" fill="none" />, next: <path d="M9.500 5l7 7-7 7" fill="none" />,
  first: <path d="M17 5l-7 7 7 7M7 5v14" fill="none" />, last: <path d="M7 5l7 7-7 7M17 5v14" fill="none" />,
  close: <path d="M6 6l12 12M18 6L6 18" fill="none" />, check: <path d="M5 12.500l4.500 4.500L19 7" fill="none" />,
  sound: <><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path d="M15.500 9q2 3 0 6M18.200 6.500q4 5.500 0 11" fill="none" /></>,
  hint: <><path d="M12 3a6.500 6.500 0 0 1 3.500 12v2.500h-7V15A6.500 6.500 0 0 1 12 3z" /><path d="M9.500 21h5" fill="none" /></>,
  undo: <path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5 5 0 0 1 0 10H9" fill="none" />,
  flip: <path d="M7 4v14M3.500 14.500L7 18l3.500-3.500M17 20V6M13.500 9.500L17 6l3.500 3.500" fill="none" />,
  flag: <path d="M6 21V4c4-2 7 2 12 0v9c-5 2-8-2-12 0" />,
  star: <path d="M12 3l2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z" />,
  gem: <><path d="M7 4h10l4 5.500L12 21 3 9.500z" /><path d="M3 9.500h18M9 9.500L12 21l3-11.500L12 4z" fill="none" /></>,
  fire: <path d="M12 2.500c1 4 6 6 6 11.500a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5.500.5 1.500 1 2 2 2.500C10.500 8 10.500 5 12 2.500z" />,
  lock: <><rect x="5" y="10.500" width="14" height="10" rx="2.500" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" fill="none" /></>,
  gear: <><path d="M10.300 3h3.400l.5 2.500 2 .9 2.200-1.400 2.300 2.400-1.400 2.100.9 2.100 2.500.5v3.300l-2.500.5-.9 2 1.400 2.200-2.400 2.300-2.100-1.400-2 .9-.5 2.500h-3.400l-.5-2.500-2-.9-2.200 1.400-2.300-2.400 1.400-2.100-.9-2L1.300 15v-3.300l2.500-.5.9-2.100L3.300 7l2.300-2.400 2.200 1.400 2-.9z" transform="translate(1 -.7) scale(.93)" /><circle cx="12" cy="12" r="3" fill="#fff" /></>,
  bell: <path d="M12 3a6 6 0 0 1 6 6c0 5 2 6 2 7.500H4C4 15 6 14 6 9a6 6 0 0 1 6-6zM10 19.500a2 2 0 0 0 4 0z" />,
  shield: <path d="M12 3l8 2.500v6c0 5-3.500 8-8 9.500-4.500-1.500-8-4.500-8-9.500v-6z" />,
  crown: <path d="M3 8l4.500 4L12 4.500l4.500 7.500L21 8l-2 11H5z" />,
  cloud: <path d="M7 18.500a4.500 4.500 0 0 1-.5-9 6 6 0 0 1 11.300 1.300 4 4 0 0 1-.3 7.700z" />,
  eye: <><path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12z" /><circle cx="12" cy="12" r="3" fill="#fff" /></>,
  numbers: <path d="M5 8l3-2.500V18M12.500 8c0-3 6-3 6 .5 0 3-6 5-6 9.500h6.500" fill="none" />,
  ladder: <path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10" fill="none" />,
  wall: <path d="M3 5h18v14H3zM3 9.700h18M3 14.300h18M9 5v4.700M15 5v4.700M12 9.700v4.600M7 14.300V19M17 14.300V19" />,
  team: <><circle cx="8" cy="8.500" r="3.500" /><circle cx="16.500" cy="9.500" r="2.800" /><path d="M1.500 19.500c.5-4 3-6 6.500-6s6 2 6.500 6zM16 19.500h6c-.3-3.500-2.300-5.500-5.500-5.500-1 0-1.800.2-2.500.6" /></>,
  pencil: <path d="M4 20l1-5L16.500 3.500l4 4L9 19z" />, board: <><rect x="3.500" y="3.500" width="17" height="17" rx="2.500" /><path d="M12 3.500v17M3.500 12h17" /><path d="M12 3.500h6a2.500 2.500 0 0 1 2.500 2.500v6H12zM3.500 12H12v8.500H6A2.500 2.500 0 0 1 3.500 18z" fill="#22304a" opacity=".45" /></>,
  fork: <path d="M7 3v6a5 5 0 0 0 10 0V3M12 3v18" fill="none" />, pin: <path d="M9 3h6l-1 6 3.500 3.500h-11L10 9zM12 12.500V21" />,
  skewer: <><path d="M3 21L21 3" fill="none" /><circle cx="9" cy="15" r="3.500" /><circle cx="15" cy="9" r="3.500" /></>,
  curtain: <path d="M3 4h18v2H3zM5 6c0 6 0 10-1 14h5c2-5 2-9 2-14zM19 6c0 6 0 10 1 14h-5c-2-5-2-9-2-14z" />,
  gift: <path d="M4 10h16v10H4zM3 6.500h18V10H3zM12 6.500V20M12 6.500C9 6.500 7 5 8 3.500s4 0 4 3c0-3 3-4.500 4-3s-1 3-4 3z" />,
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" fill="none" /></>, target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" fill="#fff" /><circle cx="12" cy="12" r="1.500" /></>,
  bolt: <path d="M13.500 2L5 13.500h6L10 22l9-12h-6z" />, heart: <path d="M12 20.500C5 15.500 3 12 3 8.700A4.700 4.700 0 0 1 12 7a4.700 4.700 0 0 1 9 1.700c0 3.300-2 6.800-9 11.800z" />,
  gym: <path d="M2.500 9.500v5M5.500 7v10M18.500 7v10M21.500 9.500v5M5.500 12h13" fill="none" />, search: <><circle cx="10.500" cy="10.500" r="6.500" /><path d="M15.500 15.500L21 21" fill="none" /></>,
  egg: <path d="M12 3c4 0 7 6 7 10.500a7 7 0 0 1-14 0C5 9 8 3 12 3z" />, again: <path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600M19 3.500V7.500h-4" fill="none" />,
  chart: <path d="M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z" />, print: <path d="M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v6h-4v5H7v-5H3v-6a2 2 0 0 1 2-2z" />, plus: <path d="M12 5v14M5 12h14" fill="none" />, trash: <path d="M5 7h14l-1 14H6zM9 7V4h6v3M3.500 7h17" />, down: <path d="M12 4v11M7 10.500l5 5 5-5M4 20h16" fill="none" />,
};
export function Icon({ n, size = 24, class: cls }: { n: string; size?: number; class?: string }) {
  if (/^p[1-6]$/.test(n)) return <span style={{ width: size * 1.25 + 'px', height: size * 1.25 + 'px', display: 'inline-block', flex: 'none' }}><Piece p={+n[1]} set="storybook" class={cls} /></span>;
  return <svg viewBox="0 0 24 24" width={size} height={size} class={`icon ${cls ?? ''}`} fill="currentColor" stroke="currentColor" stroke-width={/^(M|p)/.test(n) ? 1.6 : 1.9} stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">{fillFix(P[n] ?? P.star)}</svg>;
}
// Icons are filled softly, with a crisp outline, so they read as one family.
function fillFix(c: ComponentChildren) { return <g fill-opacity=".28">{c}</g>; }
