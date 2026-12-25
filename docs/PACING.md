# Pacing

How fast the game goes, and why. The choices live in `src/core/pace.ts`, the lessons in `src/content`, the riddles in `src/core/riddles.ts`, the worlds in `scripts/worlds.ts`. `tests/pacing.test.ts` holds what can be measured, `tests/saves.test.ts` keeps old progress safe.

There is no data from real children. What is marked (guess) comes from judgement and a rough learner model. Change it when children show otherwise.

## Three children in mind

- **5 to 6, brand new.** Listens more than reads. Needs to touch the board soon.
- **8, knows how the pieces move.** Reads slowly. Starts at Hatchling.
- **10 to 12, knows forks and pins.** Starts at Glider. Is bored by free pieces.

A visit is 10 to 15 minutes: a lesson, a lantern or two, sometimes a game.

## Targets

**Lessons**
- At most 2 talking steps, and at most 65 words, before the child does something. Never three talking steps in a row. No step over 34 words.
- A child touches a board within 5 taps of opening the game for the first time.
- A new trick is practised in the same lesson. From Fledgling on, every rank also has a mixed drill that looks back at older tricks.
- Drills go from easy to hard without a jump of more than 320 points.
- A test asks only for tricks practised in its rank or before, hardly harder than the practice. A new try brings new puzzles.
- Two-move answers arrive bit by bit. Lessons and tests up to Fledgling ask for one move.

**The journey**
- Twelve worlds of six lanterns with five puzzles each. The road goes 1, 2, 3, 4, 5, 9, 6, 10, 7, 8, 11, 12: four worlds came later and stand where the curve was steep, but they keep the last numbers in the save, so nobody's lanterns move. An old world never waits for a new one.
- In a world, no step of more than 60 points from one puzzle to the next, and every lantern is a little harder than the last, by at most 100 points.
- A new world starts easier than the last one on the road ended, by at most 270 points, and at least 40 points above where that one started.
- At most one more move per answer than in the world before. Never the same piece four times in a row. Not three answers of three moves in a row, except in the last three worlds.
- A trick from a lesson the child has not had yet is shown before its first puzzle.
- The middle puzzle of every lantern is a riddle, another kind than in the lantern before. The last lantern is a challenge: riddles of different kinds and one or two puzzles, with "Fewest moves" at the end. A lantern costs the same five answers as before.
- A scene comes on the first visit of a world and after 2, 4 and 6 lanterns: two to four short lines, one tap each, and one tap to skip all of it. It never stands between a child and a lantern that was begun. What was heard can be read again in the story book.
- The way on stands under the last line of a scene. A lantern is lit once, never a second time after its scene.
- A child who does not know all six pieces yet is led through the lessons, with a pawn race after every second one. The first lantern is offered after the knight. The journey itself stays open, and says so.

**Riddles**
- Twelve kinds. Each has a friend who asks it, and asks in one sentence what to do.
- A riddle has a number for how hard it is, from the count of things to see on the board (guess). It chooses which riddle comes next, but a riddle never changes the child's score.
- The riddle tree gives a kind once the rank that teaches it is reached. A round has five. "A bit of everything" brings five kinds in a row.

**Puzzles**
- Practice aims 180 points below the child's score: about three in four right at the first try (guess). Journey and daily puzzles count for the score too. No more than two of the same kind in a row. The third of every five is a riddle.
- A theme starts with a picture of its trick, played on the board. After three solved puzzles of the theme the picture waits behind a button.
- Every day of the week has a friend and a kind of trick. The daily puzzle is no harder than the usual one, 100 to 200 points under the score.
- Three hearts has a resting place after every 10 puzzles, where a lost heart grows back. After a race or a run, the puzzles that went wrong can be done again without a clock.
- After a lantern with four or more misses, the easier practice is offered. When the journey is two ranks ahead of the lessons, practice is offered too. Nothing is locked.

