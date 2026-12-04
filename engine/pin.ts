// Crisp HTML on a 3D scene. warp() pins an element onto a face with a projective transform from four
// projected corners, so a phone's chat or a monitor's log is real HTML that sits exactly on the model.
import { THREE, V3, W, H, type Vec3 } from './core';

/** A 3x3 matrix, row by row. */
type M3 = readonly [number, number, number, number, number, number, number, number, number];
const adj = ([a, b, c, d, e, f, g, h, i]: M3): M3 => [e*i-f*h, c*h-b*i, b*f-c*e, f*g-d*i, a*i-c*g, c*d-a*f, d*h-e*g, b*g-a*h, a*e-b*d];
function mm([a0, a1, a2, a3, a4, a5, a6, a7, a8]: M3, [b0, b1, b2, b3, b4, b5, b6, b7, b8]: M3): M3 {
  return [a0*b0+a1*b3+a2*b6, a0*b1+a1*b4+a2*b7, a0*b2+a1*b5+a2*b8,
          a3*b0+a4*b3+a5*b6, a3*b1+a4*b4+a5*b7, a3*b2+a4*b5+a5*b8,
          a6*b0+a7*b3+a8*b6, a6*b1+a7*b4+a8*b7, a6*b2+a7*b5+a8*b8];
}
/** The matrix that maps the unit corners onto the quad's four corners. */
function basis(p: Quad): M3 {
  const m: M3 = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const [a, b, c, d, e, f, g, h, i] = adj(m), x = p[6], y = p[7];
  return mm(m, [a*x+b*y+c, 0, 0, 0, d*x+e*y+f, 0, 0, 0, g*x+h*y+i]);
}

/** A point on the stage, in CSS pixels. */
export type StagePoint = readonly [number, number];
/** Four stage corners, flat: top-left x, y, top-right x, y, bottom-left x, y, bottom-right x, y. */
export type Quad = readonly [number, number, number, number, number, number, number, number];

/** Pin el (w by h CSS pixels) onto the stage quad q. q = null hides it. */
export function warp(el: HTMLElement, w: number, h: number, q: Quad | null): void {
  if (!q) { el.style.visibility = 'hidden'; return; }
  const [a, b, c, d, e, f, g, k, n] = mm(basis(q), adj(basis([0, 0, w, 0, 0, h, w, h])));
  el.style.visibility = '';
  el.style.transform = `matrix3d(${a/n},${d/n},0,${g/n},${b/n},${e/n},0,${k/n},0,0,1,0,${c/n},${f/n},0,1)`;
}

/** Where a point in obj's space lands on the stage, or null if it's behind the camera. */
const _v = new V3();
export function toStage(cam: THREE.Camera, obj: THREE.Object3D, x: number, y: number, z: number): StagePoint | null {
  _v.set(x, y, z); obj.localToWorld(_v); _v.project(cam);
  return _v.z > 1 ? null : [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H];
}

/** The stage quad of a w by h rectangle centred at (cx, cy, z) in obj's space, for warp(). */
export function quad(cam: THREE.Camera, obj: THREE.Object3D, w: number, h: number, cx: number, cy: number, z: number): Quad | null {
  const a = toStage(cam, obj, cx - w/2, cy + h/2, z), b = toStage(cam, obj, cx + w/2, cy + h/2, z);
  const c = toStage(cam, obj, cx - w/2, cy - h/2, z), d = toStage(cam, obj, cx + w/2, cy - h/2, z);
  return a && b && c && d ? [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]] : null;
}

/** Where an element inside a pinned overlay sits, measured in the overlay's own layout. */
export function offsetIn(el: HTMLElement, root: HTMLElement): StagePoint {
  let x = el.offsetLeft + el.offsetWidth / 2, y = el.offsetTop + el.offsetHeight / 2, p = el.offsetParent;
  while (p instanceof HTMLElement && p !== root) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
  return [x, y];
}

/** Labels that float over the scene. tagger(layer) returns tag(html, cls), which adds one to the layer. */
export const tagger = (layer: HTMLElement) => (html: string, cls = 'tag plot'): HTMLDivElement => {
  // Hidden until placed, or it shows at the stage's corner on the first frame.
  const el = document.createElement('div'); el.className = cls; el.innerHTML = html; el.style.opacity = '0'; layer.appendChild(el); return el;
};
export type Place = (el: HTMLElement, p: Vec3, on: boolean, dy?: number) => void;
/** placer(cam, obj) returns place(el, [x, y, z], on, dy): it centres el over that point in obj's space,
    dy pixels above it, while on is true, and fades it out otherwise. */
export const placer = (cam: THREE.Camera, obj: THREE.Object3D): Place => (el, p, on, dy = 19) => {
  const s = on ? toStage(cam, obj, ...p) : null; el.style.opacity = s ? '1' : '0';
  if (s) el.style.transform = `translate(${s[0] - el.offsetWidth / 2}px, ${s[1] - dy}px)`;
};
