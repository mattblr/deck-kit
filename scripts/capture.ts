/* The pictures for the README, made from the build:
     docs/two-windows.png   the speaker's view and the shared window side by side
     docs/two-windows.gif   the same two windows playing a slide in step, one → pressed in each
     docs/script-page.png   the script page
     docs/demo.gif          the single-file deck playing a slide through its holds and on to the next

     pnpm build && pnpm capture                       all of them
     pnpm capture demo.gif                            just the ones named
     pnpm capture two-windows.gif --video out.mp4     also an MP4 of the two windows, at full size and 30
                                                      frames a second, for a video (needs ffmpeg)

   Time in the pages is stepped by hand (requestAnimationFrame, performance.now and CSS transitions all
   follow one clock), so every frame is exact however slowly the browser renders. Needs a Chromium for
   Playwright: run pnpm exec playwright install chromium-headless-shell, or set CHROMIUM to one's path.
   DECK=name captures decks/name, like the build. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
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
interface Rect extends Size { x: number; y: number }
/** One scene: on a slide, press → at these seconds (in the shared window at `sharedPresses`), and stop after `seconds`. */
interface Shot { slide: number; seconds: number; presses: readonly number[]; sharedPresses?: readonly number[] }
/** Which page → was last pressed in, and how many seconds ago. */
interface Press { page: number; ago: number }

const ROOT = resolve(import.meta.dirname, '..'), OUT = resolve(ROOT, 'docs'), SINGLE = resolve(ROOT, 'dist-artifact', 'deck.html');
const FPS = 10;   // the GIFs run at 10 frames a second; the deck at 60
// The demo: slide 2 waits, plays to its first hold, then its second, then its end, then slide 3 starts.
const DEMO: Shot = { slide: 2, seconds: 22.6, presses: [1.0, 10.6, 16.3, 19.0] };
// The two windows: slide 2, stopped at its second hold, with the race still running.
const PAIR: Shot = { slide: 2, seconds: 14.5, presses: [0.5, 9.0] };
// The two windows in step: the demo again, with the third press made in the shared window.
const SYNC: Shot = { slide: 2, seconds: 22.6, presses: [1.0, 10.6, 19.0], sharedPresses: [16.3] };

const PICTURES = ['two-windows.png', 'two-windows.gif', 'script-page.png', 'demo.gif'] as const;
const args = parseArgs({ options: { video: { type: 'string' } }, allowPositionals: true });
const unknown = args.positionals.filter(name => !PICTURES.some(p => p === name));
if (unknown.length) throw new Error(`No picture called ${unknown.join(', ')}. The pictures are ${PICTURES.join(', ')}.`);
const want = (name: (typeof PICTURES)[number]): boolean => args.positionals.length === 0 || args.positionals.includes(name);
const video = args.values.video === undefined ? null : resolve(args.values.video);

