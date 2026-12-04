/* Slide 5: from someone's first app to every app in a company. One Fóir slab that grows: a first app
   behind sign-in, a second customer walled off, then a company whose agents each build in their own
   sandbox while Fóir, the platform team, watches over every app. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, backOut, hopAt, find, findAll, playhead as t2, world, mesh, lam, basic, warp, quad, tagger, placer, headline, character, defineSlide, Headline, type Character, type CastMember, type Vec3 } from '@engine';
import { CAST } from '../brand';
import './05-company.css';

const Stat = z.object({ figure: z.string(), text: z.string(), source: z.string() });
const Copy = z.object({
  headline: Headline,
  /** One step per beat: a first app, many customers, a whole company. */
  steps: z.tuple([z.string(), z.string(), z.string()]),
  /** Shown once the wall between customers rises. */
  leak: Stat,
  /** Shown once the company is built. */
  scale: Stat,
});

/** A walk: [time, x, z] keys, in order. */
type Key = readonly [number, number, number];
interface Walk { x: number; z: number; moving: boolean; dir?: number }
interface Plot { x: number; z: number; at: number; names: readonly (string | null)[]; m: THREE.Mesh; tag: HTMLDivElement }
interface Person { who: CastMember; keys: readonly Key[]; o: Character; face: number }

function walk(keys: readonly Key[], t: number): Walk {
  const first = keys[0], last = keys[keys.length - 1];
  if (!first || !last) throw new Error('A walk needs keys.');
  if (t <= first[0]) return { x: first[1], z: first[2], moving: false };
  for (let i = 1; i < keys.length; i++) {
    const k1 = keys[i], k0 = keys[i - 1];
    if (!k1 || !k0) break;
    const [t1, x1, z1] = k1, [t0, x0, z0] = k0;
    if (t < t1) { const s = (t - t0) / (t1 - t0); return { x: x0 + (x1 - x0) * s, z: z0 + (z1 - z0) * s, moving: Math.hypot(x1 - x0, z1 - z0) > 0.01, dir: Math.atan2(x1 - x0, z1 - z0) }; }
  }
  return { x: last[1], z: last[2], moving: false };
}

