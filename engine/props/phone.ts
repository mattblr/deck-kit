// A big phone on a stand, with a chat pinned to its screen: a header, a thread, a composer and a keyboard.
// drive() types a message into it with a character's paws, key by key.
import { THREE, RoundedBoxGeometry, esc, find, findAll, CUR, ICON, type V3, type Vec3 } from '../core';
import { mesh, lam, basic } from '../scene';
import { warp, quad, offsetIn } from '../pin';
import { C } from '../theme';
import type { Character } from './character';

const PH = { w: 1.78, h: 3.5, d: 0.16, tilt: -0.07, y: 0.16 }, PSC = { w: 1.6, h: 3.2 }, pscZ = PH.d / 2 + 0.003, CW = 390, CH = 780;
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export interface PhoneOptions {
  /** The chat app's name, in the header. */
  title: string;
  /** The chat app's mark, as SVG markup. */
  icon?: string;
  /** A "connected" chip in the header. */
  pill?: string;
  /** More HTML inside the screen, such as an app that slides in over the chat. */
  extra?: string;
}

export interface Typing {
  text: string;
  /** When typing starts, and characters per second. */
  t0: number;
  cps: number;
  /** When the message is sent: the box empties and the keyboard drops away. */
  send: number;
  placeholder: string;
  /** Press an element on the screen at time t with the right paw, instead of typing. */
  tap?: { t: number; el: () => HTMLElement | null } | undefined;
  t: number;
  dt: number;
  hop: number;
}

export interface Phone {
  readonly ph: THREE.Group;
  readonly phb: THREE.Group;
  readonly el: HTMLDivElement;
  readonly thread: HTMLElement;
  /** The first element on the screen matching sel. */
  q(sel: string): HTMLElement;
  /** Set a node's HTML only when it changes, so nothing is rebuilt every frame. */
  set(node: HTMLElement, html: string): void;
  /** Where an element on the screen is, in world space, written into out. */
  at(target: HTMLElement, out: V3): V3;
  pin(cam: THREE.Camera): void;
  unpin(): void;
  /** Type a message: the box fills, the key under the paw lights, and the paws go to their keys. Returns whether it's typing. */
  drive(o: Character, typing: Typing): boolean;
}

export function phone(scene: THREE.Scene, layer: HTMLElement, pos: Vec3, rotY: number, { title, icon = '', pill = '', extra = '' }: PhoneOptions): Phone {
  const ph = new THREE.Group(); ph.position.set(...pos); ph.rotation.y = rotY; scene.add(ph);
  const phb = new THREE.Group(); phb.position.set(0, PH.y, 0); phb.rotation.x = PH.tilt; ph.add(phb);
  mesh(new RoundedBoxGeometry(PH.w, PH.h, PH.d, 3, 0.1), lam(C.ink), phb, [0, PH.h / 2, 0]);
  mesh(new THREE.PlaneGeometry(PSC.w, PSC.h), basic(C.paper), phb, [0, PH.h / 2, pscZ]);
  mesh(new THREE.BoxGeometry(1.3, 0.16, 0.8), lam(C.line), ph, [0, 0.08, -0.12]);
  const el = document.createElement('div'); el.className = 'ov chat';
  el.innerHTML = `<div class="ch-head"><span class="tile">${icon}</span>${title}${pill ? `<span class="conn"><i></i>${pill}</span>` : ''}</div>
    <div class="thread"></div><div class="composer"><span class="txt"></span><span class="go">${ICON.send}</span></div>
    <div class="kbd">${ROWS.map(r => `<div class="kr">${[...r].map(c => `<span class="k" data-c="${c}">${c}</span>`).join('')}</div>`).join('')}<div class="kr"><span class="k sp" data-c=" "></span></div></div>${extra}`;
  layer.appendChild(el);
  const keyEls = findAll(el, '.k'), last = new Map<HTMLElement, string>();
  const thread = find(el, '.thread'), txt = find(el, '.txt'), kbd = find(el, '.kbd');
  const lastKey = keyEls[keyEls.length - 1];
  if (!lastKey) throw new Error('The keyboard has no keys.');
  let hotKey: HTMLElement | null = null;
  const keyOf = (ch: string): HTMLElement | null => keyEls.find(k => k.dataset['c'] === ch.toLowerCase()) ?? null;
  const api: Phone = {
    ph, phb, el, thread,
    q: sel => find(el, sel),
    set(node, html) { if (last.get(node) !== html) { node.innerHTML = html; last.set(node, html); } },
    at(target, out) { const [x, y] = offsetIn(target, el); out.set((x / CW - 0.5) * PSC.w, PH.h / 2 + (0.5 - y / CH) * PSC.h, pscZ + 0.1); return phb.localToWorld(out); },
    pin(cam) { warp(el, CW, CH, quad(cam, phb, PSC.w, PSC.h, 0, PH.h / 2, pscZ + 0.003)); },
    unpin() { warp(el, CW, CH, null); },
    drive(o, { text, t0, cps, send, placeholder, tap, t, dt, hop }) {
      const n = Math.max(0, Math.min(text.length, Math.floor((t - t0) * cps)));
      const typing = t >= t0 && t < t0 + text.length / cps;
      api.set(txt, t < send && n ? esc(text.slice(0, n)) + (typing ? CUR : '') : `<span class="ph">${placeholder}</span>`);
      kbd.classList.toggle('away', t >= send);
      const down = typing && ((t - t0) * cps) % 1 < 0.5;
      const hot = down ? keyOf(text[n] ?? ' ') : null;
      if (hot !== hotKey) { hotKey?.classList.remove('hot'); hot?.classList.add('hot'); hotKey = hot; }
      const target = (i: 0 | 1): V3 => {
        const v = o.tmp[i], tapEl = tap && i === 1 ? tap.el() : null;
        if (tap && tapEl) { api.at(tapEl, v); v.z += t >= tap.t && t < tap.t + 0.16 ? -0.07 : 0.08; return v; }
        if (typing) {
          let k = n; if (k % 2 !== i) k++;
          api.at(keyOf(text[k] ?? ' ') ?? lastKey, v);
          const pressing = k === n && down; v.z += pressing ? -0.07 : 0.06; v.y += pressing ? 0 : 0.05; return v;
        }
        return o.rest(i, hop, v);
      };
      o.movePaws([target(0), target(1)], dt);
      return typing;
    },
  };
  return api;
}
