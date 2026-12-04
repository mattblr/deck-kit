/* The deck runtime: builds the page, runs one playhead per slide, holds where the speaker talks, and keeps
   the speaker's window and the shared window in step. A deck calls startDeck() once (see decks/<name>/deck.ts).

   Every slide is worked out from its playhead alone (update and pin), so stepping, replaying and two
   windows showing the same frame are all exact. */
import { THREE, W, H, reduce, MODE, $, esc, hopAt, state } from './core';
import { DEPTH_ONLY, redrawWhenFontsLoad } from './face-text';
import { setTheme, type Theme } from './theme';
import { parseContent, type ImageRef, type SlideDef } from './content';
import type { Look } from './looks/types';
import type { Pointer, Slide } from './types';
import './engine.css';

const fmt = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export interface DeckOptions {
  /** The deck's content.json, as imported. It's checked against the schemas before anything is built. */
  content: unknown;
  /** One per slide, in order: slide n reads content.slides[n - 1]. */
  slides: readonly SlideDef[];
  /** dither({...}) or plain(), from engine/looks. */
  look: Look;
  /** Colours for the engine's props, and the font for painted words. */
  theme?: Theme;
  /** An SVG path drawn faintly behind every slide, in a 1600 by 900 box. */
  ground?: string;
  /** The deck's images: import.meta.glob('./images/*', { eager: true, import: 'default' }). */
  images?: Readonly<Record<string, string>>;
}

/** A slide on the page: the factory's slide, plus what the deck knows about it. */
interface Mounted extends Slide {
  num: number;
  id: string;
  title: string;
  say: string;
  secs: string;
  label: string;
  sceneLayer: HTMLDivElement;
  copyLayer: HTMLDivElement;
  startMark: boolean;
}

/** Drive the deck from a script or a headless check. */
export interface DeckHandle {
  /** How many slides there are. */
  count: number;
  /** Show slide n (from 1) at time x, paused. */
  show(n: number, x?: number): void;
  /** Move the playhead, paused. */
  seek(x: number): void;
}
declare global { interface Window { deck?: DeckHandle } }

type Cmd = 'toggle' | 'next' | 'back' | 'replay';
type SyncMessage =
  | { type: 'state'; cur: number; t: number; playing: boolean }
  | { type: 'hello' } | { type: 'here' }
  | { type: 'cmd'; cmd: Cmd };
const CMDS: readonly string[] = ['toggle', 'next', 'back', 'replay'];
const isCmd = (v: unknown): v is Cmd => typeof v === 'string' && CMDS.includes(v);
/** Messages from the other window are checked before they're trusted. */
function readSync(v: unknown): SyncMessage | null {
  if (typeof v !== 'object' || v === null || !('type' in v)) return null;
  if (v.type === 'hello' || v.type === 'here') return { type: v.type };
  if (v.type === 'cmd' && 'cmd' in v && isCmd(v.cmd)) return { type: 'cmd', cmd: v.cmd };
  if (v.type === 'state' && 'cur' in v && 't' in v && 'playing' in v && typeof v.cur === 'number' && typeof v.t === 'number' && typeof v.playing === 'boolean')
    return { type: 'state', cur: v.cur, t: v.t, playing: v.playing };
  return null;
}

