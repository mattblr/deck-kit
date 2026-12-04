// A computer: a CRT monitor on a case whose drive bays are labelled, with an LED each. The monitor's
// screen and the case's front panel are HTML pinned onto the model, so the log and the labels stay crisp.
import { THREE, RoundedBoxGeometry, esc, findAll, type Vec3 } from '../core';
import { mesh, lam, basic } from '../scene';
import { warp, quad } from '../pin';
import { C } from '../theme';

/** A drive bay's label. more: dimmed, for an "and more". */
export type Bay = string | { label: string; more?: boolean };

export interface ComputerOptions {
  /** Up to six bays, top to bottom. */
  bays: readonly Bay[];
  /** HTML for the left of the front panel, such as a wordmark. */
  mark?: string;
}

export interface Computer {
  readonly rig: THREE.Group;
  /** The bays' meshes, for picking; each has userData.bay = its index. */
  readonly bays: readonly THREE.Mesh[];
  readonly screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  /** Set the monitor's HTML (only touches the page when it changes). */
  setCrt(html: string): void;
  /** on(i): the bay is lit. hot(i): its label is bright. blinkOff(i): its LED is off for a blink. */
  setBays(on: (i: number) => boolean, hot: (i: number) => boolean, blinkOff: (i: number) => boolean): void;
  pin(cam: THREE.Camera): void;
}

export function computer(scene: THREE.Scene, layer: HTMLElement, pos: Vec3, rotY: number, { bays: labels, mark = '' }: ComputerOptions): Computer {
  if (labels.length > 6) throw new Error('A computer has room for six bays.');
  const BAYS = labels.map(b => typeof b === 'string' ? { label: b, more: false } : { label: b.label, more: b.more ?? false });
  const rig = new THREE.Group(); rig.position.set(...pos); rig.rotation.y = rotY; scene.add(rig);
  const CASE = { w: 3.7, h: 1.28, d: 2.7 };
  mesh(new RoundedBoxGeometry(CASE.w, CASE.h, CASE.d, 2, 0.07), lam(C.accent), rig, [0, CASE.h / 2, 0]);
  const faceZ = CASE.d / 2 + 0.002, faceW = CASE.w - 0.16, faceH = CASE.h - 0.16;
  mesh(new THREE.PlaneGeometry(faceW, faceH), lam(C.dark), rig, [0, CASE.h / 2, faceZ]);
  const fx = (u: number): number => -faceW / 2 + u * faceW, fy = (v: number): number => CASE.h / 2 + faceH / 2 - v * faceH;
  const BAY = { u0: 0.47, u1: 0.93, h: 0.108, v0: 0.135, dv: 0.146 };
  const bays: THREE.Mesh[] = [], leds: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>[] = [], ledOff = basic(C.deep), ledOn = basic(C.bright);
  BAYS.forEach((_, i) => {
    const vc = BAY.v0 + i * BAY.dv;
    const b = mesh(new THREE.BoxGeometry((BAY.u1 - BAY.u0) * faceW, BAY.h * faceH, 0.05), lam(C.ink), rig, [fx((BAY.u0 + BAY.u1) / 2), fy(vc), faceZ - 0.012]);
    b.userData['bay'] = i; bays.push(b);
    const l = mesh(new THREE.BoxGeometry(0.07, 0.07, 0.05), ledOff, rig, [fx(0.962), fy(vc), faceZ + 0.01]); l.castShadow = false; leds.push(l);
  });
  const MON = { w: 2.9, h: 2.25, d: 0.95 };
  const mon = new THREE.Group(); mon.position.set(-0.1, CASE.h + 0.02, 0.15); rig.add(mon);
  mesh(new RoundedBoxGeometry(MON.w, MON.h, MON.d, 3, 0.12), lam(C.soft), mon, [0, MON.h / 2 + 0.12, 0]);
  mesh(new THREE.BoxGeometry(1.2, 0.14, 0.9), lam(C.line), mon, [0, 0.07, -0.1]);
  const back = new THREE.CylinderGeometry(0.95, 1.5, 1.25, 4, 1); back.rotateY(Math.PI / 4); back.rotateX(-Math.PI / 2); back.scale(1, 0.8, 1);
  mesh(back, lam(C.soft2), mon, [0, MON.h / 2 + 0.12, -MON.d / 2 - 0.6]);
  const SCR = { w: 2.3, h: 1.725 }, scrY = MON.h / 2 + 0.17, scrZ = MON.d / 2 + 0.004;
  mesh(new THREE.PlaneGeometry(SCR.w + 0.12, SCR.h + 0.12), lam(C.stone), mon, [0, scrY, scrZ]);
  const screen = mesh(new THREE.PlaneGeometry(SCR.w, SCR.h), basic(C.dark), mon, [0, scrY, scrZ + 0.004]);
  const crt = document.createElement('div'); crt.className = 'ov crt'; layer.appendChild(crt);
  const front = document.createElement('div'); front.className = 'ov front'; layer.appendChild(front);
  const FH = Math.round(900 * faceH / faceW); front.style.height = `${FH}px`;
  front.innerHTML = `<div class="mark" style="top:${FH / 2 - 52}px">${mark}</div>` + BAYS.map((b, i) => `<div class="bay${b.more ? ' more' : ''}" style="top:${(BAY.v0 + i * BAY.dv - BAY.h / 2) * FH}px;height:${BAY.h * FH}px">${esc(b.label)}</div>`).join('');
  const bayEls = findAll(front, '.bay');
  let lastCrt = '';
  return {
    rig, bays, screen,
    setCrt(html) { if (html !== lastCrt) { crt.innerHTML = html; lastCrt = html; } },
    setBays(on, hot, blinkOff) {
      leds.forEach((l, i) => { l.material = on(i) && !blinkOff(i) ? ledOn : ledOff; });
      bayEls.forEach((b, i) => { b.classList.toggle('on', on(i)); b.classList.toggle('hot', hot(i)); });
    },
    pin(cam) {
      warp(crt, 600, 450, quad(cam, screen, SCR.w * 0.97, SCR.h * 0.97, 0, 0, 0.002));
      warp(front, 900, FH, quad(cam, rig, faceW, faceH, 0, CASE.h / 2, faceZ + 0.003));
    },
  };
}
