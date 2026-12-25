import { useState } from 'preact/hooks';
import { WORDS, TOPICS, type Topic, type Word } from '../content/training';
import { RANKS, lessonById } from '../content/lessons';
import { Board } from '../ui/Board';
import { Btn, Top, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Thing } from '../ui/gear';
import { useWave } from '../ui/wave';
import { rankOpen } from '../core/pace';
import { sfx, say, autoSay } from '../core/sound';
import { useMe, update } from '../state/store';
import '../styles/desk.css';

const colour = (t: Topic) => TOPICS.find((x) => x.id === t)!.c;
export function Words() {
  const p = useMe(), [q, setQ] = useState(''), [topic, setTopic] = useState<Topic | 'new' | null>(() => (WORDS.some((x) => !!x.lesson && p.lessons[x.lesson] !== undefined && !p.words.includes(x.w)) ? 'new' : null)), [at, setAt] = useState<string | null>(null);
  // Words from finished lessons that were never opened: the child has met them already.
  const met = (x: Word) => !!x.lesson && p.lessons[x.lesson] !== undefined, fresh = WORDS.filter((x) => met(x) && !p.words.includes(x.w)), find = q.trim().toLowerCase();
  const L = WORDS.filter((x) => (find ? (x.w + ' ' + x.t).toLowerCase().includes(find) : topic === 'new' ? fresh.includes(x) || x.w === at : !topic || x.topic === topic)).sort((a, b) => (find ? +b.w.toLowerCase().startsWith(find) - +a.w.toLowerCase().startsWith(find) : 0));
  const w = WORDS.find((x) => x.w === at), i = L.findIndex((x) => x.w === at), les = w?.lesson ? lessonById(w.lesson) : undefined;
  const open = (x: Word) => { setAt(x.w); sfx('tap'); autoSay(`${x.w}. ${x.t}`); if (!p.words.includes(x.w)) update((s) => { s.words.push(x.w); }); };
  const wave = useWave<HTMLDivElement>(find ? 'find' : topic);
  const chip = (id: Topic | 'new' | null, name: string, c?: string) => <button type="button" key={name} class={topic === id && !find ? 'on' : ''} aria-pressed={topic === id && !find} style={c ? { '--c': c } : undefined} onClick={() => { sfx('tap'); setQ(''); setTopic(id); }}>{name}</button>;
  return <main class="page paper desk"><Top title="Chess word book" back="#/train" /><div class="book-top"><Thing id="words" /><label class="searchbox"><Icon n="search" /><input type="search" placeholder="Look for a word" aria-label="Look for a word" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label></div>
    <div class="chips topics" role="group" aria-label="Topic">{chip(null, 'All')}{fresh.length > 0 && chip('new', `From my lessons: ${fresh.length}`, '#a06a00')}{TOPICS.map((t) => chip(t.id, t.name, t.c))}</div>
    <div class="words" ref={wave}>{L.map((x) => <button type="button" key={x.w} style={{ '--c': colour(x.topic) }} onClick={() => open(x)} class={`${p.words.includes(x.w) ? 'seen' : ''} ${fresh.includes(x) ? 'newword' : ''}`}>{x.w}{p.words.includes(x.w) && <Icon n="check" size={16} />}</button>)}{!L.length && <p>{find ? 'No words like that. Try fewer letters.' : 'You have read them all!'}</p>}</div>
    {w && <Sheet label={w.w} wide onClose={() => setAt(null)}><h2>{w.w}</h2><div class="word-body"><Board fen={w.fen} arrows={w.arrows} marks={w.marks} quiet /><div><p>{w.t}</p><div class="row center"><Btn kind="soft" icon="sound" onClick={() => say(`${w.w}. ${w.t}`)}>Listen</Btn>{les && rankOpen(p, les.rank) && <Btn href={`#/lesson/${w.lesson}`}>Lesson: {les.name}</Btn>}</div>{les && !rankOpen(p, les.rank) && <p class="muted">You will learn more about it in the {RANKS[les.rank].name} lessons.</p>}</div></div><div class="row center"><Btn kind="plain" icon="back" label="Word before" disabled={i < 1} onClick={() => open(L[i - 1])} /><Btn kind="plain" icon="next" label="Next word" disabled={i < 0 || i === L.length - 1} onClick={() => open(L[i + 1])} /></div></Sheet>}</main>;
}
