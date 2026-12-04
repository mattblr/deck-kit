// A character: any outline (an SVG path in a 100 by 100 box) extruded into a soft body, with two eyes that
// blink and follow the pointer, a mouth that smiles, breath, and two free paws that can tap keys. The Fóir
// example deck uses its Ormitar cast; give it your own mascot's outline and tone.
// It's drawn on layer 1 as well as 0, so by default it stands in front of pinned HTML screens.
import { THREE, V3, reduce, bbox, type Vec3 } from '../core';
import { mesh, basic } from '../scene';
import { U, shapeFromPath } from '../shape';
import type { Pointer } from '../types';

export interface CastMember {
  /** The outline: M, L, Q, C and Z, absolute, in a 100 by 100 box. */
  path: string;
  /** The body colour, and the colour of the eyes and mouth, as CSS hex. */
  toneHex: string;
  inkHex: string;
  /** Half the distance between the eyes, and their height, in box units. */
  eyeGap: number;
  eyeHeight: number;
  /** One breath, and the time between blinks, in milliseconds. phase offsets the blink so a crowd doesn't blink together. */
  breath: number;
  blink: number;
  phase: number;
}

export interface Pose {
  clock: number;
  /** Which way it faces, in radians about the vertical. */
  faceY: number;
  /** Bob and lean in, as if typing. */
  typing: boolean;
  /** Look down at a screen, rather than at the pointer. */
  attending: boolean;
  happy: boolean;
  /** Lift off the floor, in scene units. */
  hop: number;
  wink: boolean;
  ptr: Pointer;
}

export interface Character {
  readonly g: THREE.Group;
  readonly body: THREE.Group;
  /** Two vectors to write paw targets into, so nothing is allocated per frame. */
  readonly tmp: readonly [V3, V3];
  pose(p: Pose): void;
  /** Where paw i rests, in world space, written into out. */
  rest(i: 0 | 1, hop: number, out: V3): V3;
  movePaws(targets: readonly [V3, V3], dt: number): void;
  /** After a jump in time, the paws go straight to where they should be rather than gliding there. */
  jump(): void;
  /** Drawn with the rest of the scene, so a screen in front of it hides it. */
  behind(): void;
  show(v: boolean): void;
}

const BODY_D = 18 * U;

export function character(scene: THREE.Scene, who: CastMember, pos: Vec3, sc = 1): Character {
  const g = new THREE.Group(); g.position.set(...pos); g.scale.setScalar(sc); scene.add(g);
  const body = new THREE.Group(); g.add(body);
  const geo = new THREE.ExtrudeGeometry(shapeFromPath(who.path), { depth: BODY_D, bevelEnabled: true, bevelThickness: 9 * U, bevelSize: 7 * U, bevelSegments: 5, curveSegments: 40 });
  geo.translate(0, 0, -BODY_D / 2); geo.computeBoundingBox();
  const bottom = -bbox(geo).min.y + 0.01;
  const toneM = new THREE.MeshLambertMaterial({ color: new THREE.Color(who.toneHex) });
  mesh(geo, toneM, body); body.position.y = bottom;
  const inkM = basic(who.inkHex), FRONT = BODY_D / 2 + 9 * U + 0.002;
  const eyes = ([-1, 1] as const).map(sx => { const e = mesh(new THREE.SphereGeometry(1, 16, 12), inkM, body, [sx * who.eyeGap * U, U, FRONT]); e.scale.set(2.8 * U, who.eyeHeight * U, 1.2 * U); e.castShadow = false; return e; });
  const mouth = (q: readonly [number, number, number, number, number, number]): THREE.Mesh => {
    const c = new THREE.QuadraticBezierCurve3(new V3((q[0] - 50) * U, (50 - q[1]) * U, FRONT), new V3((q[2] - 50) * U, (50 - q[3]) * U, FRONT), new V3((q[4] - 50) * U, (50 - q[5]) * U, FRONT));
    const m = mesh(new THREE.TubeGeometry(c, 16, 0.95 * U, 6, false), inkM, body); m.castShadow = false; return m;
  };
  const mouths = { idle: mouth([46, 61, 50, 64, 54, 61]), happy: mouth([45, 60, 50, 67, 55, 60]) };
  const paws = [mesh(new THREE.SphereGeometry(5.6 * U * sc, 12, 10), toneM, scene), mesh(new THREE.SphereGeometry(5.6 * U * sc, 12, 10), toneM, scene)] as const;
  for (const o of [g, ...paws]) o.traverse(m => m.layers.enable(1));
  const pawPos = [new V3(), new V3()] as const, tmp = [new V3(), new V3()] as const;
  let snap = true;
  return {
    g, body, tmp,
    pose({ clock, faceY, typing, attending, happy, hop, wink, ptr }) {
      g.rotation.y = faceY;
      const breathe = reduce ? 0 : Math.sin(clock * 2 * Math.PI / (who.breath / 1000)) * 0.012;
      body.position.y = bottom + hop + (typing ? Math.abs(Math.sin(clock * 20)) * 0.025 : 0);
      body.rotation.x = typing ? 0.08 : 0;
      body.scale.set(1 - breathe, 1 + breathe, 1);
      mouths.idle.visible = !happy; mouths.happy.visible = happy;
      const blinkP = (clock * 1000 + who.phase + 20000) % who.blink;
      const lx = attending ? -1.6 : ptr.inside ? ptr.x * 1.4 : 0, ly = attending ? -0.6 : ptr.inside ? -ptr.y * 1.2 : 0;
      eyes.forEach((e, i) => {
        const shut = (!reduce && blinkP < 130) || (i === 0 && wink);
        e.scale.y = (shut ? 0.18 : 1) * who.eyeHeight * U;
        e.position.x = (i ? 1 : -1) * who.eyeGap * U + lx * U; e.position.y = (1 + ly) * U;
      });
      g.updateMatrixWorld();
    },
    rest(i, hop, out) { return g.localToWorld(out.set((i ? 1 : -1) * 22 * U, 0.12 + hop, 30 * U)); },
    movePaws(targets, dt) {
      paws.forEach((p, i) => { const pp = pawPos[i === 0 ? 0 : 1], tt = targets[i === 0 ? 0 : 1]; if (snap || reduce) pp.copy(tt); else pp.lerp(tt, Math.min(1, dt * 16)); p.position.copy(pp); });
      snap = false;
    },
    jump() { snap = true; },
    behind() { for (const o of [g, ...paws]) o.traverse(m => m.layers.disable(1)); },
    show(v) { g.visible = v; paws.forEach(p => { p.visible = v; }); },
  };
}
