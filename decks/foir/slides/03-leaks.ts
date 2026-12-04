/* Slide 3: building got cheap, running an app safely didn't. The robot stamps out apps until the floor is
   a city of them, and some start spilling their data. The robot keeps smiling. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, backOut, findAll, world, lam, basic, headline, robot, defineSlide, Headline } from '@engine';
import './03-leaks.css';

const Stat = z.object({
  figure: z.string(),
  text: z.string(),
  source: z.string(),
  /** A quotation rather than a number: set smaller. */
  quote: z.boolean().optional(),
});
const Copy = z.object({
  headline: Headline,
  /** One figure per beat, left to right. */
  stats: z.tuple([Stat, Stat, Stat]),
});

interface Spot { x: number; z: number; ry: number; d: number; h: number; t: number }

export default defineSlide(Copy, ({ copy, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 'wide' })}
    <ul class="stats">${copy.stats.map(s => `<li class="stat${s.quote ? ' q' : ''}"><b>${esc(s.figure)}</b><span>${esc(s.text)}</span><small>${esc(s.source)}</small></li>`).join('')}</ul>`;
  const statEls = findAll(copyLayer, '.stat');

  const { scene, cam } = world();
  const T = { grow0: 0.3, grow: 5.2, p: 2.4, stat1: 3.4, hold1: 6.0, leak: 6.2, stat2: 6.8, hold2: 8.2, stat3: 8.4, end: 9.4 };
  const bot = robot(scene, [-4.3, 0, 1.3]); bot.g.rotation.y = 0.55;
  // The field of apps: small phones, appearing outward from the robot, slowly and then all at once.
  const spots: Spot[] = [];
  for (let x = -8.4; x <= 8.4; x += 0.6) for (let z = -5.0; z <= 1.7; z += 0.62) {
    const ex = x / 8.6, ez = (z + 1.65) / 3.5;
    if (ex * ex + ez * ez > 1) continue;
    const jx = Math.sin(x * 12.9 + z * 78.2) * 0.12, jz = Math.sin(x * 39.3 + z * 11.1) * 0.12;
    if (Math.hypot(x + jx + 4.3, z + jz - 1.3) < 1.1) continue;
    spots.push({ x: x + jx, z: z + jz, ry: Math.sin(x * 7.1 + z * 3.3) * 0.25, d: Math.hypot(x + 4.3, z - 1.3), h: (Math.sin(x * 91.7 + z * 47.3) * 43758.5453) % 1, t: 0 });
  }
  spots.sort((a, b) => a.d - b.d);
  const N = spots.length;
  spots.forEach((s, k) => { s.t = T.grow0 + T.grow * Math.pow(k / N, 1 / T.p); });
  const bodyM = new THREE.InstancedMesh(new RoundedBoxGeometry(0.34, 0.56, 0.08, 2, 0.03), lam(0x18221b), N);
  const scrM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.27, 0.45), basic(0xffffff), N);
  bodyM.castShadow = true; scene.add(bodyM, scrM);
  // The leaking ones: 62% of them, as in the figure, each spilling a few pages; they go dark across the city over a second or so.
  const leaks = spots.map((s, k) => ({ s, k, u: Math.abs(s.h) })).filter(({ u }) => u < 0.62);
  const PAGES = 3;
  const pageM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.25), new THREE.MeshBasicMaterial({ color: 0xa7e2b6, side: THREE.DoubleSide }), leaks.length * PAGES);
  scene.add(pageM);
  const dull = new THREE.Color(0x2a3d2f), lit = new THREE.Color(0xf2f3ee);
  for (let k = 0; k < N; k++) scrM.setColorAt(k, lit);   // every screen gets a colour, or the unset ones draw black
  const M = new THREE.Matrix4(), S = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), pv = new V3(), sv = new V3();
  S.makeTranslation(0, 0, 0.043);
  const CAM0 = { pos: new V3(-2.4, 4.0, 12.6), look: new V3(-4.0, 1.0, 1.1) }, CAM1 = { pos: new V3(0.2, 11.0, 13.6), look: new V3(0.2, 0, -1.7) };
  const look = new V3();

  return {
    scene, cam, T,
    holds: [T.hold1, T.hold2], beats: [0, T.hold1, T.hold2, T.end],
    pickable: () => [bot.body],
    update({ t, clock, ptr, hopClick }) {
      const c = ease((t - T.grow0) / (T.grow + 0.4));
      cam.position.lerpVectors(CAM0.pos, CAM1.pos, c); look.lerpVectors(CAM0.look, CAM1.look, c);
      cam.position.x += ptr.x * 1.0; cam.position.y -= ptr.y * 0.45; cam.lookAt(look);
      cam.setViewOffset(W, H, -60 * (1 - c), -150 - 75 * c, W, H);
      const shows = [T.stat1, T.stat2, T.stat3];
      statEls.forEach((el, i) => el.classList.toggle('in', t >= (shows[i] ?? Infinity)));
      // The robot stamps, faster as the city grows, and never notices the leaks.
      const rate = 5 + 22 * c, stamping = t >= T.grow0 && t < T.grow0 + T.grow + 0.3;
      bot.pose({ clock, mood: 'happy', lift: stamping ? (Math.sin(clock * rate) > 0 ? 0.9 : 0.2) : 0, hop: hopClick, lean: 0 });
      // The apps pop up from the floor.
      spots.forEach((s, k) => {
        const g = reduce && t >= T.end ? 1 : backOut((t - s.t) / 0.3);
        e3.set(0, s.ry, 0); q.setFromEuler(e3);
        pv.set(s.x, 0.28 * Math.max(g, 0.001), s.z); sv.setScalar(Math.max(g, 0.001));
        M.compose(pv, q, sv); bodyM.setMatrixAt(k, M); M.multiply(S); scrM.setMatrixAt(k, M);
      });
      bodyM.instanceMatrix.needsUpdate = true; scrM.instanceMatrix.needsUpdate = true;
      // The leaks: their screens dim and pages stream out, on the wall clock so they keep going while you talk.
      leaks.forEach(({ s, k, u }, i) => {
        const on = t >= T.leak + u * 1.6;
        scrM.setColorAt(k, on ? dull : lit);
        for (let j = 0; j < PAGES; j++) {
          const idx = i * PAGES + j, ph = ((reduce ? 0.5 : clock * 0.55) + j / PAGES + i * 0.137) % 1, a = i * 2.1 + j * 1.3;
          const vis = on ? 1 - Math.max(0, (ph - 0.8) / 0.2) : 0;
          e3.set(ph * 5 + j, ph * 3 + a, ph * 2); q.setFromEuler(e3);
          pv.set(s.x + Math.cos(a) * 0.7 * ph, 0.62 + ph * 1.5, s.z + Math.sin(a) * 0.45 * ph); sv.setScalar(Math.max(0.001, vis));
          M.compose(pv, q, sv); pageM.setMatrixAt(idx, M);
        }
      });
      if (scrM.instanceColor) scrM.instanceColor.needsUpdate = true;
      pageM.instanceMatrix.needsUpdate = true;
    },
    pin() {},
  };
});
