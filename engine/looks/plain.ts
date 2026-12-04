// The plain look: the scene renders straight to the canvas at full resolution, antialiased.
// Use it when the deck's brand wants smooth 3D rather than pixels.
import type { Look } from './types';

export function plain(): Look {
  return {
    px: 1, smooth: true,
    pass() { return (r, scene, cam) => { r.setRenderTarget(null); r.render(scene, cam); }; },
  };
}