const stat = (s: z.infer<typeof Stat>, id: string): string => `<div class="stat5" id="${id}"><b>${esc(s.figure)}</b><span>${esc(s.text)}</span><small>${esc(s.source)}</small></div>`;

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 'mid' })}
    <ol class="steps">${copy.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${stat(copy.leak, 'leak5')}${stat(copy.scale, 'scale5')}`;
  const steps = findAll(copyLayer, '.steps li'), leakEl = find(copyLayer, '#leak5'), statEl = find(copyLayer, '#scale5');

  const { scene, cam } = world();
  const T = { slab: 0.2, app: 0.45, arch: 0.75, walk1: 1.1, hold1: 3.4,
    b2: 3.6, cam2: 1.2, p1: 3.8, appMove: 4.0, recs: 4.5, walk2: 4.6, wall: 4.9, bonk: 6.6, hold2: 7.7,
    b3: 7.9, cam3: 1.6, p23: 8.2, walls2: 8.6, box0: 9.0, boxGap: 0.25, tool0: 9.6, console: 9.8, rows: 10.2, rowGap: 0.22, stat: 11.2, end: 11.8 };
  const Y = 0.35, v1 = new V3(), v2 = new V3();
  const grow = (t0: number, d = 0.35): number => backOut((t2() - t0) / d);
  const tag = tagger(sceneLayer);

  // The slab: one Fóir backend, growing to fit what runs on it.
  const slab = mesh(new THREE.BoxGeometry(1, 1, 1), lam(0x22583a), scene);
  const SL = [{ x: -2.2, z: 1.8, w: 4.4, d: 4.6 }, { x: 0, z: 1.8, w: 8.9, d: 4.6 }, { x: 0, z: 0.25, w: 8.9, d: 9.7 }] as const;
  // Four plots; what each is called changes as the story grows.
  const PLOTS: Plot[] = [
    { x: -2.2, z: 1.45, at: 0.3, names: ['your app', 'customer 1', 'sales'] },
    { x: 2.2, z: 1.45, at: T.p1, names: [null, 'customer 2', 'finance'] },
    { x: -2.2, z: -2.2, at: T.p23, names: [null, null, 'operations'] },
    { x: 2.2, z: -2.2, at: T.p23 + 0.12, names: [null, null, 'support'] },
  ].map(p => ({ ...p, m: mesh(new THREE.BoxGeometry(3.7, 0.08, 3.1), lam(0xe8ebe3), scene), tag: tag('') }));
  // The app, a phone standing at the back of the first plot.
  const app = new THREE.Group(); scene.add(app);
  mesh(new RoundedBoxGeometry(0.56, 0.96, 0.1, 2, 0.04), lam(0x18221b), app, [0, 0.48, 0]);
  mesh(new THREE.PlaneGeometry(0.46, 0.8), basic(0xf2f3ee), app, [0, 0.5, 0.052]);
  // Sign-in arches at each customer's door.
  const mint = lam(0xa7e2b6);
  const arch = (x: number): THREE.Group => { const g = new THREE.Group(); g.position.set(x, Y, 3.0); scene.add(g); for (const dx of [-0.45, 0.45]) mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), mint, g, [dx, 0.45, 0]); mesh(new THREE.BoxGeometry(1.02, 0.12, 0.12), mint, g, [0, 0.95, 0]); return g; };
  const arches = [arch(-2.2), arch(2.2)];
  // Each customer's records.
  const recs = [-0.95, 0.95].map(x => { const g = new THREE.Group(); g.position.set(x, Y, 0.95); scene.add(g); for (let i = 0; i < 3; i++) mesh(new RoundedBoxGeometry(0.26, 0.2, 0.26, 2, 0.03), lam(0xf2f3ee), g, [0, 0.1 + i * 0.21, 0]); return g; });
  // The walls that keep them apart.
  const wallM = lam(0xa7e2b6), wallHot = lam(0x00a152);
  const wallA = mesh(new THREE.BoxGeometry(0.14, 0.7, 2.25), wallM, scene, [0, 0, 1.9]);
  const wallB = mesh(new THREE.BoxGeometry(8.0, 0.7, 0.14), wallM, scene, [0, 0, -0.42]);
  const wallC = mesh(new THREE.BoxGeometry(0.14, 0.7, 3.1), wallM, scene, [0, 0, -2.2]);
  // People: the cast, small, walking in through the arches. One tries to reach the other customer's records.
  const people: Person[] = ([
    { who: CAST.founder, keys: [[1.1, -2.6, 4.0], [1.6, -2.3, 3.05], [2.3, -3.15, 1.75]] },
    { who: CAST.rep, keys: [[1.45, -2.2, 4.1], [1.95, -2.2, 3.05], [2.6, -2.1, 2.0]] },
    { who: CAST.visitor, keys: [[1.8, -1.8, 4.0], [2.3, -2.05, 3.05], [3.0, -1.35, 1.55]] },
    { who: CAST.manager, keys: [[4.6, 1.9, 4.0], [5.1, 2.1, 3.05], [5.8, 1.55, 1.8]] },
    { who: CAST.rep2, keys: [[4.95, 2.5, 4.1], [5.45, 2.3, 3.05], [6.1, 2.95, 1.55], [T.bonk - 0.7, 2.95, 1.55], [T.bonk, 0.24, 1.5], [T.bonk + 0.18, 0.42, 1.5], [T.bonk + 0.85, 1.35, 1.65]] },
  ] satisfies { who: CastMember; keys: Key[] }[]).map(p => {
    const k = p.keys[0];
    if (!k) throw new Error('A walk needs keys.');
    return { ...p, o: character(scene, p.who, [k[1], Y, k[2]], 0.42), face: 0.35 };
  });
  people.forEach(p => p.o.behind());
  // Agents, each in its own sandbox, each building one tool.
  const SB: readonly (readonly [number, number])[] = [[-3.25, 0.65], [3.25, 0.65], [-2.4, -2.3], [2.0, -2.3]];
  const plateM = lam(0xd9eedf), plateLit = lam(0x5dc07d);
  const boxes = SB.map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, Y, z); scene.add(g);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.25, 1.05, 1.15)), new THREE.LineBasicMaterial({ color: 0x00a152 }));
    edges.position.y = 0.53; g.add(edges);
    const plate: THREE.Mesh = mesh(new THREE.BoxGeometry(1.25, 0.02, 1.15), plateM, g, [0, 0.01, 0]);
    const tool = ([0x5dc07d, 0xf2f3ee, 0xa7e2b6] as const).map((col, j) => mesh(new RoundedBoxGeometry(0.24, 0.17, 0.24, 2, 0.03), lam(col), g, [0.3, 0.1 + j * 0.18, 0.05]));
    const o = character(scene, CAST.agent, [x - 0.22, Y + 0.02, z + 0.1], 0.4); o.behind();
    return { g, tool, o, i, plate };
  });
  // The lookout: an Ormitar on a raised platform at the front, its light sweeping every sandbox in turn.
  const tower = new THREE.Group(); tower.position.set(0, Y, 4.6); scene.add(tower);
  mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 10), lam(0x2a3d2f), tower, [0, 0.55, 0]);
  mesh(new RoundedBoxGeometry(1.05, 0.12, 1.05, 2, 0.04), lam(0x22583a), tower, [0, 1.16, 0]);
  for (const [x, z] of [[-0.47, -0.47], [0.47, -0.47], [-0.47, 0.47], [0.47, 0.47]] as const) mesh(new THREE.BoxGeometry(0.05, 0.32, 0.05), mint, tower, [x, 1.38, z]);
  const lamp = mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.24, 10), basic(0x00a152), tower, [0.36, 1.55, -0.25]); lamp.castShadow = false;
  const it = character(scene, CAST.manager, [0, Y + 1.23, 4.55], 0.42);
  const spot = new THREE.SpotLight(0xffffff, 0, 22, 0.3, 0.55, 1); spot.position.set(0.36, Y + 1.75, 4.3); scene.add(spot, spot.target);
  const halo = mesh(new THREE.RingGeometry(0.72, 0.86, 40), basic(0x00a152), scene); halo.rotation.x = -Math.PI / 2; halo.castShadow = halo.receiveShadow = false;
  const SWEEP = [2, 3, 1, 0] as const;
  let sweep0: number | null = null;
  const tagIT = tag('Fóir, your platform team');
  // What the slab already holds, along its front edge.
  const strip = document.createElement('div'); strip.className = 'ov strip'; strip.textContent = 'sign-in · payments · access rules · files'; sceneLayer.appendChild(strip);
  const tagSign = tag('sign-in'), tagWall = tag('kept apart'), tagBox = tag('agent sandbox');
  const CAMS = [{ pos: new V3(-1.8, 6.5, 12.6), look: new V3(-2.2, 0.5, 1.6), off: [-150, -115] }, { pos: new V3(0, 8.2, 15.6), look: new V3(0, 0.4, 1.6), off: [-40, -175] }, { pos: new V3(0, 12.0, 21.0), look: new V3(0, 0, 0.5), off: [-40, -190] }] as const;
  const look = new V3(), ca = new V3(), la = new V3();
  const place = placer(cam, scene);

  return {
    scene, cam, T,
    holds: [T.hold1, T.hold2], beats: [0, T.hold1, T.hold2, T.end],
    pickable: () => people.map(p => p.o.body),
    jump() { people.forEach(p => p.o.jump()); boxes.forEach(b => b.o.jump()); },
    update({ t, dt, clock, ptr, hopClick }) {
      // Camera: close on the first app, then both customers, then the whole company.
      const c2 = ease((t - T.b2) / T.cam2), c3 = ease((t - T.b3) / T.cam3);
      const [K0, K1, K2] = CAMS;
      ca.lerpVectors(K0.pos, K1.pos, c2); cam.position.lerpVectors(ca, K2.pos, c3);
      la.lerpVectors(K0.look, K1.look, c2); look.lerpVectors(la, K2.look, c3);
      const ox = K0.off[0] + (K1.off[0] - K0.off[0]) * c2 + (K2.off[0] - K1.off[0]) * c3;
      const oy = K0.off[1] + (K1.off[1] - K0.off[1]) * c2 + (K2.off[1] - K1.off[1]) * c3;
      cam.position.x += ptr.x * 1.0; cam.position.y -= ptr.y * 0.45; cam.lookAt(look); cam.setViewOffset(W, H, ox, oy, W, H);
      const beat = t < T.b2 ? 0 : t < T.b3 ? 1 : 2;
      steps.forEach((s, i) => { s.classList.toggle('on', i === beat); s.classList.toggle('past', i < beat); });
      statEl.classList.toggle('in', t >= T.stat); leakEl.classList.toggle('in', t >= T.wall + 0.3 && t < T.b3);

      // The slab grows between its three sizes.
      const sA = grow(T.slab, 0.4), s2 = ease((t - T.b2 - 0.1) / 0.7), s3 = ease((t - T.b3 - 0.1) / 0.9);
      const sl = (k: 'x' | 'z' | 'w' | 'd'): number => SL[0][k] + (SL[1][k] - SL[0][k]) * s2 + (SL[2][k] - SL[1][k]) * s3;
      slab.scale.set(Math.max(0.001, sl('w') * sA), Y, Math.max(0.001, sl('d') * sA)); slab.position.set(sl('x'), Y / 2, sl('z'));
      PLOTS.forEach(p => { const g = grow(p.at, 0.4); p.m.visible = g > 0; p.m.scale.set(Math.max(0.001, g), 1, Math.max(0.001, g)); p.m.position.set(p.x, Y + 0.04, p.z); });
      // The app: at the back of the first plot, then shared between the two customers, then it gives way to the company's tools.
      const am = ease((t - T.appMove) / 0.6), ag = grow(T.app) * (1 - ease((t - T.b3 - 0.2) / 0.4));
      app.visible = ag > 0.01; app.scale.setScalar(Math.max(0.001, ag)); app.position.set(-2.2 + 2.2 * am, Y, 0.3);
      arches.forEach((a, i) => { const g = grow(i ? T.p1 + 0.3 : T.arch); a.visible = g > 0; a.scale.set(1, Math.max(0.001, g), 1); });
      recs.forEach(r => { const g = grow(T.recs); r.visible = g > 0; r.scale.setScalar(Math.max(0.001, g)); });
      const wy = (m: THREE.Mesh, t0: number): void => { const g = ease((t - t0) / 0.4); m.visible = g > 0; m.scale.set(1, Math.max(0.001, g), 1); m.position.y = Y + 0.35 * g; };
      wy(wallA, T.wall); wy(wallB, T.walls2); wy(wallC, T.walls2 + 0.1);
      const flash = t >= T.bonk && t < T.bonk + 0.5;
      wallA.material = flash && Math.floor(clock * 12) % 2 === 0 ? wallHot : wallM;

      // People walk in; one tries to reach the other company's records and bumps the wall.
      for (const p of people) {
        const first = p.keys[0];
        const w = walk(p.keys, t), shown = first !== undefined && t >= first[0] - 0.15;
        p.o.show(shown); if (!shown) continue;
        if (w.dir !== undefined) p.face = w.dir;
        p.o.g.position.set(w.x, Y, w.z);
        const bump = p.who === CAST.rep2 && t >= T.bonk && t < T.bonk + 0.45;
        const hop = (w.moving ? Math.abs(Math.sin(clock * 11)) * 0.06 : 0) + (bump ? hopAt((t - T.bonk) * 1.3) * 0.5 : 0) + hopClick * 0.4;
        p.o.pose({ clock, faceY: w.moving ? p.face : 0.25, typing: false, attending: false, happy: !bump, hop, wink: false, ptr });
        p.o.movePaws([p.o.rest(0, hop, v1), p.o.rest(1, hop, v2)], dt);
      }
      // The lookout rises, then its light sweeps sandbox to sandbox, on the wall clock so it keeps going while you talk.
      const tg = grow(T.console, 0.45); tower.visible = tg > 0; tower.scale.setScalar(Math.max(0.001, tg));
      it.show(tg > 0.9);
      if (t >= T.console + 0.5 && sweep0 === null) sweep0 = clock;
      if (t < T.console + 0.5) sweep0 = null;
      let lit = -1, tx = 0, tz = 0;
      if (sweep0 !== null) {
        const u = reduce ? 0 : ((clock - sweep0) / 1.5) % SWEEP.length, a = Math.floor(u), fr = u - a, m = ease(Math.max(0, (fr - 0.55) / 0.45));
        const ia = SWEEP[a % SWEEP.length] ?? 0, ib = SWEEP[(a + 1) % SWEEP.length] ?? 0;
        const A = SB[ia] ?? [0, 0], B = SB[ib] ?? [0, 0];
        tx = A[0] + (B[0] - A[0]) * m; tz = A[1] + (B[1] - A[1]) * m;
        spot.target.position.set(tx, Y, tz); halo.position.set(tx, Y + 0.1, tz);
        if (fr < 0.55) lit = ia;
      }
      spot.intensity = sweep0 !== null ? 45 : 0; halo.visible = sweep0 !== null;
      if (tg > 0.9) {
        it.pose({ clock, faceY: sweep0 !== null ? Math.atan2(tx, tz - 4.55) : 0, typing: false, attending: false, happy: true, hop: hopClick * 0.4, wink: false, ptr });
        it.movePaws([it.rest(0, 0, v1), it.rest(1, 0, v2)], dt);
      }
      // The company: sandboxes appear, each agent builds its tool block by block, and waves when the light reaches it.
      for (const b of boxes) {
        const g = grow(T.box0 + b.i * T.boxGap, 0.4); b.g.visible = g > 0; b.g.scale.setScalar(Math.max(0.001, g));
        b.o.show(g > 0.3); if (g <= 0.3) continue;
        const building = t >= T.tool0 + b.i * 0.2 && t < T.tool0 + b.i * 0.2 + 1.2;
        b.tool.forEach((m, j) => { const s = grow(T.tool0 + b.i * 0.2 + j * 0.38, 0.3); m.visible = s > 0; m.scale.setScalar(Math.max(0.001, s)); });
        b.plate.material = lit === b.i ? plateLit : plateM;
        b.o.pose({ clock, faceY: 0.55, typing: building, attending: false, happy: true, hop: lit === b.i ? Math.abs(Math.sin(clock * 9)) * 0.08 : 0, wink: false, ptr });
        b.o.movePaws([b.o.rest(0, 0, v1), b.o.rest(1, 0, v2)], dt);
      }
      scene.updateMatrixWorld();
    },
    pin() {
      const t = t2(), beat = t < T.b2 ? 0 : t < T.b3 ? 1 : 2;
      PLOTS.forEach(p => {
        const name = p.names[beat] ?? null;
        if (name && p.tag.textContent !== name) p.tag.textContent = name;
        const at: Vec3 = [p.x + (p.x < 0 ? -1.15 : 1.15), Y + 0.12, p.z + 1.55];
        place(p.tag, at, !!name && p.m.visible && p.m.scale.x > 0.9);
      });
      place(tagSign, [-2.2, Y + 1.3, 3.0], t >= T.arch + 0.3 && t < T.b3);
      place(tagWall, [0, Y + 1.0, 2.6], t >= T.wall + 0.4 && t < T.b3);
      const sb = SB[2] ?? [0, 0];
      place(tagBox, [sb[0], Y + 1.35, sb[1]], t >= T.box0 + 0.9);
      place(tagIT, [0, Y + 2.4, 4.6], t >= T.console + 0.5);
      const hq = Y * 0.62, wq = hq * 700 / 40;
      warp(strip, 700, 40, slab.scale.x > wq + 0.3 ? quad(cam, scene, wq, hq, slab.position.x, Y / 2, slab.position.z + slab.scale.z / 2 + 0.004) : null);
    },
  };
});
