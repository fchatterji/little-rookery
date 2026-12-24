# Little Rookery: requirements

An original single-player chess learning game for children (about 5 to 12), installable as a progressive web app.
It covers the same *kinds* of features as ChessKid. Name, characters, art, worlds, lesson text and sounds are our own. Puzzles come from the public-domain (CC0) Lichess puzzle data.

## What ChessKid offers, and what we build

| ChessKid feature (public pages, Dec 2026) | Little Rookery |
|---|---|
| Lessons in levels Pawn to King: video, quiz, activities, test | 6 ranks from Egg to Sky Rook. Each lesson mixes narrated board demos, hands-on tasks, quizzes and practice. A rank test unlocks a printable certificate. |
| Puzzle Worlds: solve puzzles to unlock landmarks in themed worlds | "Lantern Journey": 12 illustrated worlds with a story, 6 landmarks each, 5 puzzles per landmark, with a riddle in each and a challenge at the end. Landmarks light up as you solve. |
| Puzzle library, themes, rating | Adaptive rated puzzles, themes, twelve kinds of riddles, retry of missed puzzles, daily puzzle. After each move the game says why it works or what goes wrong. |
| Puzzle Duel (vs a random kid) | Puzzle race against a bot, plus a 3-strikes survival run |
| Bots with personalities, colour choice, coach mode, win record | 14 characters from total beginner to strong club level, speech, coach mode, hints, take-backs, win record, resume |
| Slow Chess variants | Pawn race, Chess960, King of the Hill, Three-check, Knights' battle against bots |
| Workouts (checkmate and endgame practice) | Endgame gym: practice positions played out against the engine |
| Vision (coordinates, board awareness) | Vision games: find the square, square colour, knight hops, star trail |
| Game Review with a coach | Move-by-move review with coach comments, accuracy, evaluation graph, "try again" on mistakes |
| Analysis board, set-up, FEN and PGN | Same, with a saved-position library and engine arrow |
| Chess terms glossary | Illustrated glossary with a board for each term |
| Stars and gems, avatar shop, boards and pieces | Stars (never lost), gems (earned only), dress-up bird avatar, boards, piece sets |
| Streaks, spin the wheel | Streak, daily goals, daily egg to hatch (no paid chance) |
| Parent account, report card, starting level | Grown-ups' corner behind a gate: report card, starting rank, limits, backup, reset |
| Apps, offline bots | PWA: installs, works fully offline after first load |

Left out on purpose: live play, friends, clubs, chat, leaderboards (social); payments; accounts; live events, coaching, classroom tools and news.

## Quality bar
- No accounts, no tracking, no network calls after install. Progress stays on the device, with backup to a file.
- Several child profiles per device.
- Usable from 320 px phones to desktop, touch and mouse and keyboard; tap-tap and drag.
- Text at a child's reading level, with read-aloud. Reduced motion respected. Never punishes: no lost stars.
- Works at a sub-path (GitHub Pages).
- Rules engine checked by perft; every lesson step, puzzle and exercise machine-checked.
