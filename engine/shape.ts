// An SVG path (M, L, Q, C and Z only, absolute, drawn in a 100 by 100 box) as a three.js Shape,
// centred on the box's middle and scaled by U, so 100 units become 1.75 scene units.
import { THREE } from './core';

export const U = 0.0175;

export function shapeFromPath(d: string): THREE.Shape {
  const s = new THREE.Shape(), tok = d.match(/[MCLQZ]|-?\d*\.?\d+/g) ?? [];
  let i = 0, cmd = '';
  const num = (): number => { const v = tok[i++]; if (v === undefined) throw new Error(`Path ends early: ${d}`); return parseFloat(v); };
  const P = (): [number, number] => { const x = num(), y = num(); return [(x - 50) * U, (50 - y) * U]; };
  while (i < tok.length) {
    const head = tok[i];
    if (head !== undefined && /[MCLQZ]/.test(head)) { cmd = head; i++; }
    if (cmd === 'M') s.moveTo(...P());
    else if (cmd === 'L') s.lineTo(...P());
    else if (cmd === 'Q') { const a = P(), b = P(); s.quadraticCurveTo(...a, ...b); }
    else if (cmd === 'C') { const a = P(), b = P(), c = P(); s.bezierCurveTo(...a, ...b, ...c); }
    else if (cmd === 'Z') s.closePath();
    else throw new Error(`Unsupported path command "${cmd}" in ${d}`);
  }
  return s;
}