export function startDeck({ content: raw, slides: defs, look, theme = {}, ground = '', images = {} }: DeckOptions): DeckHandle {
  const content = parseContent(raw);
  setTheme(theme);
  const deck = content.deck, target = deck.target;
  document.title = MODE === 'presenter' ? `${deck.title} · speaker view` : deck.title;
  if (content.slides.length !== defs.length) throw new Error(`content.json has ${content.slides.length} slides and the deck has ${defs.length}.`);
  const nums = defs.map((_, i) => i + 1);

  document.body.insertAdjacentHTML('afterbegin', `<div class="page">
  <div class="frame" id="frame">
    <div class="stage" id="stage">
      ${ground ? `<svg class="contours" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${esc(ground)}" vector-effect="non-scaling-stroke"/></svg>` : ''}
      <canvas class="gl" id="gl" role="img" aria-label=""></canvas>
      <canvas class="gl txt" id="gl3" aria-hidden="true"></canvas>
      ${nums.map(n => `<div class="layer" id="ov-${n}" hidden></div>`).join('')}
      <canvas class="gl" id="gl2" aria-hidden="true"></canvas>
      ${nums.map(n => `<div class="layer" id="copy-${n}" hidden></div>`).join('')}
      <p class="fallback" id="fallback" hidden>This scene needs WebGL. The words above carry the slide.</p>
    </div>
  </div>
  <div class="ctl" id="ctl" role="group" aria-label="Slide controls">
    <span id="tabs" style="display:contents"></span>
    <button type="button" id="b-play">Pause</button>
    <button type="button" class="ghost" id="b-back">Back</button>
    <button type="button" class="ghost" id="b-next">Next</button>
    <button type="button" class="ghost" id="b-replay">Replay</button>
    <div class="track" aria-hidden="true" id="track"><i id="prog"></i></div>
    <span class="keys">space · ← → · R</span>
  </div>
  <div class="speaker" id="speaker">
    <span class="clock" id="clock" title="Click to reset">0:00</span><span>of ${fmt(target)}</span>
    <button type="button" id="b-present">Open the shared window</button>
    <a href="script/" target="_blank" rel="noopener">Script</a>
    <span class="link" id="link-state">Shared window: not open</span>
  </div>
  <div class="fs-hint" id="fs-hint"><button type="button" id="fs-go">Full screen</button><button type="button" id="fs-x" aria-label="Dismiss">×</button></div>
  <section class="say" aria-label="What to say">
    <h2 id="say-h"></h2>
    <p id="say-p"></p>
    <span class="meta" id="say-t"></span>
    <p class="meta">→ moves on: it plays to the next pause, then to the next slide. Move the pointer to turn the scene.${deck.hint ? ' ' + esc(deck.hint) : ''}</p>
  </section>
</div>`);

  // The speaker's view keeps the stage, its controls and the clock in one column, the words in the other.
  if (MODE === 'presenter') { const left = document.createElement('div'); left.className = 'left'; $('frame').before(left); left.append($('frame'), $('ctl'), $('speaker')); }
  const stage = $('stage'), frame = $('frame');
  let K = 1;
  const fit = (): void => { K = frame.clientWidth / W; stage.style.transform = `scale(${K})`; };
  new ResizeObserver(fit).observe(frame); fit();

  /* WebGL: three renderers. A draws the scene, B draws only the cast (layer 1) above the pinned screens,
     and C is the full-resolution text pass for words painted on faces (layer 2). */
  const RW = Math.round(W / look.px), RH = Math.round(H / look.px);
  let rA: THREE.WebGLRenderer, rB: THREE.WebGLRenderer, rC: THREE.WebGLRenderer;
  try {
    rA = new THREE.WebGLRenderer({ canvas: $('gl', HTMLCanvasElement), alpha: true, antialias: look.smooth, powerPreference: 'low-power' });
    rB = new THREE.WebGLRenderer({ canvas: $('gl2', HTMLCanvasElement), alpha: true, antialias: look.smooth, powerPreference: 'low-power' });
    rC = new THREE.WebGLRenderer({ canvas: $('gl3', HTMLCanvasElement), alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (e) { $('fallback').hidden = false; throw e; }
  rC.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rC.setSize(W, H, false); rC.setClearColor(0x000000, 0); rC.autoClear = false;
  for (const r of [rA, rB]) { r.setPixelRatio(look.smooth ? Math.min(2, devicePixelRatio || 1) : 1); r.setSize(RW, RH, false); r.setClearColor(0x000000, 0); }
  if (look.smooth) for (const id of ['gl', 'gl2']) $(id).style.imageRendering = 'auto';
  rA.shadowMap.enabled = true; rA.shadowMap.type = THREE.BasicShadowMap;
  const passA = look.pass(RW, RH), passB = look.pass(RW, RH);

  /* The slides. Each gets its checked copy, its two layers and img(key) for its images. */
  const files = new Map(Object.entries(images).map(([k, v]) => [k.replace(/^.*\//, ''), v]));
  const SLIDES: Mounted[] = defs.map((def, i) => {
    const entry = content.slides[i], n = i + 1;
    if (!entry) throw new Error(`No content for slide ${n}.`);
    const sceneLayer = $(`ov-${n}`, HTMLDivElement), copyLayer = $(`copy-${n}`, HTMLDivElement);
    const img = (key: string): ImageRef => {
      const m = entry.images?.[key];
      if (!m) throw new Error(`content.json: slide "${entry.id}" has no image "${key}".`);
      return { ...m, src: files.get(m.src) ?? m.src };
    };
    const s = def.create({ copy: entry.copy, entry, deck, copyLayer, sceneLayer, img });
    return { ...s, num: n, id: entry.id, title: entry.title, say: entry.say, secs: `${entry.secs} s`, label: entry.label, sceneLayer, copyLayer, startMark: false };
  });
  redrawWhenFontsLoad();

  /* Navigation: → plays to the next hold, then the next slide. ← steps back a beat. */
  let cur = 0, playing = false, clock = 0, last = performance.now(), hopClickAt = -9, winkAt = -9;
  const S = (): Mounted => { const s = SLIDES[cur]; if (!s) throw new Error(`No slide ${cur + 1}.`); return s; };
  const playBtn = $('b-play', HTMLButtonElement);
  const setPlaying = (p: boolean): void => { playing = p && !reduce; playBtn.textContent = playing ? 'Pause' : 'Play'; };
  const tabs = $('tabs'), track = $('track');
  tabs.innerHTML = SLIDES.map((s, i) => `<button type="button" class="tab" data-i="${i}">${s.num} · ${esc(s.title)}</button>`).join('');
  tabs.addEventListener('click', e => { const b = e.target instanceof Element ? e.target.closest('.tab') : null; if (b instanceof HTMLElement) show(Number(b.dataset['i']), 0, true); });
  function show(i: number, at = 0, play = true): void {
    cur = Math.max(0, Math.min(SLIDES.length - 1, i));
    SLIDES.forEach((s, j) => { s.copyLayer.hidden = j !== cur; s.sceneLayer.hidden = j !== cur; });
    const s = S();
    state.t = reduce ? s.T.end : at; setPlaying(play && state.t < s.T.end);
    s.jump?.();
    $('gl').setAttribute('aria-label', s.label);
    $('say-h').textContent = `Slide ${s.num}`; renderSay(s); $('say-t').textContent = s.secs;
    [...tabs.children].forEach((b, j) => b.setAttribute('aria-current', j === cur ? 'true' : 'false'));
    track.querySelectorAll('b').forEach(b => b.remove());
    for (const h of s.holds) track.insertAdjacentHTML('beforeend', `<b style="left:${h / s.T.end * 100}%"></b>`);
    if (location.hash !== `#s${s.num}`) history.replaceState(null, '', `#s${s.num}`);
  }
  function next(): void {
    const s = S();
    if (state.t >= s.T.end - 0.01) { if (cur < SLIDES.length - 1) show(cur + 1); return; }
    if (!playing) { setPlaying(true); return; }
    state.t = s.beats.find(b => b > state.t + 0.05) ?? s.T.end; if (s.holds.includes(state.t) || state.t >= s.T.end) setPlaying(false);
  }
  function back(): void {
    const s = S();
    if (state.t < 0.3) { const prev = SLIDES[cur - 1]; if (prev) show(cur - 1, prev.T.end, false); return; }
    state.t = [...s.beats].reverse().find(b => b < state.t - 0.3) ?? 0; setPlaying(false);
  }
  const replay = (): void => { state.t = 0; S().jump?.(); setPlaying(true); };
  const toggle = (): void => { if (state.t >= S().T.end) { state.t = 0; setPlaying(true); } else setPlaying(!playing); };
  playBtn.onclick = toggle;
  $('b-replay').onclick = replay;
  $('b-next').onclick = next; $('b-back').onclick = back;
  const act = (cmd: Cmd): void => { ({ toggle, next, back, replay })[cmd](); };
  const keyCmd = (key: string): Cmd | null => key === ' ' ? 'toggle' : (key === 'ArrowRight' || key === 'PageDown') ? 'next' : (key === 'ArrowLeft' || key === 'PageUp') ? 'back' : (key === 'r' || key === 'R') ? 'replay' : null;
  addEventListener('keydown', e => {
    if (e.target instanceof Element && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    const cmd = keyCmd(e.key);
    if (!cmd) return;
    e.preventDefault();
    // The shared window never moves on its own: a key pressed there is passed to the speaker's window.
    if (MODE === 'present') send({ type: 'cmd', cmd }); else act(cmd);
  });
  addEventListener('hashchange', () => { if (MODE === 'present') return; const i = SLIDES.findIndex(s => `#s${s.num}` === location.hash); if (i >= 0 && i !== cur) show(i); });
  const handle: DeckHandle = {
    count: SLIDES.length,
    show: (n, x = 0) => show(SLIDES.findIndex(s => s.num === n), x, false),
    seek: x => { state.t = x; setPlaying(false); },
  };
  window.deck = handle;

  /* Pointer: the scene turns a little, the cast looks, things answer. */
  const ptr: Pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const stageXY = (e: PointerEvent): [number, number] => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / K, (e.clientY - r.top) / K]; };
  const pick = (e: PointerEvent, list: readonly THREE.Object3D[]): THREE.Intersection | undefined => {
    const [sx, sy] = stageXY(e); ndc.set(sx / W * 2 - 1, -(sy / H * 2 - 1)); ray.setFromCamera(ndc, S().cam); return ray.intersectObjects([...list], true)[0];
  };
  stage.addEventListener('pointermove', e => {
    const [sx, sy] = stageXY(e); ptr.tx = sx / W * 2 - 1; ptr.ty = sy / H * 2 - 1; ptr.inside = true;
    const s = S(); const hot = (s.hover ? s.hover(e, pick) : false) || !!pick(e, s.pickable?.() ?? []);
    stage.style.cursor = hot ? 'pointer' : '';
  });
  stage.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; ptr.inside = false; S().leave?.(); });
  stage.addEventListener('click', e => { if (pick(e, S().pickable?.() ?? [])) { hopClickAt = clock; winkAt = clock; } });

  /* One frame. */
  const prog = $('prog');
  function frameAt(now: number): void {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; clock += dt;
    const s = S();
    if (playing) {
      const nt = state.t + dt, h = s.holds.find(x => state.t < x && nt >= x);
      if (h !== undefined) { state.t = h; setPlaying(false); } else if (nt >= s.T.end) { state.t = s.T.end; setPlaying(false); } else state.t = nt;
    }
    prog.style.width = `${state.t / s.T.end * 100}%`;
    if (!reduce) { ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06; }
    s.update({ t: state.t, dt, clock, ptr, hopClick: hopAt(clock - hopClickAt) * 0.9, wink: clock - winkAt < 0.9 });
    s.scene.updateMatrixWorld();
    s.cam.layers.set(0); passA(rA, s.scene, s.cam);
    s.cam.layers.set(1); passB(rB, s.scene, s.cam);
    s.cam.layers.set(0);
    rC.clear();
    if (s.text) {
      s.scene.overrideMaterial = DEPTH_ONLY; rC.render(s.scene, s.cam); s.scene.overrideMaterial = null;
      s.cam.layers.set(2); rC.render(s.scene, s.cam); s.cam.layers.set(0);
    }
    s.pin();
    sayTick(); tickSpeaker(now);
    requestAnimationFrame(frameAt);
  }

  /* Two windows of one browser, kept in step over a BroadcastChannel (no server). The speaker's window
     (presenter) is the only one that decides; it sends where it is ten times a second. The shared window
     (present) follows, and passes any key pressed in it back. */
  let send: (m: SyncMessage) => void = () => {};
  function onSync(m: SyncMessage | null): void {
    if (!m) return;
    if (MODE === 'present' && m.type === 'state') {
      if (m.cur !== cur) show(m.cur, m.t, m.playing);
      else { if (!m.playing || Math.abs(state.t - m.t) > 0.12) state.t = m.t; if (m.playing !== playing) setPlaying(m.playing); }
    }
    if (MODE === 'presenter') {
      if (m.type === 'hello' || m.type === 'here') { seenAt = performance.now(); if (m.type === 'hello') sendState(); }
      if (m.type === 'cmd') act(m.cmd);
    }
  }
  const channel = `deck:${deck.id}`;
  if (MODE !== 'solo') {
    if ('BroadcastChannel' in window) { const ch = new BroadcastChannel(channel); ch.onmessage = e => onSync(readSync(e.data)); send = m => ch.postMessage(m); }
    else {
      addEventListener('storage', e => { if (e.key === channel && e.newValue) try { onSync(readSync(JSON.parse(e.newValue))); } catch { /* not ours */ } });
      send = m => { try { localStorage.setItem(channel, JSON.stringify({ ...m, n: Math.random() })); } catch { /* storage off */ } };
    }
  }
  const sendState = (): void => send({ type: 'state', cur, t: state.t, playing });
  let sentAt = 0, seenAt = -1e9, t0: number | null = null, shownSec = -1, linkOn: boolean | null = null, hereAt = 0;
  function tickSpeaker(now: number): void {
    if (MODE === 'presenter') {
      if (now - sentAt > 100) { sentAt = now; sendState(); }
      if (playing && t0 === null) t0 = now;
      const sec = t0 === null ? 0 : Math.floor((now - t0) / 1000);
      if (sec !== shownSec) { shownSec = sec; const c = $('clock'); c.textContent = fmt(sec); c.classList.toggle('over', sec >= target); }
      const on = now - seenAt < 2500;
      if (on !== linkOn) { linkOn = on; const l = $('link-state'); l.textContent = on ? 'Shared window: in step' : 'Shared window: not open'; l.classList.toggle('on', on); }
    } else if (MODE === 'present' && now - hereAt > 1000) { hereAt = now; send({ type: 'here' }); }
  }
  if (MODE === 'presenter') {
    $('clock').onclick = () => { t0 = null; shownSec = -1; };
    $('b-present').onclick = () => { window.open('present/', 'deck-present', 'width=1280,height=760'); };
  }
  if (MODE === 'present') {
    // Full screen only from its own button: a stray click on the shared window must never change it
    // mid-call. × dismisses the hint for good (remembered here only); it also fades by itself.
    const hint = $('fs-hint'), key = `${channel}:fs-hint`;
    const hide = (): void => { hint.classList.add('gone'); try { localStorage.setItem(key, 'off'); } catch { /* storage off */ } };
    try { if (localStorage.getItem(key) === 'off') hint.classList.add('gone'); } catch { /* storage off */ }
    $('fs-go').onclick = () => { document.documentElement.requestFullscreen().catch(() => {}); hide(); };
    $('fs-x').onclick = hide;
    setTimeout(() => hint.classList.add('gone'), 8000);
    let idle: number | undefined;
    addEventListener('mousemove', () => { document.documentElement.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.documentElement.classList.add('idle'), 2000); });
  }

  /* The words, split at each [Press →]: what has been said is faint, the part to say now is ink, and the
     next press lights green once the scene has stopped and is waiting for it. */
  const PRESS = /\[Press → [^\]]*\]/g;
  let saySegs: HTMLElement[] = [], sayMarks: HTMLElement[] = [], sayKey = '';
  const sayP = $('say-p');
  function renderSay(s: Mounted): void {
    const marks = s.say.match(PRESS) ?? [], parts = s.say.split(PRESS);
    sayP.innerHTML = parts.map((p, i) => `<span class="seg">${esc(p.trim())}</span>` + (i < marks.length ? ` <span class="press" title="${esc((marks[i] ?? '').slice(1, -1))}">→</span> ` : '')).join('');
    saySegs = [...sayP.querySelectorAll('.seg')].filter((e): e is HTMLElement => e instanceof HTMLElement);
    sayMarks = [...sayP.querySelectorAll('.press')].filter((e): e is HTMLElement => e instanceof HTMLElement);
    sayKey = '';
    s.startMark = /^\s*\[Press → to start/.test(s.say);
  }
  function sayTick(): void {
    const s = S(); if (!saySegs.length) return;
    const seg = Math.min(saySegs.length - 1, s.holds.filter(h => state.t >= h - 0.01).length + (s.startMark && (state.t > 0 || playing) ? 1 : 0));
    const key = `${seg}${playing ? 'p' : 'r'}`;
    if (key === sayKey) return; sayKey = key;
    saySegs.forEach((el, i) => { el.className = 'seg' + (i < seg ? ' done' : i > seg ? ' later' : ''); });
    sayMarks.forEach((el, i) => { el.className = 'press' + (i === seg ? ' next' + (playing ? '' : ' ready') : ''); });
    if (MODE === 'presenter') saySegs[seg]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  const start = MODE === 'present' ? 0 : SLIDES.findIndex(s => `#s${s.num}` === location.hash);
  show(start >= 0 ? start : 0, 0, false);   // wait on the first frame after load; → starts it
  if (MODE === 'present') send({ type: 'hello' });
  requestAnimationFrame(frameAt);
  return handle;
}
