/* The pictures for the README, made from the build: the two windows side by side, the script page, and
   docs/demo.gif, the single-file deck playing a slide through its holds and on to the next.

     pnpm build && pnpm capture

   Time in the pages is stepped by hand (requestAnimationFrame, performance.now and CSS transitions all
   follow one clock), so every frame is exact however slowly the browser renders. Needs a Chromium for
   Playwright: run pnpm exec playwright install chromium-headless-shell, or set CHROMIUM to one's path.
   DECK=name captures decks/name, like the build. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { PNG } from 'pngjs';
import gifenc, { type Palette } from 'gifenc';
import { preview } from 'vite';

const { GIFEncoder, quantize, applyPalette } = gifenc;

declare global {
  interface Window {
    __step?: (frames: number) => void;
    deck?: { show(n: number, x?: number): void; seek(x: number): void };
  }
}

interface Size { width: number; height: number }
/** One scene of the demo: on a slide, press → at these seconds, and stop after `seconds`. */
interface Shot { slide: number; seconds: number; presses: readonly number[] }

const ROOT = resolve(import.meta.dirname, '..'), OUT = resolve(ROOT, 'docs'), SINGLE = resolve(ROOT, 'dist-artifact', 'deck.html');
const FPS = 10, STEPS = 60 / FPS;   // the deck runs at 60 frames a second; the GIF keeps every sixth
// The demo: slide 2 waits, plays to its first hold, then its second, then its end, then slide 3 starts.
const DEMO: Shot = { slide: 2, seconds: 22.6, presses: [1.0, 10.6, 16.3, 19.0] };
// The two windows: slide 2, stopped at its second hold, with the race still running.
const PAIR: Shot = { slide: 2, seconds: 14.5, presses: [0.5, 9.0] };

/** Runs in every page before its own code: time only moves when __step says so. */
function stepTime(): void {
  let now = 0;
  let queue: FrameRequestCallback[] = [];
  const born = new WeakMap<Animation, number>();
  performance.now = () => now;
  window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
  // Scroll in one go: a smooth scroll would run on the real clock.
  const scrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions): void {
    scrollIntoView.call(this, typeof arg === 'object' ? { ...arg, behavior: 'instant' } : arg);
  };
  window.__step = frames => {
    for (let i = 0; i < frames; i++) {
      now += 1000 / 60;
      const run = queue; queue = [];
      for (const cb of run) cb(now);
    }
    // CSS transitions and animations: each is paused and set to its age on this clock.
    for (const a of document.getAnimations()) {
      let t0 = born.get(a);
      if (t0 === undefined) { t0 = now; born.set(a, t0); a.pause(); }
      a.currentTime = now - t0;
    }
  };
}

/** Wait for the page's code and its fonts, including any from a font service. */
async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => typeof window.__step === 'function' && document.fonts.status === 'loaded', null, { polling: 100 });
  try {
    await page.waitForFunction(() => {
      const faces = [...document.fonts];
      return faces.length > 0 && faces.every(f => f.status !== 'loading') && faces.some(f => f.status === 'loaded' && /display/i.test(f.family));
    }, null, { polling: 100, timeout: 20000 });
  } catch {
    console.warn('The display font never loaded; the pictures will use the fallback.');
  }
  await page.waitForTimeout(500);
}

/** Move time on in each page, in turn, so the shared window hears from the speaker's between steps. */
async function advance(pages: readonly Page[], frames: number): Promise<void> {
  for (const p of pages) await p.evaluate(n => window.__step?.(n), frames);
}

const press = (page: Page): Promise<void> => page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); });

/** The speaker's view on a slide, with the shared window opened from it. */
async function openDeck(context: BrowserContext, base: string, slide: number, present: Size): Promise<{ speaker: Page; shared: Page }> {
  const speaker = await context.newPage();
  await speaker.goto(`${base}#s${slide}`);
  await ready(speaker);
  const [shared] = await Promise.all([context.waitForEvent('page'), speaker.locator('#b-present').click({ force: true })]);
  await shared.setViewportSize(present);
  await shared.waitForLoadState('load');
  await ready(shared);
  await shared.evaluate(() => document.getElementById('fs-hint')?.classList.add('gone'));
  return { speaker, shared };
}

