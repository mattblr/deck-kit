/* Slide 1: your agent builds the app, Fóir runs it. A robot stacks the backend in the wrong order, it
   falls, it rebuilds a wobbly tower, and the Fóir clover lands on it. The robot becomes an Ormitar. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, hopAt, bbox, playhead as t2, world, mesh, lam, toStage, faceText, shapeFromPath, headline, character, robot, defineSlide, Headline, type Vec3, type Mood } from '@engine';
import { CAST, WORDMARK, CLOVER } from '../brand';
import './01-title.css';

const Copy = z.object({
  lockup: z.string(),
  headline: Headline,
  sub: z.string(),
  byline: z.object({ name: z.string(), role: z.string(), bio: z.string(), photo: z.string() }),
});

interface Placement { p: Vec3; r: Vec3 }
interface Move { t0: number; dur: number; kind: 'arc' | 'fall' | 'slide'; to: Placement }
interface Block { name: string; w: number; h: number; i: number; m: THREE.Mesh; txt: THREE.Mesh; slot: Placement; moves: Move[]; start: Placement }

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer, img }) => {
  const photo = img(copy.byline.photo);
  copyLayer.innerHTML = `<div class="lockup"><span class="mark">${WORDMARK}</span><span>${esc(copy.lockup)}</span></div>
    ${headline(copy.headline, { cls: 's1' })}
    <p class="sub1">${esc(copy.sub)}</p>
    <div class="byline"><img src="${esc(photo.src)}" alt="${esc(photo.alt)}" width="${photo.w}" height="${photo.h}"><div><b>${esc(copy.byline.name)}, ${esc(copy.byline.role)}</b><span>${esc(copy.byline.bio)}</span></div></div>`;

  const { scene, cam } = world();
  const T = { place: [0.6, 1.3, 2.0] as const, arc: 0.55, dbArc: 2.55, slide: [3.1, 3.45] as const, tip: 3.45, fall: 1.1, rebuild: 5.0, gap: 0.62,
    hold: 10.8, drop: 11.0, land: 11.75, squash: 0.3, morph: 12.5, hop: 13.25, end: 14.2 };
  const TX = 3.3, D = 0.9;
  // The rebuilt tower, bottom to top: uneven, and all of it resting on one small block.
  const DEF: readonly (readonly [string, number, number, number, number])[] = [
    ['database', 2.4, 0.6, 0.0, 0xe8ebe3], ['RLS', 0.48, 0.4, -0.35, 0xa7e2b6], ['auth', 2.0, 0.5, 0.08, 0xcbddcf],
    ['users', 1.4, 0.5, -0.2, 0xe8ebe3], ['file storage', 1.85, 0.45, 0.15, 0xc2cabb], ['webhooks', 1.15, 0.55, -0.08, 0xcbddcf],
    ['cron jobs', 1.5, 0.4, 0.12, 0xe8ebe3], ['hosting', 0.95, 0.5, -0.02, 0xa7e2b6], ["my app's features", 1.75, 0.5, 0.06, 0x5dc07d],
  ];
  let top = 0;
  const blocks: Block[] = DEF.map(([name, w, h, dx, col], i) => {
    const m = mesh(new RoundedBoxGeometry(w, h, D, 2, 0.04), lam(col), scene);
    const slot: Placement = { p: [TX + dx, top + h / 2, 0], r: [0, 0, 0] }; top += h;
    const txt = faceText(m, name, w * 0.96, h * 0.9, D / 2 + 0.004);
    return { name, w, h, i, m, txt, slot, moves: [], start: slot };
  });
  const TOWER = top;
  const B = (name: string): Block => { const b = blocks.find(x => x.name === name); if (!b) throw new Error(`No block ${name}.`); return b; };
  // Two tidy piles to start from, built so every pick comes off the top.
  const piles: readonly (readonly [number, number, readonly string[]])[] = [[-0.2, -2.7, ['cron jobs', 'file storage', 'auth', 'database']], [1.6, -2.9, ['hosting', 'RLS', 'webhooks', 'users', "my app's features"]]];
  for (const [x, z, names] of piles) { let y = 0; for (const n of names) { const b = B(n); b.start = { p: [x, y + b.h / 2, z], r: [0, 0.1 * b.i, 0] }; y += b.h; } }
  const pose = (p: Vec3, r: Vec3): Placement => ({ p, r });
  const ar = (b: Block, t0: number, to: Placement, dur = T.arc): void => { b.moves.push({ t0, dur, kind: 'arc', to }); };
  const fall = (b: Block, t0: number, to: Placement, dur = T.fall): void => { b.moves.push({ t0, dur, kind: 'fall', to }); };
  const slideTo = (b: Block, t0: number, to: Placement, dur: number): void => { b.moves.push({ t0, dur, kind: 'slide', to }); };
  // The wrong order: the app's features first, then users and webhooks, then the database shoved in underneath.
  const FEAT = B("my app's features");
  ar(FEAT, T.place[0], pose([TX, 0.25, 0], [0, 0, 0]));
  ar(B('users'), T.place[1], pose([TX - 0.04, 0.5 + 0.25, 0], [0, -0.06, 0]));
  ar(B('webhooks'), T.place[2], pose([TX + 0.05, 1.0 + 0.275, 0], [0, 0.05, 0]));
  ar(B('database'), T.dbArc, pose([TX - 2.3, 0.3, 0.15], [0, 0.12, 0]));
  slideTo(B('database'), T.slide[0], pose([TX - 0.95, 0.3, 0.15], [0, 0.05, 0]), T.slide[1] - T.slide[0]);
  fall(FEAT, T.tip, pose([TX + 0.95, 0.25, 0.8], [0, 0.5, 0]), 0.7);
  fall(B('webhooks'), T.tip + 0.05, pose([TX + 1.95, 1.15 / 2, -0.35], [0, 0.3, -Math.PI / 2]));
  fall(B('users'), T.tip + 0.1, pose([TX + 1.9, D / 2, 1.25], [Math.PI / 2, 0.9, 0]), 1.2);
  // The rebuild, in the right order.
  blocks.forEach((b, i) => ar(b, T.rebuild + i * T.gap, b.slot));
  const rebuilt = T.rebuild + (blocks.length - 1) * T.gap + T.arc;

  function poseAt(b: Block, t: number): Placement {
    let cur = b.start;
    for (const mv of b.moves) {
      if (t < mv.t0) break;
      const s = Math.min(1, (t - mv.t0) / mv.dur), from = cur;
      if (s >= 1) { cur = mv.to; continue; }
      const along = (k: 0 | 1 | 2): number => from.p[k] + (mv.to.p[k] - from.p[k]) * (mv.kind === 'fall' ? s : ease(s));
      const turn = (k: 0 | 1 | 2): number => from.r[k] + (mv.to.r[k] - from.r[k]) * (mv.kind === 'fall' ? Math.min(1, s * 1.3) : ease(s));
      let y = along(1);
      if (mv.kind === 'arc') y += Math.sin(Math.PI * s) * 1.3;
      if (mv.kind === 'fall') { const g = s * s; y = from.p[1] + (mv.to.p[1] - from.p[1]) * g + (s > 0.8 ? Math.sin((s - 0.8) / 0.2 * Math.PI) * 0.12 : 0); }
      return { p: [along(0), y, along(2)], r: [turn(0), turn(1), turn(2)] };
    }
    return cur;
  }

  // The clover: Fóir's symbol, extruded, lying flat.
  const cg = new THREE.ExtrudeGeometry(shapeFromPath(CLOVER), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 36 });
  cg.scale(2.35, 2.35, 1); cg.rotateX(-Math.PI / 2); cg.computeBoundingBox();
  const CL_MIN = bbox(cg).min.y, CL_TOP = bbox(cg).max.y;
  const clover = mesh(cg, lam(0x22583a), scene); clover.visible = false;
  // When the clover lands, the app's features burst out of the pile and sprinkle onto it.
  const SPRINKLE = ([[-0.9, -0.5, 0.38], [-0.35, 0.62, 0.32], [0.35, -0.85, 0.42], [0.85, 0.35, 0.34], [0.05, 0.05, 0.4], [-1.05, 0.35, 0.28], [1.1, -0.45, 0.3], [0.45, 0.95, 0.3]] as const)
    .map(([dx, dz, sz], i) => { const m = mesh(new RoundedBoxGeometry(sz, sz, sz, 2, 0.04), lam([0x5dc07d, 0x00a152, 0xa7e2b6][i % 3] ?? 0x5dc07d), scene); m.visible = false; return { m, dx, dz, sz, t0: T.land + 0.05 + i * 0.07, ry: i * 0.7 }; });
  const featTag = document.createElement('div'); featTag.className = 'tag'; featTag.textContent = "my app's features"; featTag.style.opacity = '0'; sceneLayer.appendChild(featTag);

  const bot = robot(scene, [1.1, 0, 0.95]); bot.g.rotation.y = 0.75;
  // Once Fóir has landed, the robot turns into an Ormitar.
  const o = character(scene, CAST.agent, [1.15, 0, 0.95]); o.show(false);
  const pawT = [new V3(), new V3()] as const;
  const CAM0 = new V3(2.0, 3.6, 14.6), LOOK = new V3(2.6, 2.0, 0), CAM1 = new V3(2.3, 8.6, 11.8), LOOK1 = new V3(3.0, 0.7, 0), look = new V3();
  cam.setViewOffset(W, H, -345, -40, W, H);
  const placing = [...T.place, T.dbArc, ...blocks.map((_, i) => T.rebuild + i * T.gap)];

  return {
    text: true, scene, cam, T,
    holds: [T.hold], beats: [0, T.tip + T.fall, T.hold, T.end],
    pickable: () => [t2() >= T.morph + 0.3 ? o.body : bot.body],
    jump() { o.jump(); },
    update({ t, dt, clock, ptr, hopClick }) {
      // As the clover lands the camera rises, so its four leaves read from above.
      const up = ease((t - T.land + 0.1) / 1.2);
      cam.position.lerpVectors(CAM0, CAM1, up); look.lerpVectors(LOOK, LOOK1, up);
      cam.position.x += ptr.x * 1.0; cam.position.y -= ptr.y * 0.45; cam.lookAt(look);
      // The clover falls, lands on the tower and presses it flat.
      const fallS = (t - T.drop) / (T.land - T.drop), sq = ease((t - T.land) / T.squash);
      const f = 1 - 0.87 * sq;
      clover.visible = t >= T.drop;
      const restY = TOWER * f - CL_MIN;
      clover.position.set(TX + 0.1, fallS < 1 ? 11 + (TOWER - CL_MIN - 11) * Math.max(0, fallS) ** 2 : restY + (t > T.land + T.squash ? hopAt(t - T.land - T.squash) * 0.25 : 0), 0);
      clover.rotation.y = fallS < 1 ? 0.9 * (1 - Math.max(0, fallS)) : 0;
      const top = clover.position.y + CL_TOP;
      FEAT.m.visible = t < T.land;
      for (const k of SPRINKLE) {
        const s = (t - k.t0) / 0.75; k.m.visible = s >= 0;
        if (s < 0) continue;
        const e = ease(Math.min(1, s)), end = [TX + 0.1 + k.dx, top + k.sz / 2, k.dz] as const, from = [TX, TOWER + 0.25, 0] as const;
        k.m.position.set(from[0] + (end[0] - from[0]) * e, from[1] + (end[1] - from[1]) * e + (s < 1 ? Math.sin(Math.PI * s) * 1.5 : 0), from[2] + (end[2] - from[2]) * e);
        const spin = 1 - Math.min(1, s); k.m.rotation.set(spin * 3, k.ry + spin * 4, 0);
      }
      for (const b of blocks) {
        const at = poseAt(b, t);
        let [x, y] = at.p; const z = at.p[2], [rx, ry, rz] = at.r;
        let sy = 1;
        if (t >= T.land) { x = TX + (x - TX) * (1 + 0.35 * sq); y = y * f; sy = f; }
        else if (t >= rebuilt && !reduce) { const k = (y / TOWER); x += Math.sin(clock * 1.7) * 0.05 * k; }
        b.m.position.set(x, y, z); b.m.rotation.set(rx, ry, rz + (t >= rebuilt && t < T.land && !reduce ? Math.sin(clock * 1.7) * 0.012 * (y / TOWER) : 0)); b.m.scale.set(1, sy, 1); b.txt.visible = sy > 0.5;
      }
      // The robot lifts for every block, slumps when the stack falls, and cheers at the end.
      const lifting = placing.some(x => t >= x - 0.1 && t < x + 0.45);
      const shove = t >= T.slide[0] && t < T.slide[1] + 0.2;
      const mood: Mood = t >= T.land ? 'happy' : t >= T.drop - 0.2 ? 'wide' : (t >= T.tip + 0.2 && t < T.rebuild) ? 'sad' : 'idle';
      bot.g.position.x = 1.1 + (shove ? 0.35 * Math.sin((t - T.slide[0]) / (T.slide[1] - T.slide[0] + 0.2) * Math.PI) : 0);
      bot.pose({ clock, mood, lift: lifting ? 1 : shove ? 0.4 : 0, hop: hopClick, lean: mood === 'sad' ? 0.06 : 0 });
      // The morph: the robot spins down to nothing and the Ormitar spins up in its place.
      const out = ease((t - T.morph) / 0.3), inn = (t - T.morph - 0.25) / 0.4;
      const grow = inn <= 0 ? 0 : inn >= 1 ? 1 : 1 + 2.70158 * Math.pow(inn - 1, 3) + 1.70158 * Math.pow(inn - 1, 2);
      bot.g.scale.setScalar(Math.max(0.001, 1 - out)); bot.g.rotation.y = 0.75 + out * 6; bot.g.visible = out < 1;
      o.show(grow > 0);
      if (grow > 0) {
        o.g.scale.setScalar(Math.max(0.001, grow * 1.2));
        const hop = hopAt(t - T.hop) + hopClick;
        o.pose({ clock, faceY: 0.55 - (1 - Math.min(1, inn)) * 4, typing: false, attending: false, happy: true, hop, wink: false, ptr });
        o.movePaws([o.rest(0, hop, pawT[0]), o.rest(1, hop, pawT[1])], dt);
      }
    },
    pin() {
      const st = t2() >= T.land + 0.9 ? toStage(cam, scene, TX + 0.1, clover.position.y + CL_TOP + 0.95, 0) : null;
      featTag.style.opacity = st ? '1' : '0';
      if (st) featTag.style.transform = `translate(${st[0] - featTag.offsetWidth / 2}px, ${st[1] - 19}px)`;
    },
  };
});
