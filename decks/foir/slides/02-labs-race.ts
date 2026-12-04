/* Slide 2: building an app went from £30,000 to a message in a chat; the labs race to be the builder. */
import { z } from 'zod';
import { THREE, RoundedBoxGeometry, V3, W, H, reduce, esc, ease, hopAt, find, findAll, playhead as t2, world, mesh, lam, basic, warp, quad, toStage, headline, character, phone, defineSlide, Headline } from '@engine';
import { CAST, WORDMARK, logo, LogoName } from '../brand';
import './02-labs-race.css';

const Fact = z.object({ logo: LogoName, text: z.string(), source: z.string() });
const Copy = z.object({
  headline: Headline,
  /** The headline once the race starts. */
  headline2: Headline,
  /** Three facts beside the race, one after another. */
  facts: z.tuple([Fact, Fact, Fact]),
});

interface Racer { name: string; logo: LogoName | null; lab: boolean; lead: number; lane: number; k: THREE.Group; tag: HTMLDivElement }

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline, { cls: 'wide', id: 'h2a' })}${headline(copy.headline2, { cls: 'out', id: 'h2b' })}
    <ul class="facts">${copy.facts.map(f => `<li class="fact"><span class="tile ${f.logo}">${logo(f.logo)}</span><b>${esc(f.text)}</b><small>${esc(f.source)}</small></li>`).join('')}</ul>`;
  const h2a = find(copyLayer, '#h2a'), h2b = find(copyLayer, '#h2b'), factEls = findAll(copyLayer, '.fact');

  const { scene, cam } = world();
  const T = { sheet: 0.2, lines: 0.8, lineGap: 0.42, total: 3.1, type: 3.8, cps: 11, send: 6.0, built: 6.7, reply: 7.0, hold1: 7.8,
    race: 8.0, cam: 1.9, fact0: 9.7, factGap: 0.8, hold2: 11.9, foir: 12.1, rise: 1.0, end: 13.6 };
  const ASK = 'Build me a booking app';

  // The old way: a quote, printed.
  const printer = new THREE.Group(); printer.position.set(-2.75, 0, 0.35); printer.rotation.y = 0.28; scene.add(printer);
  mesh(new RoundedBoxGeometry(2.3, 0.62, 1.45, 2, 0.08), lam(0xe8ebe3), printer, [0, 0.31, 0]);
  mesh(new THREE.BoxGeometry(2.0, 0.08, 0.32), lam(0x5a6558), printer, [0, 0.64, -0.3]);
  const head = mesh(new THREE.BoxGeometry(0.26, 0.14, 0.2), lam(0x2a3d2f), printer, [0, 0.72, -0.05]);
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(1.7, 0.045, 1.05), lam(0xf2f3ee), printer, [0.15 + i * 0.012, 0.025 + i * 0.047, 1.35]);
  const SH = { w: 1.62, h: 2.16 };
  const sheetG = new THREE.Group(); sheetG.position.set(0, 0.66, -0.3); sheetG.rotation.x = -0.12; printer.add(sheetG);
  const sheetGeo = new THREE.PlaneGeometry(SH.w, SH.h); sheetGeo.translate(0, SH.h / 2, 0);
  const sheet = mesh(sheetGeo, basic(0xffffff), sheetG);
  const quoteEl = document.createElement('div'); quoteEl.className = 'ov quote';
  quoteEl.innerHTML = `<h4>Quote</h4><div class="sub">A basic app</div>${['Design', 'Build', 'Sign-in and payments', 'Hosting'].map(x => `<div class="ln"><span>${x}</span><span>✓</span></div>`).join('')}<div class="tot"><small>Total</small>£30,000</div>`;
  sceneLayer.appendChild(quoteEl);
  const qItems = [...quoteEl.children];

  // The new way: a chat on a phone.
  const p = phone(scene, sceneLayer, [1.55, 0, 0.6], -0.08, { title: 'Claude', icon: logo('claude') });
  const o = character(scene, CAST.founder, [3.1, 0, 1.45]);

  // The race, on a track that turns out to sit on Fóir.
  const track = new THREE.Group(); track.position.set(0.1, 0, -6.6); track.visible = false; scene.add(track);
  const SLAB = { w: 7.8, d: 4.9 };
  const slab = mesh(new RoundedBoxGeometry(SLAB.w, 1, SLAB.d, 2, 0.12), lam(0x22583a), track, [0, 0, 0]);
  const road = new THREE.Group(); track.add(road);
  const ring = new THREE.RingGeometry(1.35, 1.95, 80); ring.rotateX(-Math.PI / 2); ring.scale(1.7, 1, 1);
  mesh(ring, lam(0x18221b), road, [0, 0.01, 0]);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const d = mesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), basic(0xc2cabb), road, [Math.cos(a) * 1.65 * 1.7, 0.025, Math.sin(a) * 1.65]); d.rotation.y = Math.atan2(-Math.cos(a) * 1.65, -Math.sin(a) * 1.65 * 1.7); d.castShadow = false; }
  const RACERS: Racer[] = ([
    { name: 'Claude', logo: 'claude', lab: true, lead: 0, lane: 1.5 },
    { name: 'ChatGPT', logo: 'openai', lab: true, lead: -0.32, lane: 1.8 },
    { name: 'Lovable', logo: 'lovable', lab: false, lead: -1.05, lane: 1.53 },
    { name: 'Base44', logo: null, lab: false, lead: -1.4, lane: 1.78 },
  ] as const).map(r => {
    const k = new THREE.Group(); road.add(k);
    mesh(new RoundedBoxGeometry(0.78, 0.26, 0.46, 2, 0.08), lam(r.lab ? 0xe8ebe3 : 0x8a9488), k, [0, 0.2, 0]);
    mesh(new RoundedBoxGeometry(0.3, 0.2, 0.34, 2, 0.06), lam(r.lab ? 0xa7e2b6 : 0x5a6558), k, [-0.08, 0.38, 0]);
    for (const [x, z] of [[-0.26, -0.25], [0.26, -0.25], [-0.26, 0.25], [0.26, 0.25]] as const) { const w = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), lam(0x0f1a13), k, [x, 0.1, z]); w.rotation.x = Math.PI / 2; }
    const tag = document.createElement('div'); tag.className = `tag${r.lab ? '' : ' wrap'}`; tag.style.opacity = '0';
    tag.innerHTML = `${r.logo ? `<span class="tile">${logo(r.logo)}</span>` : '<span class="dot">B44</span>'}${r.name}`;
    sceneLayer.appendChild(tag);
    return { ...r, k, tag };
  });
  const slabEl = document.createElement('div'); slabEl.className = 'ov slab';
  slabEl.innerHTML = `<span class="mark">${WORDMARK}</span><span>what their tools build on</span>`;
  sceneLayer.appendChild(slabEl);

  const CAM1 = { pos: new V3(0.1, 4.3, 14.6), look: new V3(0.2, 1.4, 0.2), off: [-50, -150] as const };
  const CAM2 = { pos: new V3(0.1, 7.2, 4.6), look: new V3(0.1, 0, -6.2), off: [60, -235] as const };
  const look = new V3();
  let raceClock0: number | null = null;

  return {
    scene, cam, T,
    holds: [T.hold1, T.hold2], beats: [0, T.hold1, T.hold2, T.end],
    pickable: () => [o.body],
    jump() { o.jump(); },
    update({ t, dt, clock, ptr, hopClick, wink }) {
      // Camera: the desk, then up over the race.
      const c = ease((t - T.race) / T.cam);
      cam.position.lerpVectors(CAM1.pos, CAM2.pos, c); look.lerpVectors(CAM1.look, CAM2.look, c);
      const ox = CAM1.off[0] + (CAM2.off[0] - CAM1.off[0]) * c, oy = CAM1.off[1] + (CAM2.off[1] - CAM1.off[1]) * c;
      cam.position.x += ptr.x * 1.0; cam.position.y -= ptr.y * 0.45;
      cam.lookAt(look); cam.setViewOffset(W, H, ox, oy, W, H);

      // Copy: the first headline, then the second with the evidence.
      h2a.classList.toggle('out', t >= T.race); h2b.classList.toggle('out', t < T.race + 0.4);
      factEls.forEach((f, i) => f.classList.toggle('in', t >= T.fact0 + i * T.factGap));

      // The quote prints: paper up, then line by line while the head runs across.
      const up = ease((t - T.sheet) / 0.5);
      sheetG.scale.set(1, Math.max(0.001, up), 1);
      const shown = t < T.lines ? 0 : Math.min(qItems.length, 1 + Math.floor((t - T.lines) / T.lineGap));
      qItems.forEach((q, i) => q.classList.toggle('in', up >= 1 && (i < shown || t >= T.total && i === qItems.length - 1)));
      const printing = t >= T.lines && t < T.total + 0.3;
      head.position.x = printing ? Math.sin(clock * 9) * 0.85 : 0;

      // The chat: one message, then the app.
      const hop = hopAt(t - T.reply - 0.2) + hopClick;
      const done = ease((t - T.reply) / 0.6);
      const typing = t >= T.type && t < T.type + ASK.length / T.cps;
      o.pose({ clock, faceY: -0.78 + 0.58 * done, typing, attending: typing || (t >= T.type - 0.4 && t < T.reply), happy: t >= T.reply || wink, hop, wink, ptr });
      scene.updateMatrixWorld();
      p.drive(o, { text: ASK, t0: T.type, cps: T.cps, send: T.send, placeholder: 'Ask Claude', t, dt, hop });
      p.set(p.thread, [
        t >= T.send ? `<div class="msg-u">${esc(ASK)}</div>` : '',
        t >= T.send + 0.3 ? `<div class="tool"><i></i>Building your app<span class="st">${t >= T.built ? '✓' : '…'}</span></div>` : '',
        t >= T.reply ? '<div class="msg-a">Here\'s your booking app.</div><div class="mini"><b>Bookings</b><span>Open the app</span></div>' : '',
      ].join(''));

      // Once the camera has left the desk, the desk is gone.
      const desk = c < 0.6; printer.visible = desk; p.ph.visible = desk; o.show(desk);

      // The race: the labs lead, the app builders chase. It keeps running while you talk.
      track.visible = t >= T.race;
      if (t >= T.race && raceClock0 === null) raceClock0 = clock;
      if (t < T.race) raceClock0 = null;
      const rt = reduce || raceClock0 === null ? 0 : clock - raceClock0;
      const rise = ease((t - T.foir) / T.rise);
      const sh = 0.04 + 0.62 * rise;
      slab.scale.set(1, sh, 1); slab.position.y = sh / 2; road.position.y = sh;
      for (const r of RACERS) {
        const a = rt * 0.55 + r.lead + (r.lab ? 0 : Math.sin(rt * 1.3 + r.lead) * 0.08) + 0.6;
        r.k.position.set(Math.cos(a) * r.lane * 1.7, 0, Math.sin(a) * r.lane);
        r.k.rotation.y = Math.atan2(-Math.cos(a) * r.lane, -Math.sin(a) * r.lane * 1.7);
      }
      scene.updateMatrixWorld();
      for (const r of RACERS) {
        const s = track.visible && c > 0.85 ? toStage(cam, r.k, 0, 0.75, 0) : null;
        r.tag.style.opacity = s ? '1' : '0';
        if (s) r.tag.style.transform = `translate(${s[0] - r.tag.offsetWidth / 2}px, ${s[1] - 40}px)`;
      }
      slabEl.classList.toggle('in', t >= T.foir + T.rise * 0.6);
    },
    pin() {
      const c = ease((t2() - T.race) / T.cam);
      const desk = c < 0.5;
      if (desk) { warp(quoteEl, 420, 560, quad(cam, sheet, SH.w, SH.h * 0.999, 0, SH.h / 2, 0.003)); p.pin(cam); }
      else { warp(quoteEl, 420, 560, null); p.unpin(); }
      const sz = slab.scale.y, hq = sz * 0.62, wq = hq * 1000 / 64;
      warp(slabEl, 1000, 64, track.visible && sz > 0.3 ? quad(cam, track, wq, hq, 0, sz / 2, SLAB.d / 2 + 0.004) : null);
    },
  };
});
