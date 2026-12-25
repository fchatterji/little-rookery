import { RANKS } from './lessons';
import { BOTS } from './bots';
import { GYM } from './training';
import { GIFTS } from './gifts';
import { RIDDLES } from '../core/riddles';
import type { Profile } from '../state/store';
export interface Badge { id: string; name: string; how: string; icon: string; color: string; have: (p: Profile) => number; need: number }
const wonBots = (p: Profile) => BOTS.filter((b) => p.bots[b.id]?.[0]).length;
const lanterns = (p: Profile) => p.worlds.reduce((n, w) => n + Math.floor(w / 5), 0);
const riddled = (p: Profile) => RIDDLES.filter((k) => p.riddles[k]?.[0]);
const tokens = (p: Profile) => Object.keys(p.tokens).length, gifts = (p: Profile, from: 'world' | 'friend') => GIFTS.filter((g) => g[from] !== undefined && p.owned.includes(g.key)).length;
/** Older children start with a high score. It counts once they have solved some puzzles. */
const rated = (p: Profile) => (p.solved >= 10 ? p.rating : 0);
const C = ['#ef6351', '#f5a524', '#71a84d', '#2f9488', '#3a86c8', '#7d4fb0'];
const RAW: (Omit<Badge, 'color'> & { color?: string })[] = [
  { id: 'first-lesson', name: 'First flight', how: 'Finish a lesson', icon: 'learn', have: (p) => Object.keys(p.lessons).length, need: 1 },
  { id: 'lessons-10', name: 'Bookworm', how: 'Finish 10 lessons', icon: 'learn', have: (p) => Object.keys(p.lessons).length, need: 10 },
  { id: 'lessons-30', name: 'Wise bird', how: 'Finish 30 lessons', icon: 'learn', have: (p) => Object.keys(p.lessons).length, need: 30 },
  { id: 'perfect-10', name: 'Shiny feathers', how: 'Get 3 stars in 10 lessons', icon: 'star', have: (p) => Object.values(p.lessons).filter((s) => s === 3).length, need: 10 },
  ...RANKS.map((r) => ({ id: 'rank-' + r.id, name: r.name + ' rank', how: `Pass the ${r.name} test`, icon: 'crown', color: r.color, have: (p: Profile) => (p.tests[r.id] ? 1 : 0), need: 1 })),
  { id: 'lantern-1', name: 'Lamplighter', how: 'Light your first lantern', icon: 'hint', have: lanterns, need: 1 },
  { id: 'lantern-12', name: 'Bright path', how: 'Light 12 lanterns', icon: 'hint', have: lanterns, need: 12 },
  { id: 'lantern-48', name: 'Light of the land', how: 'Light 48 lanterns', icon: 'hint', have: lanterns, need: 48 },
  { id: 'puzzle-10', name: 'Puzzler', how: 'Solve 10 puzzles at the first try', icon: 'puzzle', have: (p) => p.solved, need: 10 },
  { id: 'puzzle-100', name: 'Puzzle fan', how: 'Solve 100 puzzles at the first try', icon: 'puzzle', have: (p) => p.solved, need: 100 },
  { id: 'puzzle-500', name: 'Puzzle hero', how: 'Solve 500 puzzles at the first try', icon: 'puzzle', have: (p) => p.solved, need: 500 },
  { id: 'rating-800', name: 'Sharp eyes', how: 'Reach puzzle score 800', icon: 'target', have: (p) => rated(p), need: 800 },
  { id: 'rating-1200', name: 'Eagle eyes', how: 'Reach puzzle score 1200', icon: 'target', have: (p) => rated(p), need: 1200 },
  { id: 'race-win', name: 'Quick beak', how: 'Win a puzzle race', icon: 'bolt', have: (p) => p.raceWins, need: 1 },
  { id: 'survive-15', name: 'Lion heart', how: 'Solve 15 in Three hearts', icon: 'heart', have: (p) => p.bestSurvival, need: 15 },
  { id: 'win-1', name: 'First win', how: 'Beat a character', icon: 'play', have: wonBots, need: 1 },
  { id: 'win-5', name: 'Forest champion', how: 'Beat 5 different characters', icon: 'play', have: wonBots, need: 5 },
  { id: 'win-14', name: 'Dragon tamer', how: 'Beat every character', icon: 'fire', have: wonBots, need: 14 },
  { id: 'alone', name: 'All by myself', how: 'Win a game without help', icon: 'shield', have: (p) => p.games.filter((g) => g.result === 'win' && !g.helped).length, need: 1 },
  { id: 'review-5', name: 'Deep thinker', how: 'Look back at 5 games', icon: 'eye', have: (p) => p.reviews, need: 5 },
  { id: 'gym-6', name: 'Strong wings', how: 'Finish 6 gym exercises', icon: 'gym', have: (p) => Object.keys(p.gym).length, need: 6 },
  { id: 'gym-all', name: 'Endgame master', how: 'Finish the whole gym', icon: 'gym', have: (p) => Object.keys(p.gym).length, need: GYM.length },
  { id: 'vision', name: 'Bird view', how: 'Find 15 squares in one go', icon: 'eye', have: (p) => p.vision.find ?? 0, need: 15 },
  { id: 'streak-3', name: 'Three in a row', how: 'Play 3 days in a row', icon: 'fire', have: (p) => p.bestStreak, need: 3 },
  { id: 'streak-14', name: 'Two whole weeks', how: 'Play 14 days in a row', icon: 'fire', have: (p) => p.bestStreak, need: 14 },
  { id: 'words-20', name: 'Word collector', how: 'Read 20 chess words', icon: 'pencil', have: (p) => p.words.length, need: 20 },
  { id: 'lantern-72', name: 'Friend of the stars', how: 'Light all 72 lanterns', icon: 'star', have: lanterns, need: 72 },
  { id: 'riddle-6', name: 'Curious beak', how: 'Solve riddles from 6 friends', icon: 'search', have: (p) => riddled(p).length, need: 6 },
  { id: 'riddle-12', name: 'Friend of the riddle tree', how: 'Solve a riddle from every friend', icon: 'team', have: (p) => riddled(p).length, need: 12 },
  { id: 'riddle-60', name: 'Riddle master', how: 'Solve 60 riddles', icon: 'crown', have: (p) => riddled(p).reduce((n, k) => n + p.riddles[k][0], 0), need: 60 },
  { id: 'token-1', name: 'A small present', how: 'Win a token from a friend', icon: 'heart', have: tokens, need: 1 },
  { id: 'token-14', name: 'Pockets full of tokens', how: 'Win 14 tokens', icon: 'heart', have: tokens, need: 14 },
  { id: 'keepsake', name: 'Friends for ever', how: 'Get a present from a friend', icon: 'gift', have: (p) => gifts(p, 'friend'), need: 1 },
  { id: 'treasure', name: 'Treasure finder', how: 'Get the treasure of a world', icon: 'gem', have: (p) => gifts(p, 'world'), need: 1 },
  { id: 'treasure-12', name: 'Friend of twelve worlds', how: 'Get the treasure of every world', icon: 'map', have: (p) => gifts(p, 'world'), need: 12 },
];
export const BADGES: Badge[] = RAW.map((b, i) => ({ color: C[i % 6], ...b }));
export const earnedNow = (p: Profile) => BADGES.filter((b) => !p.badges[b.id] && b.have(p) >= b.need);
