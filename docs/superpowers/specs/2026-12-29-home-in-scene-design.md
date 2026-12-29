# Home in the scene

Status: chosen by Marat on 2026-12-29 after trying a draft. It replaces the city card
of `2026-12-29-living-light-design.md`; the rest of that document still holds.

## Why

The homepage text stood in a panel on top of the picture. It should be a part of the
picture instead: a visitor reads one sentence, sees that some things glow, and finds
out more by clicking on them.

## What the visitor sees

- **In the sky:** the heading and one line, "Marat Abdulin, Software Engineer — Berlin".
- **In the city:** four things with a yellow outline that breathes slowly.

| Thing | Mark | A click |
| --- | --- | --- |
| Lit window | "!" | "I'm Marat Abdulin, a software engineer at Taktile." |
| Hiker | "!" | "Off the clock, …" |
| Kiosk | "!" | "I believe the best interfaces …" |
| TV tower | "About" label | Opens the About page |

- One bubble is open at a time. The same thing, a click elsewhere or Escape closes it.
- "Say Hello" and "Let's build something together" are gone from this page.
- The window is lit at every hour, because somebody is at work.

## Limits

- Only Home changes. The other sections keep their card, the other pages their panels.
- Nothing is hidden for good: the outlines and marks are always visible, not only
  under a mouse, which phones do not have.
- The text is HTML, never drawn in the canvas. Things are real buttons with names.
- Without JavaScript, or if the scene cannot start, all sentences are plain text.
- With reduced motion neither the outlines nor the marks move.

## Approaches

1. **Heading in the sky, details in the things.** Chosen: the main sentence is there at
   once, and the rest rewards curiosity.
2. **Everything in the things.** More of a game, but a visitor in a hurry sees no text.
3. **All text in the sky.** Nothing to miss, but it covers the picture like the card did.

## How it is built

- `src/scene/spots.ts` knows where the things are and draws their outlines.
- `src/components/world/Spot.astro` is one thing: its button, mark and bubble.
- `src/scripts/spots.ts` opens bubbles and puts them over the scene;
  `src/scripts/bubble.ts` has the arithmetic for that, with tests.

## Not now

The scene stretches between Home and a page. The idea to zoom instead is in `TODO.md`.
