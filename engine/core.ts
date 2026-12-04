// The stage, and the small helpers every slide uses.
import * as THREE from 'three';
export { THREE };
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V3 = THREE.Vector3;
export type V3 = THREE.Vector3;
/** A point or a size in scene units: [x, y, z]. */
export type Vec3 = readonly [number, number, number];

export const W = 1600, H = 900;                     // the stage, in CSS pixels, before it's scaled to fit
export const reduce: boolean = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** solo: one page on its own (the artifact). presenter: the speaker's view (/). present: the shared window (/present). */
export type Mode = 'solo' | 'presenter' | 'present';
const modeAttr = document.documentElement.dataset['mode'];
export const MODE: Mode = modeAttr === 'presenter' || modeAttr === 'present' ? modeAttr : 'solo';

/** The element with this id, checked to be of type. Throws if it's missing, so a typo fails loudly. */
export function $(id: string): HTMLElement;
export function $<E extends HTMLElement>(id: string, type: new () => E): E;
export function $(id: string, type: new () => HTMLElement = HTMLElement): HTMLElement {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(el ? `#${id} is not a ${type.name}.` : `No element #${id}.`);
  return el;
}
/** The first element under root matching sel, checked to be of type. Throws if there's none. */
export function find(root: ParentNode, sel: string): HTMLElement;
export function find<E extends Element>(root: ParentNode, sel: string, type: new () => E): E;
export function find(root: ParentNode, sel: string, type: new () => Element = HTMLElement): Element {
  const el = root.querySelector(sel);
  if (!(el instanceof type)) throw new Error(el ? `${sel} is not a ${type.name}.` : `Nothing matches ${sel}.`);
  return el;
}
/** Every HTML element under root matching sel. */
export const findAll = (root: ParentNode, sel: string): HTMLElement[] =>
  [...root.querySelectorAll(sel)].filter((e): e is HTMLElement => e instanceof HTMLElement);

export const esc = (s: string | number): string => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const ease = (x: number): number => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
/** An overshooting pop, 0 to 1: things that grow out of the floor. */
export const backOut = (x: number): number => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
/** A hop: up and back down over 0.55 s, for x seconds since it started. */
export const hopAt = (x: number): number => x >= 0 && x < 0.55 ? Math.sin(x / 0.55 * Math.PI) * 0.45 : 0;
/** A blinking text cursor. */
export const CUR = '<span class="cur"></span>';

export const ICON = {
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="#0f1a13" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
} as const;

/** The playhead of the slide on screen, in seconds. The runtime owns it; slides read it with playhead(). */
export const state: { t: number } = { t: 0 };
export const playhead = (): number => state.t;

/** A geometry's bounding box, computed if it hasn't been. */
export function bbox(geo: THREE.BufferGeometry): THREE.Box3 {
  if (!geo.boundingBox) geo.computeBoundingBox();
  if (!geo.boundingBox) throw new Error('No bounding box.');
  return geo.boundingBox;
}
/** How many indices an indexed geometry draws, for setDrawRange. */
export function indexCount(geo: THREE.BufferGeometry): number {
  if (!geo.index) throw new Error('Geometry has no index.');
  return geo.index.count;
}
