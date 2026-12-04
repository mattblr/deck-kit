// Words painted on a face. They live on layer 2, which only the text pass draws: first every shape's depth
// with no colour, then the words against it. So the words stay crisp, and a block in front hides exactly
// the part of them it covers, as paint on a real block would be. A slide that uses this sets text: true.
import { THREE } from './core';
import { C, FONT, css } from './theme';

export const DEPTH_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false });
const TEXT_PX = 320, draws: Array<() => void> = [];

/** Paint text onto a w by h plane at z in parent's space (centred, one line, sized to fit). */
export function faceText(parent: THREE.Object3D, text: string, w: number, h: number, z: number): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const cw = Math.round(w * TEXT_PX), ch = Math.round(h * TEXT_PX);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d');
  if (!g) throw new Error('No 2D canvas.');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = (): void => {
    const fs = Math.min(ch * 0.47, cw / (text.length * 0.62 + 0.9));
    g.clearRect(0, 0, cw, ch); g.font = `500 ${fs}px ${FONT.mono}`;
    g.fillStyle = css(C.ink); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cw / 2, ch / 2 + fs * 0.04);
    tex.needsUpdate = true;
  };
  draw(); draws.push(draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.position.z = z; m.layers.set(2); parent.add(m); return m;
}

/** Redraw once the font has loaded, so the words are never left in a fallback face. */
export function redrawWhenFontsLoad(): void {
  document.fonts.load(`500 40px ${FONT.mono.split(',')[0]}`).then(() => draws.forEach(d => d())).catch(() => {});
}
