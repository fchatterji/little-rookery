# Little Rookery

A chess learning game for kids: lessons, puzzle worlds, bots, training games and game review.
It installs like an app, works offline, has no ads, no accounts and no tracking. Progress stays on the device.

## Run it

```
npm install
npm run dev        # local development
npm test           # rules, engine, content, pacing and old saves
npm run build      # makes dist/
```

`npm run deploy` builds the app and pushes it to the `gh-pages` branch, which GitHub Pages serves.

## What is where

- `src/core` rules, engine, worker, sounds
- `src/content` lessons (one file for each rank), worlds, bots, glossary, training positions
- `src/screens` and `src/ui` the interface and all artwork (SVG in code)
- `src/core/pace.ts` what comes next, how hard and how long
- `scripts/puzzles.ts` builds the puzzle files, `scripts/worlds.ts` lays out the worlds
- `docs/REQUIREMENTS.md` what the app does and why, `docs/PACING.md` how fast it goes and why

## Credits

Puzzles come from the [Lichess puzzle database](https://database.lichess.org/#puzzles), which is in the public domain (CC0). The easiest ones are made from public-domain Lichess games.
Fonts: Andika and Grandstander, SIL Open Font License.
Everything else (art, characters, text, sounds, engine) was made for this project.