/** Play a shot: press → in the first page at the shot's times, and call each() after every GIF frame's worth of time. */
async function play(shot: Shot, pages: readonly [Page, ...Page[]], each?: (pressedAgo: number) => Promise<void>): Promise<void> {
  const frames = Math.round(shot.seconds * FPS);
  let lastPress = -Infinity;
  for (let i = 0; i < frames; i++) {
    const t = i / FPS;
    if (shot.presses.some(p => Math.abs(p - t) < 1 / FPS / 2)) { await press(pages[0]); lastPress = t; }
    await advance(pages, STEPS);
    if (each) await each(t - lastPress);
  }
}

/** Page screenshots in window frames on a plain desk, as one PNG. */
async function desk(browser: Browser, windows: readonly { title: string; png: Buffer }[]): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 }, deviceScaleFactor: 1 });
  const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  await page.setContent(`<!doctype html><style>
    body { margin: 0; }
    .desk { display: inline-flex; align-items: center; gap: 40px; padding: 48px; background: linear-gradient(160deg, #e8ebe3, #c2cabb); }
    .win { border-radius: 10px; overflow: hidden; background: #fff; box-shadow: 0 0 0 1px rgba(15,26,19,.14), 0 24px 60px rgba(15,26,19,.28); }
    .bar { position: relative; height: 30px; display: flex; align-items: center; gap: 8px; padding: 0 12px; background: #eef0ea; border-bottom: 1px solid #d8ddd2; }
    .bar i { width: 12px; height: 12px; border-radius: 50%; background: #c2cabb; }
    .bar span { position: absolute; inset: 0; display: grid; place-items: center; font: 13px system-ui, sans-serif; color: #5a6558; }
    img { display: block; }
  </style><div class="desk">${windows.map(w => `<div class="win"><div class="bar"><i></i><i></i><i></i><span>${esc(w.title)}</span></div><img src="data:image/png;base64,${w.png.toString('base64')}"></div>`).join('')}</div>`);
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { polling: 50 });
  const shot = await page.locator('.desk').screenshot();
  await page.close();
  return shot;
}

/** Frames into a GIF: one palette for all, and each frame keeps only the pixels that changed. */
function encodeGif(frames: readonly Buffer[], size: Size): Uint8Array {
  const rgba = (png: Buffer): Uint8Array => new Uint8Array(PNG.sync.read(png).data);
  // The palette, from every eighth frame, every third pixel each way.
  const picks: number[] = [];
  frames.forEach((png, f) => {
    if (f % 8) return;
    const px = rgba(png);
    for (let y = 0; y < size.height; y += 3) for (let x = 0; x < size.width; x += 3) { const i = (y * size.width + x) * 4; picks.push(px[i] ?? 0, px[i + 1] ?? 0, px[i + 2] ?? 0, 255); }
  });
  const colours = quantize(new Uint8Array(picks), 255);
  const TRANSPARENT = 255;
  const palette: Palette = [...colours, ...Array.from({ length: 256 - colours.length }, (): [number, number, number] => [0, 0, 0])];
  const gif = GIFEncoder();
  const ms = 1000 / FPS;
  let shown: Uint8Array | null = null, pending: { index: Uint8Array; delay: number } | null = null;
  const write = (f: { index: Uint8Array; delay: number }): void => {
    if (!shown) { gif.writeFrame(f.index, size.width, size.height, { palette, delay: f.delay, repeat: 0 }); shown = f.index; return; }
    const out = new Uint8Array(f.index.length);
    for (let i = 0; i < out.length; i++) out[i] = f.index[i] === shown[i] ? TRANSPARENT : (f.index[i] ?? TRANSPARENT);
    gif.writeFrame(out, size.width, size.height, { delay: f.delay, transparent: true, transparentIndex: TRANSPARENT, dispose: 1 });
    shown = f.index;
  };
  const same = (a: Uint8Array, b: Uint8Array): boolean => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  for (const png of frames) {
    const index = applyPalette(rgba(png), colours);
    if (pending && same(index, pending.index)) { pending.delay += ms; continue; }   // nothing moved: hold the last frame longer
    if (pending) write(pending);
    pending = { index, delay: ms };
  }
  if (pending) write(pending);
  gif.finish();
  return gif.bytes();
}