/** Runs in every page before its own code: time only moves when __step says so. */
function stepTime(): void {
  let now = 0;
  let queue: FrameRequestCallback[] = [];
  const born = new WeakMap<Animation, number>();
  performance.now = () => now;
  window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
  // Smooth scrolls glide on this clock too: scroll at once to learn where to, then ease there frame by frame.
  interface Glide { box: Element; from: number; to: number; t0: number }
  let glides: Glide[] = [];
  const scrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions): void {
    const boxes: Element[] = [];
    for (let el = this.parentElement; el; el = el.parentElement) boxes.push(el);
    const before = boxes.map(b => b.scrollTop);
    scrollIntoView.call(this, typeof arg === 'object' ? { ...arg, behavior: 'instant' } : arg);
    if (typeof arg !== 'object' || arg.behavior !== 'smooth') return;
    boxes.forEach((box, i) => {
      const from = before[i] ?? box.scrollTop, to = box.scrollTop;
      if (from === to) return;
      box.scrollTop = from;
      glides = [...glides.filter(g => g.box !== box), { box, from, to, t0: now }];
    });
  };
  const glide = (): void => {
    for (const g of glides) { const k = Math.min(1, (now - g.t0) / 450); g.box.scrollTop = g.from + (g.to - g.from) * k * k * (3 - 2 * k); }
    glides = glides.filter(g => now - g.t0 < 450);
  };
  window.__step = frames => {
    for (let i = 0; i < frames; i++) {
      now += 1000 / 60;
      const run = queue; queue = [];
      for (const cb of run) cb(now);
      glide();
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

/** Play a shot at `fps` frames a second, pressing → at its times, and call each() after every frame. */
async function play(shot: Shot, pages: readonly [Page, ...Page[]], fps: number, each?: (last: Press) => Promise<void>): Promise<void> {
  const frames = Math.round(shot.seconds * fps);
  const due = (times: readonly number[], t: number): boolean => times.some(p => Math.abs(p - t) < 1 / fps / 2);
  let page = 0, at = -Infinity;
  for (let i = 0; i < frames; i++) {
    const t = i / fps;
    if (due(shot.presses, t)) { await press(pages[0]); page = 0; at = t; }
    const other = pages[1];
    if (other && due(shot.sharedPresses ?? [], t)) { await press(other); page = 1; at = t; }
    await advance(pages, 60 / fps);
    if (each) await each({ page, ago: t - at });
  }
}

/** A "→ next" keycap in the corner of a page's stage, shown while → has just been pressed. */
async function addKeycap(page: Page): Promise<void> {
  await page.addStyleTag({ content: `
    #keycap { position: absolute; right: 18px; bottom: 18px; z-index: 99; display: flex; align-items: center; gap: 10px; padding: 7px 15px 7px 7px; border-radius: 10px; background: #0f1a13; color: #fff; font: 500 16px/1 Archivo, system-ui, sans-serif; visibility: hidden; }
    #keycap.on { visibility: visible; }
    #keycap kbd { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 7px; background: #fff; color: #0f1a13; font: 600 20px/1 system-ui, sans-serif; box-shadow: inset 0 -3px 0 #c2cabb; }` });
  await page.evaluate(() => document.getElementById('frame')?.insertAdjacentHTML('beforeend', '<div id="keycap" aria-hidden="true"><kbd>→</kbd>next</div>'));
}
const showKeycap = (page: Page, on: boolean): Promise<void> => page.evaluate(v => { document.getElementById('keycap')?.classList.toggle('on', v); }, on);

/** Page screenshots in window frames on a plain desk, as one PNG. */
async function desk(browser: Browser, windows: readonly { title: string; png: Buffer }[]): Promise<{ png: Buffer; holes: Rect[] }> {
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
  const png = await page.locator('.desk').screenshot();
  // Where each screenshot sits in the picture, for copying later frames into it.
  const holes = await page.evaluate(() => {
    const d = document.querySelector('.desk')?.getBoundingClientRect();
    return [...document.images].map(i => {
      const r = i.getBoundingClientRect();
      return { x: Math.round(r.left - (d?.left ?? 0)), y: Math.round(r.top - (d?.top ?? 0)), width: Math.round(r.width), height: Math.round(r.height) };
    });
  });
  await page.close();
  return { png, holes };
}

/** Copy a page's screenshot into its window on the desk, keeping the window's rounded bottom corners. */
function blit(board: PNG, hole: Rect, shot: PNG, radius: number): void {
  const w = Math.min(hole.width, shot.width), h = Math.min(hole.height, shot.height);
  for (let y = 0; y < h; y++) {
    const dy = y - (h - radius) + 0.5;
    const inset = dy > 0 ? Math.ceil(radius - Math.sqrt(Math.max(0, radius * radius - dy * dy))) : 0;
    shot.data.copy(board.data, ((hole.y + y) * board.width + hole.x + inset) * 4, (y * shot.width + inset) * 4, (y * shot.width + w - inset) * 4);
  }
}

/** Half the size, each pixel the average of four. */
function half(src: PNG): PNG {
  const width = src.width >> 1, height = src.height >> 1, out = new PNG({ width, height });
  const s = src.data, row = src.width * 4;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (2 * y * src.width + 2 * x) * 4, o = (y * width + x) * 4;
      for (let c = 0; c < 4; c++) out.data[o + c] = ((s[i + c] ?? 0) + (s[i + 4 + c] ?? 0) + (s[i + row + c] ?? 0) + (s[i + row + 4 + c] ?? 0) + 2) >> 2;
    }
  }
  return out;
}

