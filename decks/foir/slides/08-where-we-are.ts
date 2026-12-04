/* Slide 8: where we are, and the ask. Four kinds of app land on the Fóir clover. A company's apps, built in
   ChatGPT, fly over to an office on the clover, its windows light, and a coin says it pays. Founders walk
   over from Claude with prototypes that leak; on the clover the leaks stop. Then the close. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, backOut, hopAt, bbox, indexCount, find, findAll, playhead as t2, world, mesh, lam, basic, tagger, placer, shapeFromPath, headline, character, defineSlide, Headline, type Character, type CastMember } from '@engine';
import { CAST, CLOVER, logo } from '../brand';
import './08-where-we-are.css';

const Card = z.object({ title: z.string(), text: z.string() });
const Copy = z.object({
  headline: Headline,
  /** The close's headline. */
  headline2: Headline,
  /** One card per beat: the apps, the company, the founders. */
  cards: z.tuple([Card, Card, Card]),
  /** The ask, under the close's headline. */
  ask: z.string(),
});

/** A walk: [time, x, z] keys, in order. */
type Key = readonly [number, number, number];
type XZ = readonly [number, number];
type Panel = readonly [number, number, number, number, THREE.Material];

function walk(keys: readonly [Key, ...Key[]], t: number): { x: number; z: number; moving: boolean; dir?: number } {
  const first = keys[0];
  if (t <= first[0]) return { x: first[1], z: first[2], moving: false };
  let last = first;
  for (let i = 1; i < keys.length; i++) {
    const k1 = keys[i], k0 = keys[i - 1];
    if (!k1 || !k0) break;
    last = k1;
    const [t1, x1, z1] = k1, [t0, x0, z0] = k0;
    if (t < t1) { const k = (t - t0) / (t1 - t0); return { x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, moving: true, dir: Math.atan2(x1 - x0, z1 - z0) }; }
  }
  return { x: last[1], z: last[2], moving: false };
}

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 's8', id: 'h8a' })}${headline(copy.headline2, { cls: 'wide out', id: 'h8b' })}
    <div class="pair p8">${copy.cards.map(c => `<div class="card"><b>${esc(c.title)}</b><span>${esc(c.text)}</span></div>`).join('')}</div>
    <p class="ask8">${esc(copy.ask)}</p>`;
  const h8a = find(copyLayer, '#h8a'), h8b = find(copyLayer, '#h8b'), ask = find(copyLayer, '.ask8');
  const [m8a, m8b, m8c] = findAll(copyLayer, '.card');
  if (!m8a || !m8b || !m8c) throw new Error('Slide 8 needs three cards.');

  const { scene, cam } = world();
  const T = { app0: 0.3, appGap: 0.4, cardA: 0.5, hold1: 2.9, co: 3.1, bub: 3.4, cardB: 3.5, tile0: 3.9, tileGap: 0.4, staff: 5.3, paid: 5.7, hold2: 6.7, f0: 6.9, cardC: 7.1, hold3: 10.3, close: 10.5, agent: 10.9, end: 12.6 };
  const FX = 1.4, P0 = 0.12, v1 = new V3(), v2 = new V3();
  const grow = (t0: number, d = 0.35): number => backOut((t2() - t0) / d);
  const tag = tagger(sceneLayer);
  const dark = lam(0x18221b), shell = lam(0xe8ebe3), mintL = lam(0xa7e2b6), brightL = lam(0x5dc07d), paper = basic(0xf2f3ee);
  const idle = (o: Character, hop: number, dt: number): void => o.movePaws([o.rest(0, hop, v1), o.rest(1, hop, v2)], dt);

  // The Fóir clover.
  const cg = new THREE.ExtrudeGeometry(shapeFromPath(CLOVER), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 });
  cg.scale(3.1, 3.1, 1); cg.rotateX(-Math.PI / 2); cg.computeBoundingBox();
  const cb = bbox(cg);
  mesh(cg, lam(0x22583a), scene, [FX, -cb.min.y, 0]);
  const CT = cb.max.y - cb.min.y;

  // Four kinds of app already running on it, one on each leaf.
  const APP_DEFS: readonly { name: string; dx: number; dz: number; build(g: THREE.Group): void }[] = [
    { name: 'ecommerce site', dx: -1.2, dz: -1.3, build: g => {
      mesh(new RoundedBoxGeometry(0.9, 0.6, 0.6, 2, 0.04), shell, g, [0, 0.3, 0]);
      const aw = mesh(new THREE.BoxGeometry(1.0, 0.05, 0.36), mintL, g, [0, 0.6, 0.38]); aw.rotation.x = 0.4;
      mesh(new THREE.PlaneGeometry(0.2, 0.34), dark, g, [0.22, 0.17, 0.302]);
      mesh(new THREE.PlaneGeometry(0.34, 0.22), dark, g, [-0.18, 0.3, 0.302]); } },
    { name: 'translation portal', dx: 1.2, dz: -1.3, build: g => {
      mesh(new THREE.BoxGeometry(0.42, 0.03, 0.26), dark, g, [0, 0.015, 0]);
      mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), dark, g, [0, 0.15, 0]);
      mesh(new RoundedBoxGeometry(0.98, 0.64, 0.06, 2, 0.03), dark, g, [0, 0.6, 0]);
      mesh(new THREE.PlaneGeometry(0.88, 0.54), paper, g, [0, 0.6, 0.031]); } },
    { name: 'Shopify app', dx: -1.75, dz: 0.95, build: g => {
      mesh(new RoundedBoxGeometry(0.6, 0.6, 0.32, 2, 0.04), brightL, g, [0, 0.3, 0]);
      mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 18, Math.PI), dark, g, [0, 0.6, 0]); } },
    { name: 'social app', dx: 1.75, dz: 0.95, build: g => {
      const p = new THREE.Group(); p.rotation.x = -0.12; g.add(p);
      mesh(new RoundedBoxGeometry(0.38, 0.74, 0.06, 2, 0.05), dark, p, [0, 0.39, 0]);
      mesh(new THREE.PlaneGeometry(0.31, 0.62), paper, p, [0, 0.39, 0.031]); } },
  ];
  const APPS = APP_DEFS.map((a, i) => { const g = new THREE.Group(); g.position.set(FX + a.dx, CT, a.dz); scene.add(g); a.build(g); return { ...a, g, i, el: tag(a.name) }; });

  // The company that pays: an office in the middle of the clover, its windows dark until its apps arrive.
  const co = new THREE.Group(); co.position.set(FX, CT, -0.55); scene.add(co);
  mesh(new RoundedBoxGeometry(1.15, 1.0, 0.85, 2, 0.04), shell, co, [0, 0.5, 0]);
  mesh(new RoundedBoxGeometry(0.8, 0.5, 0.62, 2, 0.04), shell, co, [0, 1.24, -0.05]);
  mesh(new THREE.PlaneGeometry(0.24, 0.32), dark, co, [0, 0.16, 0.427]);
  const WIN: readonly XZ[] = [[-0.36, 0.3], [0.36, 0.3], [-0.36, 0.68], [0, 0.68], [0.36, 0.68], [-0.2, 1.26], [0.2, 1.26]];
  const winM = WIN.map(([x, y]) => { const m = mesh(new THREE.PlaneGeometry(0.2, 0.18), basic(0x2a3d2f), co, [x, y, y > 1 ? 0.262 : 0.427]); m.castShadow = false; return m.material; });
  const coin = new THREE.Group(); scene.add(coin);
  const cm = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 28), basic(0x00a152), coin); cm.rotation.x = Math.PI / 2; cm.castShadow = false;
  const tagPaid = tag('paying customer');

  // A phone on a stand with a chat on its screen, for where apps were built.
  const chatPhone = (x: number, z: number, rotY: number, sc: number, panels: readonly Panel[]): THREE.Group => {
    const ph = new THREE.Group(); ph.position.set(x, P0, z); ph.rotation.y = rotY; ph.scale.setScalar(sc); scene.add(ph);
    mesh(new THREE.BoxGeometry(0.8, 0.12, 0.5), shell, ph, [0, 0.06, -0.1]);
    mesh(new RoundedBoxGeometry(1.1, 2.1, 0.12, 3, 0.1), dark, ph, [0, 1.15, 0]);
    mesh(new THREE.PlaneGeometry(0.96, 1.9), basic(0xffffff), ph, [0, 1.15, 0.061]);
    for (const [px, py, w, h, m] of panels) mesh(new THREE.PlaneGeometry(w, h), m, ph, [px, py, 0.063]).castShadow = false;
    ph.updateMatrixWorld();
    return ph;
  };
  const bubbles: readonly Panel[] = [[0.16, 1.82, 0.52, 0.16, mintL], [-0.12, 1.5, 0.6, 0.3, lam(0xe8ebe3)], [0.2, 1.18, 0.42, 0.16, mintL], [-0.1, 0.88, 0.62, 0.24, lam(0xe8ebe3)]];

  // Where the company built its apps: ChatGPT, on a phone at the left.
  const disc = mesh(new THREE.CylinderGeometry(1.45, 1.5, P0, 48), lam(0xe8ebe3), scene, [-3.9, P0 / 2, 0.3]);
  const ph = chatPhone(-3.9, 0.3, 0.3, 1, bubbles);
  const tagChat = tag(`<span class="tile">${logo('openai')}</span>built in ChatGPT`, 'tag');
  const A = ph.localToWorld(new V3(0, 1.3, 0.12)), B = new V3(FX, CT + 0.8, -0.05);
  const arc = new THREE.QuadraticBezierCurve3(A, new V3((A.x + B.x) / 2, 3.1, 0.4), B);
  const wire = mesh(new THREE.TubeGeometry(arc, 48, 0.022, 6, false), lam(0x2a3d2f), scene); wire.castShadow = false;
  const WIRE_N = indexCount(wire.geometry);
  const tiles = [mintL, brightL, lam(0xf2f3ee)].map(m => { const x = mesh(new RoundedBoxGeometry(0.24, 0.24, 0.07, 2, 0.04), m, scene); x.castShadow = false; return x; });
  const pulse = mesh(new THREE.SphereGeometry(0.08, 10, 8), basic(0x00a152), scene); pulse.castShadow = false;

  // Founders who need it: two walk over from Claude, each carrying a prototype that leaks pages. On the clover, the leaks stop.
  const disc2 = mesh(new THREE.CylinderGeometry(0.95, 1.0, P0, 48), lam(0xe8ebe3), scene, [FX + 4.7, P0 / 2, -0.8]);
  const ph2 = chatPhone(FX + 4.7, -0.8, -0.45, 0.85, bubbles.slice(0, 3));
  const tagClaude = tag(`<span class="tile">${logo('claude')}</span>built in Claude`, 'tag');
  const A2 = ph2.localToWorld(new V3(0, 1.3, 0.12)), B2 = new V3(FX + 0.4, CT + 0.6, -0.3);
  const arc2 = new THREE.QuadraticBezierCurve3(A2, new V3((A2.x + B2.x) / 2, 3.0, -1.0), B2);
  const wire2 = mesh(new THREE.TubeGeometry(arc2, 48, 0.022, 6, false), lam(0x2a3d2f), scene); wire2.castShadow = false;
  const WIRE2_N = indexCount(wire2.geometry);
  const pulse2 = mesh(new THREE.SphereGeometry(0.08, 10, 8), basic(0x00a152), scene); pulse2.castShadow = false;
  const leakM = basic(0xa7e2b6), carry = new V3();
  const FOUNDER_DEFS: readonly { who: CastMember; keys: readonly [Key, ...Key[]]; spot: XZ; land: number }[] = [
    { who: CAST.founder, keys: [[T.f0 + 0.2, FX + 3.9, 0.35], [T.f0 + 1.9, FX + 2.75, 1.35]], spot: [FX + 0.8, 1.75], land: T.f0 + 2.4 },
    { who: CAST.manager2, keys: [[T.f0 + 0.5, FX + 4.5, 0.55], [T.f0 + 2.3, FX + 3.45, 1.75]], spot: [FX + 0.05, 1.45], land: T.f0 + 2.8 },
  ];
  const FOUND = FOUNDER_DEFS.map((f, i) => {
    const o = character(scene, f.who, [f.keys[0][1], 0, f.keys[0][2]], 0.42);
    const proto = new THREE.Group(); scene.add(proto);
    mesh(new RoundedBoxGeometry(0.3, 0.56, 0.05, 2, 0.04), dark, proto, [0, 0.28, 0]);
    const scr = mesh(new THREE.PlaneGeometry(0.24, 0.46), basic(0xf2f3ee), proto, [0, 0.29, 0.026]);
    const leaks = Array.from({ length: 6 }, () => { const m = mesh(new THREE.PlaneGeometry(0.12, 0.15), leakM, scene); m.castShadow = false; return m; });
    const ring = mesh(new THREE.RingGeometry(0.3, 0.36, 40), basic(0x00a152), scene); ring.rotation.x = -Math.PI / 2; ring.castShadow = ring.receiveShadow = false;
    return { ...f, o, proto, scr, leaks, ring, i, face: -0.6 };
  });
  const firstFounder = FOUND[0];
  if (!firstFounder) throw new Error('Slide 8 needs its founders.');
  const tagProto = tag('AI-built prototypes');
  // Its staff, out front, and the agent that keeps building at the close.
  const staff = ([[CAST.rep, -0.55, 0.45], [CAST.manager, 0, 0.65], [CAST.visitor, 0.55, 0.45]] as const).map(([who, dx, dz], i) => ({ o: character(scene, who, [FX + dx, CT, dz], 0.34), i }));
  const agent = character(scene, CAST.agent, [-2.7, P0, 1.35], 0.5);
  const lit = new THREE.Color(0xa7e2b6), unlit = new THREE.Color(0x2a3d2f);
  const CAMS = [{ pos: new V3(-0.3, 7.4, 13.2), look: new V3(-0.2, 0.4, -0.3), off: [-20, -235] }, { pos: new V3(1.0, 7.6, 13.9), look: new V3(1.1, 0.4, -0.1), off: [-20, -215] }, { pos: new V3(0.4, 8.8, 17.6), look: new V3(0.5, 0.3, -0.4), off: [-20, -250] }] as const;
  const look = new V3(), ca = new V3(), la = new V3();
  const place = placer(cam, scene);

  return {
    scene, cam, T,
    holds: [T.hold1, T.hold2, T.hold3], beats: [0, T.hold1, T.hold2, T.hold3, T.end],
    pickable: () => [...staff.map(s => s.o.body), ...FOUND.map(f => f.o.body), agent.body],
    jump() { staff.forEach(s => s.o.jump()); FOUND.forEach(f => f.o.jump()); agent.jump(); },
    update({ t, dt, clock, ptr, hopClick }) {
      const c1 = ease((t - T.f0) / 1.2), c2 = ease((t - T.close) / 1.3);
      const [K0, K1, K2] = CAMS;
      ca.lerpVectors(K0.pos, K1.pos, c1); cam.position.lerpVectors(ca, K2.pos, c2);
      la.lerpVectors(K0.look, K1.look, c1); look.lerpVectors(la, K2.look, c2);
      cam.position.x += ptr.x * 1.0; cam.position.y -= ptr.y * 0.45; cam.lookAt(look);
      const oy = K0.off[1] + (K1.off[1] - K0.off[1]) * c1 + (K2.off[1] - K1.off[1]) * c2;
      cam.setViewOffset(W, H, -20, oy, W, H);
      const closing = t >= T.close;
      h8a.classList.toggle('out', closing); h8b.classList.toggle('out', t < T.close + 0.4);
      m8a.classList.toggle('in', t >= T.cardA && !closing); m8b.classList.toggle('in', t >= T.cardB && !closing); m8c.classList.toggle('in', t >= T.cardC && !closing); ask.classList.toggle('in', t >= T.close + 0.7);

      // The four apps land, one leaf at a time.
      APPS.forEach(a => { const g = grow(T.app0 + a.i * T.appGap, 0.4); a.g.visible = g > 0; a.g.scale.setScalar(Math.max(0.001, g)); a.g.position.y = CT + (1 - Math.min(1, (t - T.app0 - a.i * T.appGap) / 0.3)) * 1.2 * (g > 0 ? 1 : 0); });
      // The office rises, the phone's wire draws, and the company's apps fly over and light its windows.
      const pgw = grow(T.co + 0.1, 0.45); ph.visible = disc.visible = pgw > 0; ph.scale.setScalar(Math.max(0.001, pgw)); disc.scale.set(Math.max(0.001, pgw), 1, Math.max(0.001, pgw));
      const cgw = grow(T.co, 0.45); co.visible = cgw > 0; co.scale.setScalar(Math.max(0.001, cgw));
      const wd = ease((t - T.bub) / 0.6); wire.visible = wd > 0; wire.geometry.setDrawRange(0, Math.floor(WIRE_N * wd / 6) * 6);
      let arrived = 0;
      tiles.forEach((x, i) => {
        const s = (t - T.tile0 - i * T.tileGap) / 0.75;
        x.visible = s > 0 && s < 1; if (s >= 1) arrived++;
        if (x.visible) { x.position.copy(arc.getPointAt(ease(s))); x.rotation.set(0, s * 4, s * 2); }
      });
      const on = Math.ceil(WIN.length * arrived / tiles.length);
      winM.forEach((m, i) => m.color.copy(i < on ? lit : unlit));
      // It pays: a coin spins over the roof, on the wall clock.
      const pg = grow(T.paid, 0.4); coin.visible = pg > 0; coin.scale.setScalar(Math.max(0.001, pg));
      coin.position.set(FX, CT + 1.95 + (reduce ? 0 : Math.sin(clock * 2) * 0.06), -0.55); coin.rotation.y = reduce ? 0.4 : clock * 2.4;
      // Its staff step out, happy.
      for (const s of staff) {
        const shown = t >= T.staff + s.i * 0.15; s.o.show(shown); if (!shown) continue;
        const hop = hopAt((t - T.staff - s.i * 0.15) * 1.3) * 0.5 + (reduce ? 0 : hopAt(((clock + s.i * 0.9) % 3.2) - 2.4) * 0.25) + hopClick * 0.4;
        s.o.pose({ clock, faceY: 0.15 - s.i * 0.15, typing: false, attending: false, happy: true, hop, wink: false, ptr });
        idle(s.o, hop, dt);
      }
      // Founders walk over from Claude with prototypes that leak; on the clover, the leaks stop.
      const g2 = grow(T.f0 - 0.15, 0.45); ph2.visible = disc2.visible = g2 > 0; ph2.scale.setScalar(Math.max(0.001, g2 * 0.85)); disc2.scale.set(Math.max(0.001, g2), 1, Math.max(0.001, g2));
      for (const f of FOUND) {
        const shown = t >= f.keys[0][0]; f.o.show(shown); f.proto.visible = shown;
        if (!shown) { f.leaks.forEach(l => { l.visible = false; }); f.ring.visible = false; continue; }
        const w = walk(f.keys, t), done = t >= f.land;
        if (w.dir !== undefined) f.face = w.dir;
        f.o.g.position.set(w.x, 0, w.z);
        const hop = (w.moving ? Math.abs(Math.sin(clock * 11)) * 0.06 : 0) + (done ? hopAt((t - f.land) * 1.3) * 0.4 + (reduce ? 0 : hopAt(((clock + f.i * 1.3) % 3.4) - 2.6) * 0.2) : 0) + hopClick * 0.4;
        f.o.pose({ clock, faceY: w.moving ? f.face : -0.55, typing: false, attending: false, happy: done, hop, wink: false, ptr });
        idle(f.o, hop, dt);
        // The prototype: carried beside them, then a hop onto the clover.
        carry.set(w.x - 0.36, 0.3 + hop + (w.moving ? Math.sin(clock * 11) * 0.03 : 0), w.z + 0.14);
        const hs = Math.min(1, Math.max(0, (t - (f.land - 0.55)) / 0.55));
        f.proto.position.set(carry.x + (f.spot[0] - carry.x) * hs, carry.y + (CT - carry.y) * hs + Math.sin(Math.PI * hs) * 0.9, carry.z + (f.spot[1] - carry.z) * hs);
        f.proto.rotation.set(0, -0.2, 0);
        f.scr.material.color.set(done ? 0xa7e2b6 : 0xf2f3ee);
        // Pages drift off the prototype until it lands on Fóir.
        f.leaks.forEach((l, k) => {
          const u = (clock * 0.8 + k / f.leaks.length) % 1;
          l.visible = !done && !reduce;
          if (l.visible) { l.position.set(f.proto.position.x + Math.sin(k * 2.3) * 0.4 * u, f.proto.position.y + 0.5 + u * 0.85, f.proto.position.z + Math.cos(k * 1.9) * 0.25 * u); l.rotation.set(0, 0, u * 2 + k); l.scale.setScalar(Math.max(0.01, 1 - u)); }
        });
        // A ring as it lands.
        const rg = (t - f.land) / 0.7; f.ring.visible = rg >= 0 && rg <= 1;
        if (f.ring.visible) { f.ring.position.set(f.spot[0], CT + 0.02, f.spot[1]); f.ring.scale.setScalar(0.4 + rg * 1.6); }
      }
      // The close: wires from both phones carry what they build to the clover, and the agent keeps building.
      const wd2 = ease((t - T.close) / 0.6); wire2.visible = wd2 > 0; wire2.geometry.setDrawRange(0, Math.floor(WIRE2_N * wd2 / 6) * 6);
      pulse2.visible = t >= T.close + 0.5 && !reduce; if (pulse2.visible) pulse2.position.copy(arc2.getPointAt((clock * 0.55 + 0.5) % 1));
      const as = t >= T.agent; agent.show(as);
      if (as) {
        const hop = hopAt((t - T.agent) * 1.2) * 0.6 + hopClick * 0.5;
        agent.pose({ clock, faceY: -0.75, typing: t >= T.agent + 0.5, attending: false, happy: true, hop, wink: false, ptr });
        idle(agent, hop, dt);
      }
      pulse.visible = closing && !reduce; if (pulse.visible) pulse.position.copy(arc.getPointAt((clock * 0.55) % 1));
      scene.updateMatrixWorld();
    },
    pin() {
      const t = t2(), closing = t >= T.close;
      APPS.forEach(a => place(a.el, [FX + a.dx, CT + 1.0, a.dz], t >= T.app0 + a.i * T.appGap + 0.35 && !closing));
      place(tagChat, [-3.9, P0 + 2.6, 0.3], t >= T.bub + 0.3);
      place(tagPaid, [FX - 1.1, CT + 2.0, -0.55], t >= T.paid + 0.3 && t < T.f0, 17);
      place(tagClaude, [FX + 3.6, P0 + 1.35, -0.8], t >= T.f0 + 0.3);
      const pp = firstFounder.proto.position;
      place(tagProto, [pp.x, pp.y + 1.45, pp.z], t >= T.f0 + 0.7 && t < firstFounder.land - 0.4);
    },
  };
});
