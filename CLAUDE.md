# Working in deck-kit

deck-kit makes talks where each slide is a small three.js scene that acts out one idea while the speaker talks. `README.md` covers the layout of the repo and how to run it. This file covers how to write decks and slides here.

## Rules for the code

- **TypeScript only, and strict.** Never add a `.js` or `.mjs` file, not even a one-off script.
- **No `any`, no casts and no `!`.** `as const` and `satisfies` are fine. Narrow with `instanceof` or a type guard. The `$`, `find` and `findAll` helpers check DOM lookups and throw if something is missing.
- **Check anything from outside the code before using it.** content.json goes through the zod schemas in `engine/content.ts` and each slide's own schema. Messages between the two windows go through `readSync()`.
- **Check your work.** `pnpm typecheck` and `pnpm build` must both pass before you call anything done.
- **Keep the engine general.** Put a deck's brand, words and scenes in `decks/<name>/`, never in `engine/`. A prop goes in `engine/props/` only when another deck could use it as it is.

## Starting a new deck

1. **Plan with the speaker first.** Ask for their talking points, audience and time if you don't have them. Propose the slides, each with its one idea, the picture that acts it out and the words to say, and agree them before building any scene.
2. **Copy the example:** copy `decks/foir` to `decks/<name>` and set `DECK` in `vite.config.ts` to `'<name>'`. Leave `decks/foir` in place as a working example.
3. **Replace everything that's Fóir's:** `content.json`, `SCRIPT.md`, `theme.ts`, `theme.css`, `brand.ts`, `assets/` and `images/`. The licence doesn't cover Fóir's name, logo, wordmark or characters, so none of them may stay. Draw the deck's own cast: a `CastMember` is an outline path in a 100 by 100 box, a body colour and an ink colour.
4. **Rewrite `slides/` and `deck.ts`** to the plan, following the rules below.

## What a slide is

- **One idea.** The speaker carries the information. The slide gives the audience a picture to remember it by.
- **Few words on screen.** A two-line headline, the first line in ink and the second in the accent colour. At most one more thing:
  - a few figures, each with its source;
  - steps that light up as the story moves;
  - two or three short cards.
  No captions under the scene, no eyebrow labels, no bullet lists.
- **The scene acts the idea out as a short story with a turn.** Something gets built, something breaks, something lands. The cast makes it alive: they type, hop, watch the pointer, and wink when clicked.
- **The last frame must work on its own.** With reduced motion set, it's all anyone sees.
- **Plain copy.** No dashes, no "not X but Y", no lists of three for the sake of it.
- **What to say goes in content.json as `say`.** Mark each hold with `[Press → here.]`. If the slide should wait before it starts, open with `[Press → to start.]`.
- **Every word on screen goes in content.json.** Short labels inside the scene (a bay's name, a tag over a prop) can stay in the slide file.

## Timing

- **Times:** keep every time in seconds in the slide's `T`, and give the end as `T.end`.
- **Holds:** `holds` are where the playhead stops for the speaker, one per `[Press → here.]`, in order. `beats` are where → and ← stop: 0, every hold, `T.end`, and any other point worth stepping to.
- **The playhead drives the story.** Work out every frame that tells the story from `t` alone, as `ease((t - T.x) / duration)`, `backOut(...)` or `hopAt(...)`. Never move something a little each frame, or stepping and replaying will drift.
- **The wall clock is for idle life only.** Use `clock` for things that should keep moving through a hold: breathing, a race, a light sweeping. Latch a start time when `t` passes the moment it begins, and clear it when `t` goes back (see `raceClock0` in `decks/foir/slides/02-labs-race.ts`).
- **Paws:** characters' paws glide towards their targets, so a slide with characters calls each one's `jump()` from its own `jump()`. Then they snap when the playhead jumps.
- **Pacing:** each beat is 2 to 4 seconds of motion, then a hold. A slide is 8 to 17 seconds of motion and 25 to 55 seconds of talking.

## Drawing

- **The stage** is 1600 by 900. The headline sits top left, and a column from x = 960 holds the lede, figures or cards. Shift the picture with `cam.setViewOffset(W, H, ox, oy, W, H)` so the scene clears the words at every beat.
- **The world:** `world()` gives a scene, lights, a shadow-only floor and a camera.
  - Materials: `lam(colour)` is lit, `basic(colour)` ignores light.
  - `mesh(geo, mat, parent, pos)` adds a mesh that casts and takes shadows.
  - Use the deck's palette. With `dither()`, every pixel snaps to it anyway.
- **Three render layers:**
  - Layer 0 is the scene.
  - Layer 1 is the cast, drawn over pinned HTML. `character()` and `robot()` turn it on.
  - Layer 2 holds words painted with `faceText()`. A slide that uses them sets `text: true`.
- **Words in the scene:**
  - Screens and panels with real layout are HTML in `sceneLayer`, pinned each frame in `pin()` with `warp(el, w, h, quad(cam, obj, ...))`. Nothing may pass in front of them.
  - Words on blocks that something can cover use `faceText()`.
  - Floating labels come from `tagger(sceneLayer)` and are placed with `placer(cam, scene)` in `pin()`.
- **Props:**
  - `character` is a cast member from the deck's brand.
  - `phone` holds a chat that a character can type into with `drive()`.
  - `computer` is a monitor and a case of labelled drive bays.
  - `robot` is a robot.
- **Logos:** add them through the deck's `logo(name)`, which keeps each copy's SVG ids unique.

## Checking a slide

- Run `pnpm dev` and open `/`. In the console, `deck.show(n, t)` shows slide n at time t, paused, and `deck.seek(t)` moves the playhead.
- At every beat, check that the words and the scene don't collide.
- Check that the number of holds matches the `[Press →]` marks.
- Check the end picture, and the slide with reduced motion set.
- Check that the pointer turns the scene and clicking a character makes it hop.
- When a change shows in the README's pictures, run `pnpm build && pnpm capture` to make them again.

## Keep private things private

- **The script:** a deck's `SCRIPT.md` is for the speaker's notes and often holds things that shouldn't be public. Keep a real one out of a public repo. The Fóir example's is a placeholder.
- **Fonts:** commit a font's files only if its licence allows it. Load any other font from its own service through `stylesheets` in the deck's `theme.ts`.