/** An H.264 MP4 made by ffmpeg from raw frames. */
function mp4(path: string, size: Size, fps: number): { write(rgba: Buffer): Promise<void>; end(): Promise<void> } {
  const proc = spawn('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${size.width}x${size.height}`, '-framerate', String(fps), '-i', '-',
    '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise<void>((ok, fail) => {
    proc.on('error', fail);
    proc.on('close', code => { if (code === 0) ok(); else fail(new Error(`ffmpeg stopped with code ${String(code)}.`)); });
  });
  closed.catch(() => undefined);   // reported by end()
  return {
    // Resolves once ffmpeg has the frame, so the caller can draw the next one into the same buffer.
    write: rgba => new Promise((ok, fail) => { proc.stdin.write(rgba, e => { if (e) fail(e); else ok(); }); }),
    end: () => { proc.stdin.end(); return closed; },
  };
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
  if (want('two-windows.png')) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await context.addInitScript(stepTime);
    const { speaker, shared } = await openDeck(context, base, PAIR.slide, { width: 960, height: 540 });
    await play(PAIR, [speaker, shared], FPS);
    await advance([speaker, shared], 2);
    const { png } = await desk(browser, [{ title: await speaker.title(), png: await speaker.screenshot() }, { title: await shared.title(), png: await shared.screenshot() }]);
    writeFileSync(resolve(OUT, 'two-windows.png'), png);
    await context.close();
    console.log('docs/two-windows.png');
  }
  // 2. The script page.
  if (want('script-page.png')) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await page.goto(`${base}script/`);
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { polling: 100 });
    await page.waitForTimeout(1500);
    writeFileSync(resolve(OUT, 'script-page.png'), (await desk(browser, [{ title: await page.title(), png: await page.screenshot() }])).png);
    await page.close();
    console.log('docs/script-page.png');
  }
  // 3. The demo: the single-file deck, cropped to the stage and its controls, with a keycap on the stage
  //    whenever → is pressed.
  if (want('demo.gif')) {
    if (!existsSync(SINGLE)) throw new Error('dist-artifact/deck.html is missing: run pnpm build first.');
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
    await context.addInitScript(stepTime);
    const page = await context.newPage();
    await page.goto(`${pathToFileURL(SINGLE).href}#s${DEMO.slide}`);
    await ready(page);
    await addKeycap(page);
    const box = await page.evaluate(() => {
      const a = document.getElementById('frame')?.getBoundingClientRect(), b = document.getElementById('ctl')?.getBoundingClientRect();
      return a && b ? { x: a.left, y: a.top, right: Math.max(a.right, b.right), bottom: b.bottom } : null;
    });
    if (!box) throw new Error('The deck has no #frame or #ctl.');
    const pad = 12;
    const clip = { x: Math.max(0, Math.floor(box.x - pad)), y: Math.max(0, Math.floor(box.y - pad)), width: Math.ceil(box.right - box.x + 2 * pad), height: Math.ceil(box.bottom - box.y + 2 * pad) };
    const frames: Buffer[] = [];
    await play(DEMO, [page], FPS, async last => {
      await showKeycap(page, last.ago < 0.7);
      frames.push(await page.screenshot({ clip }));
    });
    await context.close();
    const gif = encodeGif(frames, { width: clip.width, height: clip.height });
    writeFileSync(resolve(OUT, 'demo.gif'), gif);
    console.log(`docs/demo.gif: ${frames.length} frames, ${clip.width} by ${clip.height}, ${(gif.length / 1e6).toFixed(1)} MB`);
  }
  // 4. The two windows playing in step, composed onto the desk frame by frame, with a keycap on whichever
  //    window → was pressed in. The GIF is at half size, 10 frames a second; the MP4 is full size, 30.
  if (want('two-windows.gif')) {
    const fps = video ? 30 : FPS;
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await context.addInitScript(stepTime);
    const { speaker, shared } = await openDeck(context, base, SYNC.slide, { width: 960, height: 540 });
    const pages = [speaker, shared] as const;
    for (const p of pages) await addKeycap(p);
    await advance(pages, 2);
    const [a, b] = await Promise.all([speaker.screenshot(), shared.screenshot()]);
    const layout = await desk(browser, [{ title: await speaker.title(), png: a }, { title: await shared.title(), png: b }]);
    const board = PNG.sync.read(layout.png);
    const size = { width: board.width, height: board.height };
    const film = video ? mp4(video, size, fps) : null;
    const frames: Buffer[] = [];
    let n = 0;
    await play(SYNC, pages, fps, async last => {
      for (const [i, p] of pages.entries()) await showKeycap(p, last.page === i && last.ago < 0.7);
      const shots = await Promise.all(pages.map(p => p.screenshot()));
      shots.forEach((shot, i) => { const hole = layout.holes[i]; if (hole) blit(board, hole, PNG.sync.read(shot), 10); });
      if (film) await film.write(board.data);
      if (n++ % (fps / FPS) === 0) frames.push(PNG.sync.write(half(board)));
    });
    await context.close();
    if (film) { await film.end(); console.log(`${video}: ${n} frames, ${size.width} by ${size.height}`); }
    const gif = encodeGif(frames, { width: board.width >> 1, height: board.height >> 1 });
    writeFileSync(resolve(OUT, 'two-windows.gif'), gif);
    console.log(`docs/two-windows.gif: ${frames.length} frames, ${board.width >> 1} by ${board.height >> 1}, ${(gif.length / 1e6).toFixed(1)} MB`);
  }
} finally {
  await browser.close();
  await server.close();
}
