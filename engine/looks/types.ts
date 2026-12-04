import type { THREE } from '../core';

/** Draws a scene with a camera through one renderer. */
export type Pass = (r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) => void;

/** How the 3D scene is drawn. The page around it, and every word, is always crisp HTML. */
export interface Look {
  /** Stage pixels per rendered pixel: 3 renders at a third of the size, for chunky pixels. */
  readonly px: number;
  /** Antialiased and full resolution, rather than pixelated. */
  readonly smooth: boolean;
  /** A pass for one renderer at rw by rh. Called once per renderer. */
  pass(rw: number, rh: number): Pass;
}
