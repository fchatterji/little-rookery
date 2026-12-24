export type Mark = 'good' | 'bad' | 'look';
/** Puzzles from the library: a trick and how hard. `quick` means one move only. */
export interface Drill { tag: string; lo: number; hi: number; quick?: boolean }
interface Base { text: string; hint?: string; praise?: string; flip?: boolean }
export type Step =
  | (Base & { t: 'say'; fen?: string; arrows?: string[]; marks?: Record<string, Mark>; demo?: string[] })
  | (Base & { t: 'collect'; fen: string; stars: string[]; par: number; rocks?: string[] })
  | (Base & { t: 'take'; fen: string; par: number })
  | (Base & { t: 'move'; fen: string; ok: string[]; free?: boolean; no?: string })
  | (Base & { t: 'line'; fen: string; moves: string[]; free?: boolean })
  | (Base & { t: 'tap'; fen: string; marks?: Record<string, Mark>; ask: { moves?: string; attackers?: string; hanging?: 'w' | 'b'; squares?: string[] } })
  | (Base & { t: 'quiz'; fen?: string; options: string[]; why?: string; arrows?: string[]; marks?: Record<string, Mark> }) // first option is right
  | (Base & { t: 'mate'; fen: string })
  | (Base & { t: 'drill'; n: number; /** More kinds in the same set, so a child must find out which trick it is. */ mix?: Drill[] } & Drill)
  | (Base & { t: 'play'; fen: string; goal: 'mate' | 'promote' | 'draw'; max: number });
export interface Lesson {
  id: string; name: string; icon: string; about: string; steps: Step[];
  /** Where each step of an older version went, for children who stopped half way. Only needed when steps were put in between. */
  was?: number[];
}
export interface Rank { id: string; name: string; about: string; color: string; lessons: Lesson[]; test: Drill[] }
