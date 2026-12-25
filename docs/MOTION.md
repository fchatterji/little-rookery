# Movement

How things move in Little Rookery, and what keeps it smooth on an ordinary phone. The code is in `src/anim`.

## What it should feel like

- Everything has weight. A piece is picked up, carried, set down, and the square feels it. Heavy pieces land harder than light ones.
- Nobody just stands there. Characters breathe, blink, look at what happens and at the finger, and answer to a touch.
- Pages are places. They slide in from the side they lie on, and what was touched travels along where it can. Nothing is swapped without a movement.
- A movement never makes a child wait. What can be tapped can be tapped at once, and a new tap wins over a running movement.
- Calm mode, and the same setting of the device, leaves out travel, bouncing and particles. Everything can still be done and understood.

## What is where

| File | What it does |
| --- | --- |
| `loop.ts` | One clock for everything that has to be worked out picture by picture, `calm()`, and the pause when nobody looks |
| `spring.ts`, `keys.ts` | Springs and easing; movements that are worked out ahead and handed to the browser |
| `puppet.ts`, `clips.ts`, `acting.ts`, `actor.ts` | The characters: their joints, what they can act (wave, cheer, think ...), and looking at something |
| `ink.ts` | Paints the characters in a worker, so that many of them cost the page next to nothing. Browsers that cannot do this show the drawing itself |
| `turn.ts` | Changes of pages, things that travel from one page to the next, and `copy()` |
| `joy.ts`, `particles.ts`, `press.ts` | Rewards, sparks, buttons that give way |
| `ambience.ts`, `air.ts`, `nature.ts` | Clouds, leaves, fireflies and the like on one canvas |
| `../ui/boardfx.ts`, `../ui/moves.ts` | How pieces move, take, fall and are carried |

## Rules for new scenes

1. Endless movement is a CSS animation or `element.animate` of `transform` and `opacity` only, on an element of its own. Never on a `<g>` or `<path>` inside a drawing: the browser would work out the whole page again for every picture.
2. No endless script. As soon as one script asks for every picture, every running animation is worked out again too.
3. `will-change` only for what moves nearly all the time. A page has at most about 60 painted layers.
4. Standing scenery is one drawing, without a layer of its own. What moves stands in front of it.
5. Do not style parts inside a character from outside, and copy a piece of a page with `copy()`, never with `cloneNode`: a painted character would be empty.
6. Read sizes once, write afterwards. No `getBoundingClientRect` in every picture.
7. Styles belong to the file that uses them: a component imports its own style file. `tests/styles.test.ts` fails when a page needs a rule that only another part of the game brings, or when two things share a class name by accident.
8. A failing movement never stops the game. The position is right first, and then it is shown.

Goals on a phone four times slower than a laptop: at most 6 ms of work per picture on average, 10 ms for nearly all, and no single piece of work above 50 ms while something moves.

## Tests

`tests/moves.test.ts` and `tests/puppet.test.ts` check the movements by numbers: they start and end where they should, nothing jumps, nothing takes too long. The browser tests run without movement because that is quicker. `MOTION=1 npx tsx tests/play.e2e.ts` runs them as a child sees the game, and the job `quick` always does.
