export type Mark = 'good' | 'bad' | 'look';
interface Base { text: string; hint?: string; praise?: string; flip?: boolean }
export type Step =
  | (Base & { t: 'say'; fen?: string; arrows?: string[]; marks?: Record<string, Mark>; demo?: string[] })
  | (Base & { t: 'collect'; fen: string; stars: string[]; par: number; rocks?: string[] })
  | (Base & { t: 'take'; fen: string; par: number })
  | (Base & { t: 'move'; fen: string; ok: string[]; free?: boolean; no?: string })
  | (Base & { t: 'line'; fen: string; moves: string[]; free?: boolean })
  | (Base & { t: 'tap'; fen: string; ask: { moves?: string; attackers?: string; hanging?: 'w' | 'b'; squares?: string[] } })
  | (Base & { t: 'quiz'; fen?: string; options: string[]; why?: string; arrows?: string[]; marks?: Record<string, Mark> }) // first option is right
  | (Base & { t: 'mate'; fen: string })
  | (Base & { t: 'drill'; tag: string; lo: number; hi: number; n: number })
  | (Base & { t: 'play'; fen: string; goal: 'mate' | 'promote' | 'draw'; max: number });
export interface Lesson { id: string; name: string; icon: string; about: string; steps: Step[] }
export interface Rank { id: string; name: string; about: string; color: string; lessons: Lesson[]; test: { tag: string; lo: number; hi: number }[] }