**Games**
- First a pawn race, after the pawn lesson. First whole game after "Setting up".
- Each character is a step up of about 140 to 360 rating points over the one before (measured with `tests/ladder.ts`, 183 to 220 games a pair, with the favourite openings in place). Sable to Professor Quill came out at only 85 on a busy machine with 60 ms a move. With 250 ms a move it was about 240 (72 games), so his settings stayed as they were.
- In the first six moves a character mostly plays its favourite opening or little habits. The weaker it is, the more often it forgets them.
- Pip speaks up at a danger or a missed chance, and names each one only once, unless the move was taken back and the same thing happens again. When a slip loses a piece and misses something as well, he tells the bigger of the two. After three missed chances he keeps the rest for the story. When the child is far ahead he only speaks of a rook or a queen that falls at once and of a checkmate in one, and after six moves that go nowhere he offers a plan. He is quiet when the child sees dangers alone. Hints go from a question to the piece to the move.
- Characters say idle things less and less during a game, at most six times. Their faces react to more than they talk about.
- A game is told as a story of at most three moments. Slips with one clear answer become puzzles, at most 40 are kept.
- After two losses in a row an easier friend is suggested. After 40 moves each, a game can end as a draw.
- Each friend has four challenges, from easy to hard, open from the first day with whole games. Every one was reached by a player one level above the friend, in 8 to 12 games each (bot against friend, most of them without trying for it; for Old Ember it was a player as strong as he is), and the positions were checked with Stockfish. The hardest: bringing the king to the middle against Maple, two pieces lost at most against Tumble, the running king against Juniper. A challenge from its own position does not count as a win against the friend.
- A challenge is shown as one line in the title of the game, and a tap tells more. The first time brings a token, 3 stars and 6 gems. A miss costs nothing and is told in one sentence.
- The five tales of a friend open with a visit, a game, a win or a token, two tokens and all four. The last one ends with a present.

**Training**
- The training page starts with two things to do next: an exercise of the gym and a board game for today. The gym has its own page, with the part open that the child is in. Openings and the free board are found under Play.
- The album of openings suggests one opening at a time, sound and easy ones first.
- The gym is one path of 34 exercises in seven parts, from a mate in two to the hardest endings. Nothing is locked, the next one is marked. Three stars need about a third more moves than the shown line. Trying again never costs stars.
- The new board games have six rounds a level and no clock. Four right at the first try open the next suggestion, and any level can be chosen. The four older games can be played without the clock too.

**The report for the parents**
- It only says what there is enough of: a trick after five tries (good from 75% at the first try, hard below 60%), careful moves after four and four games, lost games after five of six. With less than two lessons, two games and 15 puzzles it says that it is too early.
- Never more than two things to do together, and no word about other children, days missed or what should have been.

**A visit**
- After each thing, one clear button for the next. When the egg has hatched, nothing asks for more, and the game says that it is a good place to stop.
- Practice comes in fives, the Try again box in tens, the ones that wait longest first.

**Rewards**
- The first badge comes with the first lesson. No more than three days of play without a badge or a level (guess, from the model).
- A world leaves its treasure when all its lanterns shine, at the next quiet moment. Children who finished worlds before get all of them at once, and only once.
- Things earned in the same moment share one note. One big note at a time.

**Time to look and read**
- We plan for 100 words a minute (guess). Notes stay up for 1.9 to 3 seconds plus 0.45 seconds for each word.
- A demo waits until the text can be started, then plays again once the slowest readers are done. In calm mode it plays once.
- The other side waits 0.95 seconds before the first move of a puzzle and 0.8 seconds before an answer. A wrong move stays for 1 second. Then the answer it runs into is played and stays for 60% of the reading time of its sentence, 1.8 to 4.2 seconds. "Try again" is there from the start for a child who has seen enough.
- After the last move, Next is there at once. The reason why it worked and the answer step by step wait for no one.
- Hints lead in three steps: what to look for, which piece, which square. In Three hearts the right move is shown after a miss, until the child taps.
- After a game the last position stays visible for 1.7 seconds. With reading aloud on, a character waits until its sentence is over.

## What never changes for the sake of pace

No lost stars, no timers on learning, no reminders to come back, nothing locked again. Old saves open with everything a child had. When steps of a lesson are added, moved or removed, `scripts/places.ts` works out where each old step went and writes it to `src/content/moved.ts`.
