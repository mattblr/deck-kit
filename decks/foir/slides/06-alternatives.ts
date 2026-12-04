/* Slide 6: why not the alternatives, or the labs themselves? A camera travels along four small scenes:
   a builder's glass case fed with coins, a flat-pack of parts, a "sign in with Claude" gate, and the
   Fóir clover. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, hopAt, bbox, findAll, playhead as t2, world, mesh, lam, basic, tagger, placer, faceText, shapeFromPath, headline, character, robot, defineSlide, Headline, type Character, type Vec3 } from '@engine';
import { CAST, CLOVER, logo, LogoName } from '../brand';
import './06-alternatives.css';

const Item = z.object({ logos: z.array(LogoName).min(1), name: z.string(), text: z.string() });
const Copy = z.object({
  headline: Headline,
  /** One per stop, in the order the camera visits them. */
  items: z.tuple([Item, Item, Item, Item]),
});

type XZ = readonly [number, number];

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 'mid' })}
    <ul class="alts">${copy.items.map(it => `<li><span class="who">${it.logos.map(k => `<span class="tile">${logo(k)}</span>`).join('')}${esc(it.name)}</span><p>${esc(it.text)}</p></li>`).join('')}</ul>`;
  const items = findAll(copyLayer, '.alts li');

  const { scene, cam } = world();
  const X = [-9, -3, 3, 9] as const, P0 = 0.12;
  const T = { s: [0.3, 3.0, 6.1, 9.2] as const, move: 1.1, hold: [2.6, 5.7, 8.8] as const, parts: 0.42, end: 11.4 };
  const v1 = new V3(), v2 = new V3();
  const tag = tagger(sceneLayer);
  const plinth = (x: number): THREE.Mesh => mesh(new THREE.CylinderGeometry(2.25, 2.35, P0, 48), lam(0xe8ebe3), scene, [x, P0 / 2, 0]);
  const phoneAt = (x: number, y: number, z: number): { g: THREE.Group; screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> } => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    mesh(new RoundedBoxGeometry(0.7, 1.25, 0.1, 2, 0.05), lam(0x18221b), g, [0, 0.63, 0]);
    const screen = mesh(new THREE.PlaneGeometry(0.58, 1.05), basic(0xf2f3ee), g, [0, 0.65, 0.052]);
    return { g, screen };
  };

  // 1. The builders: the app sealed in their case, every change a coin in the slot.
  plinth(X[0]);
  const case1 = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.7, 2.1, 1.4)), new THREE.LineBasicMaterial({ color: 0x00a152 }));
  case1.position.set(X[0], P0 + 1.05, 0); scene.add(case1);
  const app1 = phoneAt(X[0], P0, -0.05);
  mesh(new THREE.BoxGeometry(0.46, 0.07, 0.1), lam(0x18221b), scene, [X[0] + 0.45, P0 + 0.45, 0.72]);
  const bot1 = robot(scene, [X[0] + 2.0, 0, 1.0]); bot1.g.rotation.y = -0.9;
  const coins = [0, 1].map(() => { const m = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 20), basic(0x00a152), scene); m.rotation.x = Math.PI / 2; m.castShadow = false; return m; });
  const SCREENS = [0xf2f3ee, 0xd9eedf, 0xcbddcf, 0xa7e2b6].map(c => new THREE.Color(c));
  const tagPaid = tag('paid prompt');

  // 2. The parts: a flat-pack, and the robot building the wobbly stack again, with the access rules still missing.
  plinth(X[1]);
  const box = new THREE.Group(); box.position.set(X[1] - 1.1, P0, 0.35); box.rotation.y = 0.3; scene.add(box);
  const card = lam(0xc2cabb);
  mesh(new THREE.BoxGeometry(1.2, 0.04, 0.9), card, box, [0, 0.02, 0]);
  mesh(new THREE.BoxGeometry(1.2, 0.5, 0.04), card, box, [0, 0.25, -0.45]); mesh(new THREE.BoxGeometry(1.2, 0.5, 0.04), card, box, [0, 0.25, 0.45]);
  mesh(new THREE.BoxGeometry(0.04, 0.5, 0.9), card, box, [-0.6, 0.25, 0]); mesh(new THREE.BoxGeometry(0.04, 0.5, 0.9), card, box, [0.6, 0.25, 0]);
  const flap = mesh(new THREE.BoxGeometry(1.2, 0.03, 0.45), card, box, [0, 0.5, 0.68]); flap.rotation.x = 0.5;
  const PARTS = [['database', 1.15, 0.42, 0xe8ebe3, 0], ['sign-in', 0.85, 0.36, 0xcbddcf, -0.12], ['functions', 1.0, 0.36, 0xe8ebe3, 0.1]] as const;
  let ph = 0;
  const parts = PARTS.map(([name, w, h, col, dx], i) => {
    const m = mesh(new RoundedBoxGeometry(w, h, 0.7, 2, 0.04), lam(col), scene);
    const txt = faceText(m, name, w * 0.96, h * 0.9, 0.354);
    const from: Vec3 = [X[1] - 1.1, P0 + 0.3, 0.35], to: Vec3 = [X[1] + 0.55 + dx, P0 + ph + h / 2, 0];
    ph += h;
    return { m, txt, from, to, t0: T.s[1] + 0.6 + i * T.parts };
  });
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.05, 0.36, 0.7)), new THREE.LineBasicMaterial({ color: 0x00a152 }));
  scene.add(ghost);
  const tagGhost = tag('access rules ?', 'tag plot ghost');
  const bot2 = robot(scene, [X[1] + 2.1, 0, 1.0]); bot2.g.rotation.y = -0.8;

  // 3. The labs: the app behind a gate that only lets in people with a Claude account.
  plinth(X[2]);
  phoneAt(X[2], P0, -0.9);
  const gate = new THREE.Group(); gate.position.set(X[2], P0, 0.55); scene.add(gate);
  const post = lam(0x2a3d2f), lintelM = lam(0x2a3d2f), lintelOk = lam(0x00a152), lintelNo = lam(0x8a9488);
  for (const dx of [-0.6, 0.6]) mesh(new THREE.BoxGeometry(0.12, 1.25, 0.12), post, gate, [dx, 0.62, 0]);
  const lintel = mesh(new THREE.BoxGeometry(1.36, 0.16, 0.16), lintelM, gate, [0, 1.3, 0]);
  const tagGate = tag(`<span class="tile">${logo('claude')}</span>sign in with Claude`, 'tag');
  // First the maker walks through: fine for a prototype. Then real customers queue, and most are turned away.
  const QUEUE = [CAST.rep, CAST.visitor, CAST.manager, CAST.rep2].map((who, i) => ({ o: character(scene, who, [X[2] + 1.5, P0, 2.0], 0.4), pass: i === 2, off: i * 0.95, face: 0 }));
  const S: XZ = [X[2] + 1.75, 2.0], G: XZ = [X[2], 1.15], IN: XZ = [X[2], -0.2], AWAY: XZ = [X[2] + 1.9, 0.55], HOME: XZ = [X[2] + 0.5, -0.35];
  const QP = 3.8, MAKER = T.s[2] + 0.7, CUST = T.s[2] + 2.5;
  const maker = character(scene, CAST.founder, [S[0], P0, S[1]], 0.4);
  const tagProto = tag('fine for a prototype');
  let kq: number | null = null;

  // 4. Fóir: the clover, the app on it, any agent beside it, and people walking straight on.
  const cg = new THREE.ExtrudeGeometry(shapeFromPath(CLOVER), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 });
  cg.scale(2.25, 2.25, 1); cg.rotateX(-Math.PI / 2); cg.computeBoundingBox();
  const cb = bbox(cg);
  mesh(cg, lam(0x22583a), scene, [X[3], -cb.min.y, 0]);
  const CT = cb.max.y - cb.min.y;
  phoneAt(X[3] + 0.1, CT, -0.75);
  const agent = character(scene, CAST.agent, [X[3] - 1.05, CT, -0.45], 0.5);
  const walkers = ([[CAST.founder, -0.9, 0.85], [CAST.rep, 0.05, 1.05], [CAST.visitor, 1.0, 0.7]] as const).map(([who, dx, dz], i) => {
    const from: XZ = [X[3] + dx * 0.6, 3.2], to: XZ = [X[3] + dx, dz];
    return { o: character(scene, who, [X[3] + dx, CT, 3.1], 0.4), from, to, t0: T.s[3] + 0.5 + i * 0.3 };
  });
  const CHIPS: readonly (readonly [LogoName, string, number, number])[] = [['claude', 'Claude', -2.3, -1.4], ['openai', 'ChatGPT', 2.3, -1.4], ['codex', 'Codex', -2.4, 1.3], ['terminal', 'Any agent', 2.4, 1.3]];
  const chips = CHIPS.map(([k, n, dx, dz]) => ({ el: tag(`<span class="tile ${k}">${logo(k)}</span>${n}`, 'tag'), p: [X[3] + dx, CT + 0.2, dz] as const }));

  const look = new V3(), CAMY = 5.4, CAMZ = 13.2;
  const k0: (number | null)[] = [null, null, null, null];
  const place = placer(cam, scene);
  const idle = (o: Character, hop: number, dt: number): void => o.movePaws([o.rest(0, hop, v1), o.rest(1, hop, v2)], dt);

  return {
    text: true, scene, cam, T,
    holds: T.hold, beats: [0, ...T.hold, T.end],
    pickable: () => [bot1.body, bot2.body],
    jump() { [...QUEUE.map(q => q.o), maker, agent, ...walkers.map(w => w.o)].forEach(o => o.jump()); },
    update({ t, dt, clock, ptr, hopClick }) {
      // The camera moves from stop to stop.
      const stop = t >= T.s[3] ? 3 : t >= T.s[2] ? 2 : t >= T.s[1] ? 1 : 0;
      let cx: number = X[0];
      for (let i = 1; i < 4; i++) cx += ((X[i] ?? 0) - (X[i - 1] ?? 0)) * ease((t - (T.s[i] ?? 0)) / T.move);
      cam.position.set(cx + 0.4 + ptr.x * 1.0, CAMY - ptr.y * 0.45, CAMZ); look.set(cx, 0.9, 0.2); cam.lookAt(look);
      cam.setViewOffset(W, H, 230, -165, W, H);
      items.forEach((el, i) => { el.classList.toggle('on', i === stop && t >= (T.s[i] ?? 0) + (i ? T.move * 0.6 : 0)); el.classList.toggle('past', i < stop); });
      T.s.forEach((s, i) => { if (t >= s && k0[i] === null) k0[i] = clock; if (t < s) k0[i] = null; });

      // 1. A coin for every change.
      const kc = k0[0] ?? null, live1 = kc !== null && !reduce;
      coins.forEach((c, j) => {
        const u = live1 ? ((clock - kc) / 1.6 + j * 0.5) % 1 : -1;
        c.visible = u >= 0 && u < 0.4;
        if (c.visible) { const s = u / 0.4; c.position.set(X[0] + 1.75 + (X[0] + 0.45 - (X[0] + 1.75)) * s, 1.25 + (P0 + 0.5 - 1.25) * s + Math.sin(Math.PI * s) * 0.6, 1.0 + (0.72 - 1.0) * s); c.rotation.z = s * 6; }
      });
      const changes = live1 ? Math.floor((clock - kc) / 0.8) : 0;
      const col = SCREENS[changes % SCREENS.length];
      if (col) app1.screen.material.color.copy(col);
      const lift1 = live1 && ((clock - kc) / 0.8) % 1 < 0.35;
      bot1.pose({ clock, mood: 'happy', lift: lift1 ? 0.8 : 0.1, hop: hopClick, lean: 0 });

      // 2. Parts out of the box onto a wobbly stack; the access rules never arrive.
      let lift2 = 0;
      parts.forEach((p, i) => {
        const s = ease((t - p.t0) / 0.5);
        const wob = s >= 1 && !reduce ? Math.sin(clock * 1.8 + i) * 0.035 * (i + 1) : 0;
        p.m.visible = t >= p.t0 - 0.05;
        p.m.position.set(p.from[0] + (p.to[0] - p.from[0]) * s + wob, p.from[1] + (p.to[1] - p.from[1]) * s + Math.sin(Math.PI * s) * 1.0, p.from[2] + (p.to[2] - p.from[2]) * s);
        p.m.rotation.z = wob * 0.4;
        if (t >= p.t0 - 0.1 && t < p.t0 + 0.4) lift2 = 1;
      });
      const gShow = t >= T.s[1] + 0.6 + 3 * T.parts + 0.3;
      ghost.visible = gShow; ghost.position.set(X[1] + 0.6, P0 + ph + 0.55 + (reduce ? 0 : Math.sin(clock * 2) * 0.06), 0);
      bot2.pose({ clock, mood: gShow ? 'wide' : 'idle', lift: lift2, hop: hopClick, lean: 0 });

      // 3. The gate: Claude accounts pass, everyone else is turned away. It keeps going while you talk.
      let gateState = 0;
      const mt = t - MAKER;
      let mx = S[0] - 0.4, mz = S[1] + 0.5, mmove = false, mface = -0.6;
      const mseg = (a: XZ, b: XZ, s: number): void => { mx = a[0] + (b[0] - a[0]) * s; mz = a[1] + (b[1] - a[1]) * s; mmove = true; mface = Math.atan2(b[0] - a[0], b[1] - a[1]); };
      if (mt >= 0 && mt < 1.0) mseg([S[0] - 0.4, S[1] + 0.5], G, mt / 1.0);
      else if (mt >= 1.0 && mt < 1.6) { mseg(G, HOME, (mt - 1.0) / 0.6); if (mt < 1.35) gateState = 1; }
      else if (mt >= 1.6) { mx = HOME[0]; mz = HOME[1]; mface = 0.3; }
      maker.show(t >= T.s[2] - 0.3);
      maker.g.position.set(mx, P0, mz);
      const mh = mmove ? Math.abs(Math.sin(clock * 11)) * 0.06 : 0;
      maker.pose({ clock, faceY: mface, typing: false, attending: false, happy: true, hop: mh, wink: false, ptr });
      idle(maker, mh, dt);
      if (t >= CUST && kq === null) kq = clock;
      if (t < CUST) kq = null;
      for (const q of QUEUE) {
        const u = kq === null || reduce ? -1 : ((clock - kq) + q.off) % QP;
        let x = S[0], z = S[1], moving = false, show = true, hop = 0;
        const seg = (a: XZ, b: XZ, s: number): void => { x = a[0] + (b[0] - a[0]) * s; z = a[1] + (b[1] - a[1]) * s; moving = true; q.face = Math.atan2(b[0] - a[0], b[1] - a[1]); };
        if (u < 0) { x = S[0] + q.off * 0.35; z = S[1] + q.off * 0.25; }
        else if (u < 1.4) seg(S, G, u / 1.4);
        else if (q.pass) { if (u < 2.2) { seg(G, IN, (u - 1.4) / 0.8); if (u < 1.7) gateState = 1; } else show = false; }
        else if (u < 1.75) { x = G[0]; z = G[1] + (u - 1.4) * 0.6; hop = hopAt((u - 1.4) * 1.5) * 0.45; gateState = gateState || -1; }
        else if (u < 2.8) seg([G[0], G[1] + 0.21], AWAY, (u - 1.75) / 1.05);
        else show = false;
        q.o.show(show); if (!show) continue;
        q.o.g.position.set(x, P0, z);
        const hh = hop + (moving ? Math.abs(Math.sin(clock * 11)) * 0.06 : 0);
        q.o.pose({ clock, faceY: moving ? q.face : -0.4, typing: false, attending: false, happy: hop === 0, hop: hh, wink: false, ptr });
        idle(q.o, hh, dt);
      }
      lintel.material = gateState === 1 ? lintelOk : gateState === -1 ? lintelNo : lintelM;

      // 4. Fóir: people walk straight on; the agent works beside the app.
      for (const w of walkers) {
        const s = ease((t - w.t0) / 1.1), moving = s > 0 && s < 1;
        w.o.show(t >= T.s[3] - 0.3);
        w.o.g.position.set(w.from[0] + (w.to[0] - w.from[0]) * s, CT, w.from[1] + (w.to[1] - w.from[1]) * s);
        const hh = (moving ? Math.abs(Math.sin(clock * 11)) * 0.06 : 0) + hopClick * 0.4;
        w.o.pose({ clock, faceY: moving ? Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]) : 0.1, typing: false, attending: false, happy: true, hop: hh, wink: false, ptr });
        idle(w.o, hh, dt);
      }
      agent.pose({ clock, faceY: 0.5, typing: k0[3] !== null, attending: false, happy: true, hop: 0, wink: false, ptr });
      idle(agent, 0, dt);
      scene.updateMatrixWorld();
    },
    pin() {
      const t = t2();
      place(tagPaid, [X[0] + 0.45, P0 + 0.95, 0.75], t >= T.s[0] + 0.6 && t < T.s[1] + 0.6);
      place(tagGhost, [X[1] + 0.6, P0 + ph + 1.05, 0], ghost.visible && t < T.s[2] + 0.6);
      place(tagGate, [X[2], P0 + 1.75, 0.55], t >= T.s[2] + T.move * 0.6 && t < T.s[3] + 0.6);
      place(tagProto, [X[2] + 1.2, P0 + 1.25, 1.4], t >= MAKER + 0.2 && t < CUST);
      chips.forEach((c, i) => place(c.el, c.p, t >= T.s[3] + 0.9 + i * 0.12));
      parts.forEach(p => { p.txt.visible = t < T.s[2] + 0.8; });
    },
  };
});
