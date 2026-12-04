// A generic robot agent: a box head with a screen face, an antenna, arms that lift, and wheels.
import { THREE, RoundedBoxGeometry, reduce, type Vec3 } from '../core';
import { mesh, lam, basic } from '../scene';
import { C } from '../theme';

export type Mood = 'idle' | 'happy' | 'sad' | 'wide';

export interface RobotPose {
  clock: number;
  mood: Mood;
  /** 0 to 1: arms up. */
  lift: number;
  hop: number;
  /** A sideways tilt, in radians, for a slump. */
  lean: number;
}

export interface Robot {
  readonly g: THREE.Group;
  readonly body: THREE.Group;
  pose(p: RobotPose): void;
}

// Eye scale x, eye scale y, eye tilt, mouth width, mouth lift, for each mood.
const FACE: Record<Mood, readonly [number, number, number, number, number]> = {
  idle: [1, 1, 0, 0.16, 0], happy: [1.5, 0.3, 0, 0.26, 0.02], sad: [1, 0.85, 0.45, 0.1, -0.03], wide: [1.3, 1.35, 0, 0.08, -0.01],
};

export function robot(scene: THREE.Scene, pos: Vec3): Robot {
  const g = new THREE.Group(); g.position.set(...pos); scene.add(g);
  const body = new THREE.Group(); g.add(body);
  const shell = lam(C.soft), dark = lam(C.dark), glow = basic(C.mint);
  for (const x of [-0.24, 0.24]) { const w = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 16), dark, g, [x, 0.17, 0]); w.rotation.z = Math.PI / 2; }
  mesh(new RoundedBoxGeometry(0.72, 0.7, 0.56, 3, 0.1), shell, body, [0, 0.62, 0]);
  mesh(new THREE.BoxGeometry(0.3, 0.16, 0.02), lam(C.stone), body, [0, 0.66, 0.29]);
  const head = new THREE.Group(); head.position.set(0, 1.27, 0); body.add(head);
  mesh(new RoundedBoxGeometry(0.86, 0.6, 0.62, 3, 0.12), shell, head, [0, 0, 0]);
  mesh(new THREE.PlaneGeometry(0.66, 0.4), dark, head, [0, 0, 0.312]);
  const eyes = [-0.13, 0.13].map(x => { const e = mesh(new THREE.BoxGeometry(0.09, 0.13, 0.02), glow, head, [x, 0.03, 0.32]); e.castShadow = false; return e; });
  const mouth = mesh(new THREE.BoxGeometry(0.16, 0.03, 0.02), glow, head, [0, -0.1, 0.32]); mouth.castShadow = false;
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), dark, head, [0, 0.42, 0]);
  const tip = mesh(new THREE.SphereGeometry(0.07, 12, 8), basic(C.bright), head, [0, 0.58, 0]); tip.castShadow = false;
  const arms = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.43, 0.88, 0); body.add(pivot);
    mesh(new RoundedBoxGeometry(0.13, 0.52, 0.13, 2, 0.05), shell, pivot, [0, -0.24, 0]);
    mesh(new THREE.SphereGeometry(0.09, 10, 8), dark, pivot, [0, -0.52, 0]);
    return pivot;
  });
  g.traverse(m => m.layers.enable(1));
  return {
    g, body,
    pose({ clock, mood, lift, hop, lean }) {
      body.position.y = hop + (reduce ? 0 : Math.sin(clock * 2.2) * 0.015);
      body.rotation.z = lean;
      arms.forEach(a => { a.rotation.x = -lift * 2.4; });
      const M = FACE[mood];
      const blink = !reduce && (clock % 4.3) < 0.12 && mood !== 'happy';
      eyes.forEach((e, i) => { e.scale.set(M[0], (blink ? 0.15 : 1) * M[1], 1); e.rotation.z = (i ? -1 : 1) * M[2]; e.position.y = 0.03 + (mood === 'sad' ? -0.03 : 0); });
      mouth.scale.x = M[3] / 0.16; mouth.position.y = -0.1 + M[4];
      tip.material.color.set(mood === 'sad' ? C.muted : C.bright);
      g.updateMatrixWorld();
    },
  };
}
