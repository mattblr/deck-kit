/* Slide 4: Fóir is the backend AI-built apps run on. The chat in front, Fóir behind. */
import { z } from 'zod';
import { THREE, V3, W, H, esc, ease, hopAt, CUR, ICON, world, mesh, lam, basic, headline, character, phone, computer, defineSlide, Headline } from '@engine';
import { CAST, WORDMARK, logo, LogoName } from '../brand';
import './04-runs-it.css';

const Copy = z.object({
  headline: Headline,
  lede: z.string(),
  /** The agents you can build with, as chips under the lede. */
  agents: z.array(z.object({ logo: LogoName, name: z.string() })),
});

// The computer's bays, and what its monitor logs as each one lights.
const BAYS = ['sign-in', 'customers and teams', 'who sees what', 'files', 'payments', { label: 'and more', more: true }] as const;
const LOG: readonly (readonly [string, string])[] = [['sign-in', 'passkeys, Google'], ['customers', 'kept apart'], ['who sees what', 'secured at the source'], ['files', 'private links'], ['payments', 'Stripe plans, limits'], ['and more', 'workflows, email, realtime']];
const ASK = 'Build a booking app my clients can pay for';

export default defineSlide(Copy, ({ copy, sceneLayer, copyLayer }) => {
  copyLayer.innerHTML = `${headline(copy.headline)}
    <p class="lede">${esc(copy.lede)}</p>
    <div class="agents">${copy.agents.map(a => `<span class="agent"><span class="tile ${a.logo}">${logo(a.logo)}</span>${esc(a.name)}</span>`).join('')}</div>`;

  const { scene, cam } = world();
  const T = { type: 0.5, cps: 13, send: 4.0, out: 1.0, bay0: 5.2, gap: 0.65, built: 8.6, deploy: 8.8, back: 1.0, reply: 10.0,
    tapLink: 10.9, open: 11.1, tapPk: 12.2, s2: 12.6, tapPay: 13.5, s3: 13.9, req: 0.45, done: 14.4, hop: 14.8, upkeep: 15.5, end: 16.6 };
  const bayAt = (i: number): number => T.bay0 + i * T.gap;
  const PULSES = [{ t0: T.send, d: T.out, back: false }, { t0: T.deploy, d: T.back, back: true }, { t0: T.tapPk, d: T.req, back: false }, { t0: T.tapPay, d: T.req, back: false }];
  // Each request flashes the bay that answers it; at the end every bay answers.
  const FLASH = [{ i: 0, t: T.tapPk + T.req }, { i: 4, t: T.tapPay + T.req }, ...[0, 1, 2, 3, 4, 5].map(i => ({ i, t: T.upkeep }))];

  const pc = computer(scene, sceneLayer, [-2.75, 0, -0.9], 0.36, { bays: BAYS, mark: WORDMARK });
  const appHTML = `<div class="appv" data-s="1"><div class="url">${ICON.lock}your-app.foir.build</div>
    <div class="scr s1"><h3>Sign in</h3><div class="btn a-pk">${logo('passkey').replace('<svg', '<svg style="color:#fff"')}Use a passkey</div></div>
    <div class="scr s2"><h3>Thursday 07:00</h3><p>3 places left</p><div class="btn a-pay">Book and pay £12</div></div>
    <div class="scr s3"><div class="tick">${ICON.tick}</div><h3>Booked</h3><p>£12 paid</p></div></div>`;
  const p = phone(scene, sceneLayer, [1.45, 0, 0.75], -0.08, { title: 'Claude', icon: logo('claude'), pill: 'Fóir', extra: appHTML });
  const appEl = p.q('.appv'), pk = p.q('.a-pk'), pay = p.q('.a-pay');
  const cable = new THREE.CatmullRomCurve3([new V3(-1.05, 0.3, -1.95), new V3(-0.4, 0.04, -1.35), new V3(0.55, 0.04, -0.55), new V3(1.15, 0.04, 0.1), new V3(1.4, 0.12, 0.42)]);
  mesh(new THREE.TubeGeometry(cable, 80, 0.04, 6, false), lam(0x2a3d2f), scene);
  const pulse = mesh(new THREE.SphereGeometry(0.12, 12, 8), basic(0x00a152), scene); pulse.castShadow = false;
  const o = character(scene, CAST.agent, [3.0, 0, 1.55]);
  const CAM0 = new V3(0.4, 4.6, 15.2), LOOK = new V3(0.2, 1.45, 0);
  cam.setViewOffset(W, H, -80, -150, W, H);
  let hotBay = -1;
  const taps = [{ t: T.tapLink, el: () => p.thread.querySelector('a') }, { t: T.tapPk, el: () => pk }, { t: T.tapPay, el: () => pay }]
    .map(k => ({ t: k.t, el: (): HTMLElement | null => { const e = k.el(); return e instanceof HTMLElement ? e : null; } }));

  return {
    scene, cam, T,
    holds: [], beats: [0, T.send + 0.1, bayAt(5) + 0.4, T.reply + 0.4, T.s3 + 0.2, T.end],
    pickable: () => [o.body],
    jump() { o.jump(); },
    hover(e, pick) { const bay = pick(e, pc.bays)?.object.userData['bay']; hotBay = typeof bay === 'number' ? bay : -1; return hotBay >= 0; },
    leave() { hotBay = -1; },
    update({ t, dt, clock, ptr, hopClick, wink }) {
      cam.position.set(CAM0.x + ptr.x * 1.1, CAM0.y - ptr.y * 0.5, CAM0.z); cam.lookAt(LOOK);
      appEl.classList.toggle('open', t >= T.open);
      appEl.dataset['s'] = t >= T.s3 ? '3' : t >= T.s2 ? '2' : '1';
      pk.classList.toggle('press', t >= T.tapPk && t < T.tapPk + 0.25);
      pay.classList.toggle('press', t >= T.tapPay && t < T.tapPay + 0.25);
      p.set(p.thread, [
        t >= T.send ? `<div class="msg-u">${esc(ASK)}</div>` : '',
        t >= T.send + 0.4 ? `<div class="tool"><i></i>Fóir · build backend<span class="st">${t >= T.built ? '✓' : '…'}</span></div>` : '',
        t >= T.deploy ? `<div class="tool"><i></i>Fóir · deploy app<span class="st">${t >= T.deploy + T.back ? '✓' : '…'}</span></div>` : '',
        t >= T.reply ? `<div class="msg-a">It's live at <a${t >= T.tapLink && t < T.tapLink + 0.25 ? ' class="press"' : ''}>your-app.foir.build</a>. Clients sign in with a passkey and pay by card.</div>` : '',
      ].join(''));
      if (t < T.send + T.out) pc.setCrt(`<div class="idle">fóir · waiting${CUR}</div>`);
      else pc.setCrt(['<div class="top">fóir › your-app</div>',
        ...LOG.filter((_, i) => t >= bayAt(i)).map(([a, b]) => `<div class="row"><b>●</b><span>${a}</span><span>${b}</span></div>`),
        t >= T.deploy ? '<div class="row live"><b>✓</b><span>live</span><span>your-app.foir.build</span></div>' : '',
        t >= T.tapPk + T.req ? '<div class="row live"><b>→</b><span>sign-in</span><span>passkey, accepted</span></div>' : '',
        t >= T.tapPay + T.req ? '<div class="row live"><b>→</b><span>payments</span><span>£12 paid</span></div>' : '',
        t >= T.upkeep ? '<div class="row live"><b>↻</b><span>upkeep</span><span>you maintain only your app\'s code</span></div>' : '',
        t < T.deploy ? `<div>${CUR}</div>` : ''].join(''));

      const typing = t >= T.type && t < T.type + ASK.length / T.cps;
      const attending = typing || (t >= T.reply && t < T.done);
      const hop = hopAt(t - T.hop) + hopClick;
      o.pose({ clock, faceY: -0.78 + 0.58 * ease((t - T.done) / 0.6), typing, attending, happy: t >= T.s3 || wink, hop, wink, ptr });
      const tap = taps.find(k => t >= k.t - 0.6 && t < k.t + 0.35);
      scene.updateMatrixWorld();
      p.drive(o, { text: ASK, t0: T.type, cps: T.cps, send: T.send, placeholder: 'Ask Claude', tap, t, dt, hop });

      const flash = (i: number): boolean => FLASH.some(f => f.i === i && t >= f.t && t < f.t + 0.9);
      pc.setBays(i => t >= bayAt(i), i => i === hotBay || flash(i), i => flash(i) && Math.floor(clock * 10) % 2 === 1);
      pulse.visible = false;
      for (const q of PULSES) { const f = (t - q.t0) / q.d; if (f >= 0 && f <= 1) { pulse.visible = true; pulse.position.copy(cable.getPointAt(q.back ? f : 1 - f)); } }
      pc.screen.material.color.set(t > T.send + T.out && t < T.deploy + 0.5 ? 0x1d2a20 : 0x18221b);
    },
    pin() { pc.pin(cam); p.pin(cam); },
  };
});