const server = await preview({ logLevel: 'error', preview: { port: 4179, strictPort: true } });
const base = server.resolvedUrls?.local[0];
if (!base) throw new Error('The preview server has no local address.');
const exe = process.env['CHROMIUM'];
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync(OUT, { recursive: true });
try {
  // 1. The two windows, side by side.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await context.addInitScript(stepTime);
    const { speaker, shared } = await openDeck(context, base, PAIR.slide, { width: 960, height: 540 });
    await play(PAIR, [speaker, shared]);
    await advance([speaker, shared], 2);
    const png = await desk(browser, [{ title: await speaker.title(), png: await speaker.screenshot() }, { title: await shared.title(), png: await shared.screenshot() }]);
    writeFileSync(resolve(OUT, 'two-windows.png'), png);
    await context.close();
    console.log('docs/two-windows.png');
  }
  // 2. The script page.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await page.goto(`${base}script/`);
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { polling: 100 });
    await page.waitForTimeout(1500);
    writeFileSync(resolve(OUT, 'script-page.png'), await desk(browser, [{ title: await page.title(), png: await page.screenshot() }]));
    await page.close();
    console.log('docs/script-page.png');
  }
  // 3. The demo: the single-file deck, cropped to the stage and its controls, with a keycap on the stage
  //    whenever → is pressed.
  {
    if (!existsSync(SINGLE)) throw new Error('dist-artifact/deck.html is missing: run pnpm build first.');
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
    await context.addInitScript(stepTime);
    const page = await context.newPage();
    await page.goto(`${pathToFileURL(SINGLE).href}#s${DEMO.slide}`);
    await ready(page);
    await page.addStyleTag({ content: `
      #keycap { position: absolute; right: 18px; bottom: 18px; z-index: 99; display: flex; align-items: center; gap: 10px; padding: 7px 15px 7px 7px; border-radius: 10px; background: #0f1a13; color: #fff; font: 500 16px/1 Archivo, system-ui, sans-serif; visibility: hidden; }
      #keycap.on { visibility: visible; }
      #keycap kbd { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 7px; background: #fff; color: #0f1a13; font: 600 20px/1 system-ui, sans-serif; box-shadow: inset 0 -3px 0 #c2cabb; }` });
    await page.evaluate(() => document.getElementById('frame')?.insertAdjacentHTML('beforeend', '<div id="keycap" aria-hidden="true"><kbd>→</kbd>next</div>'));
    const box = await page.evaluate(() => {
      const a = document.getElementById('frame')?.getBoundingClientRect(), b = document.getElementById('ctl')?.getBoundingClientRect();
      return a && b ? { x: a.left, y: a.top, right: Math.max(a.right, b.right), bottom: b.bottom } : null;
    });
    if (!box) throw new Error('The deck has no #frame or #ctl.');
    const pad = 12;
    const clip = { x: Math.max(0, Math.floor(box.x - pad)), y: Math.max(0, Math.floor(box.y - pad)), width: Math.ceil(box.right - box.x + 2 * pad), height: Math.ceil(box.bottom - box.y + 2 * pad) };
    const frames: Buffer[] = [];
    await play(DEMO, [page], async ago => {
      await page.evaluate(on => document.getElementById('keycap')?.classList.toggle('on', on), ago < 0.7);
      frames.push(await page.screenshot({ clip }));
    });
    await context.close();
    const gif = encodeGif(frames, { width: clip.width, height: clip.height });
    writeFileSync(resolve(OUT, 'demo.gif'), gif);
    console.log(`docs/demo.gif: ${frames.length} frames, ${clip.width} by ${clip.height}, ${(gif.length / 1e6).toFixed(1)} MB`);
  }
} finally {
  await browser.close();
  await server.close();
}
