export type Mark = 'good' | 'bad' | 'look';
/** Puzzles from the library: a trick and how hard. `quick` means one move only. */
export interface Drill { tag: string; lo: number; hi: number; quick?: boolean }
/** What goes wrong after a tempting move: a sentence, and the answer that shows it on the board. */
export type Slip = string | { say: string; reply: string };
/** What a piece that the child puts on the board must do. `safe` means nobody can take it there. */
export type Aim = 'check' | 'mate' | 'stalemate' | 'fork' | 'safe';
interface Base { text: string; hint?: string; praise?: string; flip?: boolean; /** A friend who tells this instead of Pip, by character id (see bots.ts). */ who?: string }
export type Step =
  | (Base & { t: 'say'; fen?: string; arrows?: string[]; marks?: Record<string, Mark>; demo?: string[] })
  | (Base & { t: 'collect'; fen: string; stars: string[]; par: number; rocks?: string[] })
  | (Base & { t: 'take'; fen: string; par: number })
  | (Base & { t: 'move'; fen: string; ok: string[]; free?: boolean; no?: string; /** Answers to tempting wrong moves, by move ("e2e4"). */ bad?: Record<string, Slip> })
  | (Base & { t: 'line'; fen: string; moves: string[]; free?: boolean; bad?: Record<string, Slip> })
  | (Base & { t: 'tap'; fen: string; marks?: Record<string, Mark>; ask: { moves?: string; attackers?: string; hanging?: 'w' | 'b'; squares?: string[] } })
  | (Base & { t: 'quiz'; fen?: string; options: string[]; /** What to say to each wrong option, in the order of options 2, 3 and so on. */ no?: string[]; why?: string; arrows?: string[]; marks?: Record<string, Mark> }) // first option is right
  | (Base & { t: 'mate'; fen: string; bad?: Record<string, Slip> })
  /** Two to four small boards. The child taps the right one. The first is right, the screen mixes them. */
  | (Base & { t: 'boards'; boards: string[]; no?: string[]; why?: string })
  /** The child puts one piece on the board. The right squares follow from `aim`, or are listed in `squares`. */
  | (Base & { t: 'place'; fen: string; piece: string; aim?: Aim; squares?: string[]; no?: string })
  /**
   * A game or an opening told move by move. `game` is written in chess notation, with what is said after a move in
   * {braces}. ?{A question} before a move means that the child has to find that move, ?{A question | a clue} has a clue
   * of its own, and ~Qh5>Nxh5{what goes wrong} after it answers a tempting wrong move, and shows the reply if there is one.
   */
  | (Base & { t: 'game'; game: string; fen?: string })
  | (Base & { t: 'drill'; n: number; /** More kinds in the same set, so a child must find out which trick it is. */ mix?: Drill[] } & Drill)
  | (Base & { t: 'play'; fen: string; goal: 'mate' | 'promote' | 'draw'; max: number });
/** The page that goes into the child's notebook when the lesson is finished: the one thing to remember, with a picture. */
export interface Page { text: string; fen: string; flip?: boolean; arrows?: string[]; marks?: Record<string, Mark> }
export interface Lesson { id: string; name: string; icon: string; about: string; steps: Step[]; /** A new chapter of the rank starts here. */ part?: string; page?: Page }
export interface Rank { id: string; name: string; about: string; color: string; lessons: Lesson[]; test: Drill[] }
