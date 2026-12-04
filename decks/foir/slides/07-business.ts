/* Slide 7: we charge for running apps, not for building them. On the left, a builder's furnace burns model
   tokens and keeps about a third. On the right, apps run on the Fóir clover, metered by what they hold
   and who signs in, built on the customer's own model. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, bbox, find, findAll, playhead as t2, world, mesh, lam, basic, tagger, placer, shapeFromPath, headline, robot, defineSlide, Headline } from '@engine';
import { CLOVER, logo } from '../brand';
import './07-business.css';

const Card = z.object({ title: z.string(), text: z.string() });
const Copy = z.object({
  headline: Headline,
  /** The first card comes with the furnace, the second with the meters. */
  cards: z.tuple([Card, Card]),
  /** The line that comes as the clover fills up. */
  close: z.string(),
});

interface Meter { g: THREE.Group; meter: THREE.Mesh }

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 's7' })}
    <div class="pair">${copy.cards.map(c => `<div class="card"><b>${esc(c.title)}</b><span>${esc(c.text)}</span></div>`).join('')}</div>
    <p class="grow7">${esc(copy.close)}</p>`;
  const [cardA, cardB] = findAll(copyLayer, '.card'), growEl = find(copyLayer, '.grow7');
  if (!cardA || !cardB) throw new Error('Slide 7 needs two cards.');

  const { scene, cam } = world();
  const T = { coins: 0.5, stat1: 1.0, hold1: 3.2, apps: 3.4, meters: 4.0, stat2: 4.6, hold2: 6.2, grow: 6.4, end: 8.8 };
  const P0 = 0.12, FX = 3.1, SC = 2.45;
  const tag = tagger(sceneLayer);
  // Left: the builder's furnace. Coins in, about a third out.
  mesh(new THREE.CylinderGeometry(2.6, 2.7, P0, 48), lam(0xe8ebe3), scene, [-3.0, P0 / 2, 0]);
  const furnace = new THREE.Group(); furnace.position.set(-3.0, P0, -0.1); scene.add(furnace);
  mesh(new RoundedBoxGeometry(1.7, 1.5, 1.3, 2, 0.1), lam(0x2a3d2f), furnace, [0, 0.75, 0]);
  mesh(new THREE.BoxGeometry(0.7, 0.45, 0.05), basic(0x0f1a13), furnace, [-0.2, 0.85, 0.66]);
  const glow = mesh(new THREE.BoxGeometry(0.6, 0.12, 0.04), basic(0x00a152), furnace, [-0.2, 0.68, 0.67]); glow.castShadow = false;
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 12), lam(0x2a3d2f), furnace, [0.45, 1.9, -0.2]);
  mesh(new THREE.BoxGeometry(0.5, 0.08, 0.6), lam(0x18221b), furnace, [1.05, 0.35, 0.2]);
  const bot = robot(scene, [-5.0, 0, 0.9]); bot.g.rotation.y = 0.9;
  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 18), coinM = basic(0x00a152);
  const flying = Array.from({ length: 9 }, () => { const m = mesh(coinGeo, coinM, scene); m.castShadow = false; return m; });
  const stack = Array.from({ length: 10 }, (_, i) => { const m = mesh(coinGeo, coinM, scene, [-1.65, P0 + 0.02 + i * 0.038, 0.35]); m.castShadow = false; return m; });
  const HAND = new V3(-4.55, 1.35, 0.85), MOUTH = new V3(-3.2, P0 + 0.85, 0.55), OUT = new V3(-1.95, P0 + 0.45, 0.3), KEPT = new V3(-1.65, P0 + 0.4, 0.35);
  const tagTokens = tag('model tokens');

  // Right: the Fóir clover, apps metered by what they hold and who signs in.
  const cg = new THREE.ExtrudeGeometry(shapeFromPath(CLOVER), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 });
  cg.scale(SC, SC, 1); cg.rotateX(-Math.PI / 2); cg.computeBoundingBox();
  const cb = bbox(cg);
  mesh(cg, lam(0x22583a), scene, [FX, -cb.min.y, 0]);
  const CT = cb.max.y - cb.min.y;
  const APPS = ([[-1.0, -0.9], [0.35, -1.05], [1.25, -0.2], [-1.2, 0.55], [0.2, 0.75]] as const).map(([dx, dz], i) => {
    const g = new THREE.Group(); g.position.set(FX + dx, CT, dz); g.rotation.y = -0.15 + i * 0.07; scene.add(g);
    mesh(new RoundedBoxGeometry(0.42, 0.72, 0.07, 2, 0.03), lam(0x18221b), g, [0, 0.36, 0]);
    mesh(new THREE.PlaneGeometry(0.34, 0.6), basic(0xf2f3ee), g, [0, 0.37, 0.037]);
    const meter: THREE.Mesh = mesh(new THREE.BoxGeometry(0.09, 1, 0.09), lam(0x5dc07d), g, [0.34, 0.5, 0]);
    return { g, meter, i };
  });
  // The customer's own model does the building, down a cable.
  const chip = new THREE.Group(); chip.position.set(FX + 2.25, P0, -2.45); scene.add(chip);
  mesh(new RoundedBoxGeometry(0.9, 0.3, 0.9, 2, 0.08), lam(0xe8ebe3), chip, [0, 0.15, 0]);
  const cable = new THREE.CatmullRomCurve3([new V3(FX + 1.9, P0 + 0.12, -2.15), new V3(FX + 1.55, 0.06, -1.75), new V3(FX + 1.1, 0.08, -1.35)]);
  mesh(new THREE.TubeGeometry(cable, 30, 0.04, 6, false), lam(0x2a3d2f), scene);
  const pulse = mesh(new THREE.SphereGeometry(0.09, 10, 8), basic(0x00a152), scene); pulse.castShadow = false;
  const tagModel = tag(`<span class="tile">${logo('claude')}</span>their own Claude or ChatGPT`, 'tag'), tagMeter = tag('records and users'), tagPlan = tag('one plan');
  // Growth: every app an agent builds is one more backend to run, so the clover fills up.
  const outline = shapeFromPath(CLOVER).getPoints(60).map(p => [p.x * SC, -p.y * SC] as const);
  const inside = (x: number, z: number): boolean => {
    let c = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i], b = outline[j];
      if (!a || !b) continue;
      const [xi, zi] = a, [xj, zj] = b;
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const MORE: (Meter & { d: number; h: number })[] = [];
  for (let x = -1.95; x <= 1.95; x += 0.5) for (let z = -1.95; z <= 1.95; z += 0.5) {
    if (!([[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]] as const).every(([dx, dz]) => inside(x + dx, z + dz))) continue;
    if (APPS.some(p => Math.hypot(p.g.position.x - FX - x, p.g.position.z - z) < 0.5)) continue;
    const g = new THREE.Group(); g.position.set(FX + x, CT, z); g.rotation.y = Math.sin(x * 9 + z * 5) * 0.2; g.visible = false; scene.add(g);
    mesh(new RoundedBoxGeometry(0.3, 0.52, 0.06, 2, 0.025), lam(0x18221b), g, [0, 0.26, 0]);
    mesh(new THREE.PlaneGeometry(0.24, 0.43), basic(0xf2f3ee), g, [0, 0.27, 0.031]);
    const meter = mesh(new THREE.BoxGeometry(0.07, 1, 0.07), lam(0x5dc07d), g, [0.25, 0.5, 0]);
    MORE.push({ g, meter, d: Math.hypot(x, z), h: Math.abs(Math.sin(x * 31 + z * 17)) });
  }
  MORE.sort((p, q) => p.d - q.d);
  const CAM = new V3(0.2, 5.6, 14.4), LOOK = new V3(0.1, 0.8, 0.2);
  let k0: number | null = null;
  const place = placer(cam, scene);

  return {
    scene, cam, T,
    holds: [T.hold1, T.hold2], beats: [0, T.hold1, T.hold2, T.end],
    pickable: () => [bot.body],
    update({ t, clock, ptr, hopClick }) {
      cam.position.set(CAM.x + ptr.x * 1.0, CAM.y - ptr.y * 0.45, CAM.z); cam.lookAt(LOOK); cam.setViewOffset(W, H, -20, -195, W, H);
      cardA.classList.toggle('in', t >= T.stat1); cardB.classList.toggle('in', t >= T.stat2); growEl.classList.toggle('in', t >= T.grow + 0.4);
      // The furnace: a coin every third of a second, one in three makes it out. On the wall clock, so it keeps burning while you talk.
      if (t >= T.coins && k0 === null) k0 = clock;
      if (t < T.coins) k0 = null;
      const e = k0 === null || reduce ? -1 : clock - k0, every = 0.34, spawned = e < 0 ? 0 : Math.floor(e / every);
      flying.forEach((c, j) => {
        const idx = spawned - j, age = e - idx * every;
        c.visible = false;
        if (e < 0 || idx < 0) return;
        if (age >= 0 && age < 0.5) { const s = age / 0.5; c.position.lerpVectors(HAND, MOUTH, s); c.position.y += Math.sin(Math.PI * s) * 0.5; c.rotation.set(s * 6, 0, s * 3); c.visible = true; }
        else if (idx % 3 === 0 && age >= 0.7 && age < 1.1) { const s = (age - 0.7) / 0.4; c.position.lerpVectors(OUT, KEPT, s); c.rotation.set(0, 0, 0); c.visible = true; }
      });
      const kept = Math.min(stack.length, Math.max(0, Math.floor((spawned - 3) / 3)));
      stack.forEach((c, i) => { c.visible = i < kept; });
      glow.material.color.set(e >= 0 && (e % 0.34) < 0.17 ? 0x5dc07d : 0x00a152);
      bot.pose({ clock, mood: 'happy', lift: e >= 0 && (e % every) < every * 0.45 ? 0.9 : 0.15, hop: hopClick, lean: 0 });

      // Fóir: the apps arrive, their meters rise and keep breathing.
      APPS.forEach(a => {
        const g = ease((t - T.apps - a.i * 0.14) / 0.35); a.g.visible = g > 0; a.g.scale.setScalar(Math.max(0.001, g));
        const h = 0.15 + 0.75 * ease((t - T.meters - a.i * 0.12) / 1.4) + (reduce ? 0 : Math.sin(clock * 1.7 + a.i) * 0.04);
        a.meter.scale.y = Math.max(0.05, h); a.meter.position.y = h / 2 + 0.02;
      });
      const live = t >= T.apps + 0.4;
      pulse.visible = live && !reduce; if (pulse.visible) pulse.position.copy(cable.getPointAt((clock * 0.7) % 1));
      // Growth: more apps arrive across the clover, each with its own meter.
      MORE.forEach((m, i) => {
        const g = ease((t - T.grow - i * 0.07) / 0.3); m.g.visible = g > 0; m.g.scale.setScalar(Math.max(0.001, g));
        const h = 0.05 + (0.15 + 0.6 * m.h) * ease((t - T.grow - i * 0.07 - 0.2) / 0.8) + (reduce ? 0 : Math.sin(clock * 1.7 + i) * 0.03);
        m.meter.scale.y = Math.max(0.05, h); m.meter.position.y = h / 2 + 0.02;
      });
      scene.updateMatrixWorld();
    },
    pin() {
      const t = t2();
      place(tagTokens, [-3.0, P0 + 2.75, -0.1], t >= T.coins);
      place(tagModel, [FX + 2.25, P0 + 0.85, -2.45], t >= T.apps + 0.4);
      place(tagMeter, [FX - 2.1, CT + 1.15, 0.7], t >= T.meters + 0.5);
      place(tagPlan, [FX + 1.3, CT * 0.5, 2.35], t >= T.grow + 0.6, 0);
    },
  };
});
