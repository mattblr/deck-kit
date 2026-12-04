# deck-kit

Talks where each slide is a small 3D scene that acts out one idea while you speak. Written in TypeScript on three.js, and made to be written with Claude.

The example deck is the pitch for [Fóir](https://foir.io), the backend AI-built apps run on. Copy it, swap the content and the scenes, and keep the engine.

![A slide of the example deck playing. A quote for £30,000 prints while a character types "Build me a booking app" into a chat on a phone, and the scene holds. → moves on: the camera rises over a race between the AI labs and the app builders, and holds again. → raises the track onto Fóir, and → once more starts the next slide.](docs/demo.gif)

## The idea

- **The slide is the hook, you are the information.** A slide shows a two-line headline and at most a figure or two. The scene acts out what you're saying: a tower of backend blocks falls over, a city of apps starts leaking, a robot feeds coins into a furnace. People remember the picture and listen to you for the detail.
- **Each slide is a short story with pauses.** The scene plays, then holds where you talk. → plays on to the next hold, and from the last one to the next slide. ← steps back.
- **One playhead drives everything.** A slide works out each frame from its playhead alone, so stepping back, replaying and two windows showing the same moment are all exact. Idle life (breathing, a race that keeps running while you talk) runs on the wall clock instead.
- **Words stay crisp.** Screens, monitors and labels are real HTML, pinned onto the 3D faces each frame with a projective transform. Words on blocks that can be hidden behind other things are painted onto the faces in a full-resolution pass.
- **The look is yours.** The example renders the scene in dithered pixels on a 14-colour palette. `plain()` renders it smooth. Either way, the page around the scene stays sharp.

## Quick start

Needs Node 22.18 or later, and pnpm. Make your own copy with **Use this template** on [deck-kit's GitHub page](https://github.com/mattblr/deck-kit), choosing Private if your notes shouldn't be public (see [Keep your notes private](#keep-your-notes-private)). Then clone it and run:

```sh
pnpm install
pnpm dev
```

- `/` is the speaker's view: the stage, the words to say, the controls and a clock.
- `/present/` is the shared window: the stage alone. Open it from the speaker's view and share that window in your call. It follows the speaker's view, in the same browser, with no server.
- `/script/` is the deck's `SCRIPT.md`, for questions.

![The speaker's view and the shared window side by side, playing slide 2 in step. The speaker's view also shows the slide tabs, the controls, the clock, and the words to say, which scroll and darken as the scene reaches each part. → is pressed in the speaker's view, then once in the shared window, and both windows move on together.](docs/two-windows.gif)

```sh
pnpm build
```

- `dist/` holds those three pages, ready for any static host.
- `dist-artifact/deck.html` is the whole deck in one self-contained file, to send or share as it is.

### Presenting

| Key | Does |
| --- | --- |
| → or Page Down | play to the next hold, then the next slide |
| ← or Page Up | back a beat, then to the end of the slide before |
| Space | play or pause |
| R | replay the slide |

- **The words:** what you've said fades, the part to say now is dark, and the next → lights green when the scene is waiting for you.
- **The clock:** it starts on the first →, turns red past your target time, and resets when you click it.
- **The script:** during questions, the script page lists your notes' sections down the side.

![The script page: the sections of SCRIPT.md listed on the left, and the notes on the right.](docs/script-page.png)
- **Reduced motion:** with it set in the system, every slide shows its finished picture.

## Make your own deck

The quickest way is to open your copy in [Claude Code](https://claude.com/claude-code) and give it your talking points and how long you have. `CLAUDE.md` tells it how a deck is made here, and it plans the slides with you before building any scenes.

By hand, copy the example and point the build at your copy:

```sh
cp -r decks/foir decks/mine
```

Set `DECK` in `vite.config.ts` to `'mine'` (or run a single command with `DECK=mine pnpm dev`). Then change, in `decks/mine/`:

1. `content.json`: the deck's title, target time and, for each slide, its words on screen (`copy`), images, what you say and a description of the scene for screen readers.
2. `slides/`: one TypeScript file per slide, building its scene, with its styles beside it.
3. `deck.ts`: which slides, in what order, and the look.
4. `theme.css` and `theme.ts`: fonts and colours.
5. `brand.ts`, `assets/`, `images/`: your logos, characters, marks and pictures.
6. `SCRIPT.md`: your notes for questions.

Keep `decks/foir` while you work: its slides are the examples `CLAUDE.md` points to. The Fóir name, logo, wordmark and characters aren't yours to reuse (see [Licence](#licence)), so draw your own cast in `brand.ts`. A character is just an outline in a 100 by 100 box and two colours.

## Keep your notes private

- **Your repo:** anything in a public repo is public, including `SCRIPT.md` and the words to say in `content.json`. If they hold anything private, make your copy private.
- **Your site:** the build holds every word of the deck, so anyone who can open the site can read the words to say and, at `/script/`, your `SCRIPT.md`. Host it where only you can reach it, or take private notes out before you deploy.

## How a deck is put together

```
engine/                 the same for every deck
  runtime.ts            builds the page, runs the playhead, holds, keys, the two windows
  content.ts            the content.json schema, and defineSlide()
  types.ts              what a slide is
  core.ts  scene.ts     maths, timing curves, materials, a lit world with a floor
  pin.ts                HTML pinned onto 3D faces, labels that follow the scene
  face-text.ts          words painted onto 3D faces
  shape.ts              SVG paths into three.js shapes, for logos and characters
  looks/                dither() and plain()
  props/                character, phone, computer, robot
decks/foir/             the example deck
  content.json          every word, image and line to say
  deck.ts               the slides, in order, and the look
  slides/01-title.ts    one file per slide, with its CSS beside it
  theme.ts theme.css    fonts and colours
  brand.ts assets/      logos, the cast, the wordmark, the ground's contour lines
  SCRIPT.md             notes for questions (a placeholder here)
index.html  present/  script/  deck.html   the four pages
scripts/capture.ts      the pictures in this README
```

## Writing a slide

A slide pairs a [zod](https://zod.dev) schema for its copy with a factory that builds its scene. The copy is checked against the schema when the deck loads, so a missing field fails loudly and names the slide.

```ts
import { z } from 'zod';
import { THREE, world, mesh, lam, ease, headline, defineSlide, Headline } from '@engine';

const Copy = z.object({ headline: Headline });

export default defineSlide(Copy, ({ copy, copyLayer }) => {
  copyLayer.innerHTML = headline(copy.headline);
  const { scene, cam } = world();
  const box = mesh(new THREE.BoxGeometry(1, 1, 1), lam(0x22583a), scene, [0, 0.5, 0]);
  const T = { rise: 0.5, hold: 2.0, end: 3.5 };
  cam.position.set(0, 4, 12); cam.lookAt(0, 1, 0);
  return {
    scene, cam, T,
    holds: [T.hold],                // one per [Press → here.] in the slide's words
    beats: [0, T.hold, T.end],      // where → and ← stop
    update({ t, clock }) {          // pose everything from t; clock is for idle life only
      box.position.y = 0.5 + 2 * ease((t - T.rise) / 1);
      box.rotation.y = clock * 0.5;
    },
    pin() {},                       // after the render: pin HTML onto the scene
  };
});
```

- **Two layers:** a slide writes into `copyLayer`, which sits over everything, and `sceneLayer`, for HTML pinned to the scene, which the cast draws over.
- **Images:** `img(key)` gives a slide one of its images from `content.json`, with its URL resolved.
- **Timing:** each `[Press → here.]` in the slide's `say` text is a hold, in order. A `say` that starts with `[Press → to start.]` waits on the first frame.

## The pictures in this README

`pnpm capture` makes them again from the build, for whichever deck `DECK` names. It steps time in the pages by hand, so every frame is exact however slowly the browser renders. It needs a Chromium for Playwright:

```sh
pnpm exec playwright install chromium-headless-shell
pnpm build && pnpm capture
```

| Picture | Shows |
| --- | --- |
| `docs/demo.gif` | the single-file deck playing a slide through its holds and on to the next |
| `docs/two-windows.gif` | the speaker's view and the shared window playing in step |
| `docs/two-windows.png` | the same two windows, still, for anywhere a GIF won't do |
| `docs/script-page.png` | the script page |

- **Just some of them:** name them, as in `pnpm capture demo.gif`.
- **A video:** `pnpm capture two-windows.gif --video out.mp4` also writes the two windows as a full-size MP4 at 30 frames a second, for sharing. It needs [ffmpeg](https://ffmpeg.org).
- **What they show:** edit `DEMO`, `SYNC` and `PAIR` in `scripts/capture.ts`. Each gives a slide, how long to run, and when to press →.

## The Fóir example

The example deck is Fóir's founder pitch, kept as it was presented, with two changes:

- `SCRIPT.md` is a placeholder; the real notes are private.
- The speaker's photo is a placeholder silhouette.

Its logos are the trademarks of their owners and appear only to refer to their products.

## Fonts

- **Archivo** and **Intel One Mono** are under the SIL Open Font License. They're in `decks/foir/fonts/`, each with its licence.
- **Clash Display** is under the Fontshare free font licence, which doesn't allow sharing its files. The deck loads it from Fontshare's own service (see `decks/foir/theme.ts`). Where that service can't be reached, headlines fall back to the next font in the stack.

## Licence

MIT: see [LICENSE](LICENSE). Copy it, change it, and use it for your own talks, paid or not.

The licence doesn't cover the Fóir name, logo, wordmark or cast of characters, which belong to Fóir. Swap them for your own when you make your own deck. Other companies' logos belong to their owners, and the fonts keep their own licences.

## What's next

- **Fóir as a content source:** an opt-in way to keep a deck's copy and images in a Fóir project, with images served through Fóir's image CDN, and sign-in for decks that shouldn't be public. Until then, everything comes from `content.json`.
