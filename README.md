# Little Rookery

A chess learning game for kids: 142 lessons, a journey of puzzles through twelve worlds, riddles, fourteen characters to play against, training games, a small theatre with sixteen shows to watch, and every finished game told back as a story.
It installs like an app, works offline, has no ads, no accounts and no tracking. Progress stays on the device.

## Run it

```
npm install
npm run dev        # local development
npm test           # rules, engine, content, pacing, explanations and old saves
npm run build      # makes dist/
npm run preview    # serves dist/, then:
URL=http://localhost:4173/ npm run e2e    # plays the game in a real Chrome
```

`npm run deploy` builds the app and pushes it to the `gh-pages` branch, which GitHub Pages serves.

## What is where

- `src/core` rules, engine and its worker, the coach, explanations, sounds, and `pace.ts`: what comes next, how hard and how long
- `src/content` lessons (one file for each rank), worlds, story, characters, openings, word book, training positions, and the shows of the theatre (`shows*.ts`, little screenplays that `src/core/stageplay.ts` turns into pictures in time)
- `src/screens` and `src/ui` the interface and all artwork (SVG in code). `Board.tsx` is the one board that every screen uses, `boardfx.ts` moves what is on it, with the movements from `moves.ts`
- `src/anim` everything that moves: springs, characters, page changes, particles. The rules for new scenes are in `docs/MOTION.md`
- `src/state/store.ts` the save, in the browser's localStorage. New fields need a default in `newProfile`
- `scripts` builds the puzzle files, the riddles and the worlds. Run `scripts/places.ts` after steps of a lesson were added, moved or removed, so that half-finished lessons go on at the right step
- `docs/REQUIREMENTS.md` what the app does and why, `docs/PACING.md` how fast it goes and why, `docs/MOTION.md` how things move and what keeps it smooth

## How it loads

- The first screen comes with a third of the code. The other screens follow in parts (`src/ui/parts.tsx`) as soon as nobody is waiting. The build keeps the steps of the lessons apart too, see `src/content/lessons.ts`.
- `src/sw.js` keeps every file for offline use. The build writes the list. A new version waits until somebody taps Update.
- Made for Safari from 15.4 on and for newer versions of Chrome, Edge and Firefox. What Safari 15 does not know gets a second version in the build (`scripts/older-css.ts`), and `tests/older.test.ts` watches over it. So far this was tried in a Chrome with those features taken away, not on a real iPad.
- Safari on an iPhone or iPad clears a page that nobody has opened for a week, with the progress. On the Home Screen it is safe. The game says so and offers a backup.

## Credits

Puzzles come from the [Lichess puzzle database](https://database.lichess.org/#puzzles), which is in the public domain (CC0). The easiest ones are made from public-domain Lichess games.
Fonts: Andika and Grandstander, SIL Open Font License.
Everything else (art, characters, text, sounds, engine) was made for this project.
