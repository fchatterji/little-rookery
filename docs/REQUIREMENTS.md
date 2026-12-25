# Little Rookery: requirements

An original single-player chess learning game for children (about 5 to 12), installable as a progressive web app.
It covers the same *kinds* of features as ChessKid. Name, characters, art, worlds, lesson text and sounds are our own. Puzzles come from the public-domain (CC0) Lichess puzzle data.

## What ChessKid offers, and what we build

| ChessKid feature (public pages, Dec 2026) | Little Rookery |
|---|---|
| Lessons in levels Pawn to King: video, quiz, activities, test | 142 lessons in 7 ranks from Egg to Grand Rook. Each lesson mixes demos on the board, hands-on tasks, quizzes, games told move by move, and practice. A wrong answer says why. Every lesson leaves a page in a notebook, a warm-up asks about older ones, and a rank test unlocks a printable certificate. |
| Puzzle Worlds: solve puzzles to unlock landmarks in themed worlds | "Lantern Journey": 12 illustrated worlds with a story, 6 landmarks each, 5 puzzles per landmark, with a riddle in each and a challenge at the end. Landmarks light up as you solve. |
| Puzzle library, themes, rating | Adaptive rated puzzles (about 16,600), themes, twelve kinds of riddles, retry of missed puzzles, daily puzzle. After each move the game says why it works or what goes wrong. |
| Puzzle Duel (vs a random kid) | Puzzle race against a bot, plus a 3-strikes survival run |
| Bots with personalities, colour choice, coach mode, win record | 14 characters from total beginner to strong club level, each with own openings, habits and voice. Pip as a coach who asks, warns and gives hints in steps. Take-backs, win record, resume. Each has a page with a home, five tales that open as the friendship grows, and four challenges with a token for each |
| Slow Chess variants | Pawn race, kings and pawns, knight party, king of the hill, three checks, mixed-up chess, and head starts without a knight, the rooks or the queen |
| Workouts (checkmate and endgame practice) | Endgame gym: 34 exercises in seven parts, each shown once and then played out against the engine |
| Vision (coordinates, board awareness) | Twelve board games: find the square, light or dark, count moves and guards, tiptoe past the enemy, remember the board, walk in your head, a knight's tour and more. With or without a clock |
| Game Review with a coach | The game told as a story of at most three moments, with "find something better". Behind it all moves with comments and a graph. Slips become puzzles for later |
| Analysis board, set-up, FEN and PGN | Free board: both sides, build a position, keep it, let Pip show a good move, play on from there. FEN and PGN for grown-ups |
| Chess terms glossary | Word book: 78 words with a board and, where there is one, the lesson that teaches it. An album of 72 openings that fills up while playing |
| Stars and gems, avatar shop, boards and pieces | Stars (never lost), gems (earned only), 41 badges, dress-up bird avatar and nest, 8 boards, 7 piece sets. Twelve treasures come from finished worlds and fourteen presents from friends, and none of them can be bought |
| Streaks, spin the wheel | Streak, daily goals, daily egg to hatch (no paid chance) |
| Parent account, report card, starting level | Grown-ups' corner behind a gate: a report for somebody who does not play chess (what was learned, what goes well, what is hard with an example, what to do together), one page on paper. Starting rank, limits, backup, reset |
| Apps, offline bots | PWA: installs, works fully offline after first load |

Left out on purpose: live play, friends, clubs, chat, leaderboards (social); payments; accounts; live events, coaching, classroom tools and news.

## Quality bar
- No accounts, no tracking. After the first visit no network is needed, only a look for a new version. Progress stays on the device, with a backup to a file. A damaged save falls back to a spare copy.
- A profile for every child on the device (up to eight), each with its own bird, progress, settings and daily play time. The app asks who is playing when it opens or after half an hour away, and a button at the top of the home screen lets another child take over. Grown-ups see all children side by side.
- Usable from 320 px phones to desktop, touch and mouse and keyboard; tap-tap and drag. Safari from 15.4 on (iPad, iPhone), and cheap tablets: on a slow one the pictures hold still, so that the board stays quick.
- A child who taps twice, taps too early, uses two fingers or leaves in the middle loses nothing and skips nothing.
- Text at a child's reading level, with read-aloud. Reduced motion respected, and a calm mode in the settings. Right and wrong are never shown by colour alone. Never punishes: no lost stars.
- Works at a sub-path (GitHub Pages).
- Rules engine checked by perft; every lesson step, puzzle, riddle and exercise machine-checked.
