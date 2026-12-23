/* Direção do palco: câmera, poses, boiada, poeira, showcase e cartela. */
(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const cam = $('cam');
  const refs = {
    stage,
    cam,
    bubbles: $('bubbles'),
    caption: $('caption'),
    capKicker: $('capKicker'),
    capTitle: $('capTitle'),
    capSub: $('capSub'),
    showcase: $('showcase'),
    phone: $('phone'),
    shot: $('shot'),
    tap: $('tap'),
    endcard: $('endcard'),
    flash: $('flash')
  };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (v) => {
    const x = clamp(v);
    return x * x * (3 - 2 * x);
  };
  const easeOut = (v) => 1 - Math.pow(1 - clamp(v), 3);
  const lerp = (a, b, k) => a + (b - a) * k;
  const r2 = (v) => Math.round(v * 100) / 100;

  /* ---------------------------------------------------- cena ------------ */
  cam.innerHTML =
    ART.defs +
    `<g id="skyLayer">${ART.sky}</g>` +
    ART.hills +
    ART.herd +
    ART.dustBank +
    ART.ground +
    ART.corral +
    `<g id="nvPlace"></g><g id="taPlace"></g>` +
    ART.fore;
  $('nvPlace').innerHTML = ART.nivaldo;
  $('taPlace').innerHTML = ART.tiao;

  const KEYS = ['root', 'shadow', 'head', 'armB', 'armF', 'foreB', 'foreF', 'lidL', 'lidR',
    'browL', 'browR', 'mouthOpen', 'mouthSmile', 'mouthTight', 'tongue', 'pupils', 'sweat', 'glow',
    'phone', 'terere'];
  const rig = { nv: {}, ta: {} };
  for (const who of ['nv', 'ta']) {
    for (const key of KEYS) rig[who][key] = $(`${who}-${key}`);
    rig[who].phoneB = $(`${who}-phoneB`);
  }

  const CHARS = {
    nv: { place: $('nvPlace'), x: 752, feet: 1790, s: 0.9, dir: -1 },
    ta: { place: $('taPlace'), x: 336, feet: 1790, s: 0.9, dir: 1 }
  };

  const HEAD_Y = { nv: -800, ta: -800 };

  function placeChar(who, extraX = 0, extraY = 0) {
    const c = CHARS[who];
    c.place.setAttribute(
      'transform',
      `translate(${r2(c.x + extraX)} ${r2(c.feet + extraY)}) scale(${r2(c.s * c.dir)} ${c.s})`
    );
  }

  /* ------------------------------------------------ boiada e poeira ----- */
  const herdNodes = [...cam.querySelectorAll('.herd-anim')].map((el) => ({
    el,
    x: +el.dataset.x,
    y: +el.dataset.y,
    s: +el.dataset.s,
    sp: +el.dataset.sp,
    legs: [...el.querySelectorAll('[id^="lg-"]')]
  }));

  const dustLayer = $('dustMotes');
  const motes = [];
  if (dustLayer) {
    for (let i = 0; i < 46; i += 1) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const rr = 1.6 + ((i * 13) % 7) * 0.85;
      c.setAttribute('r', String(rr));
      c.setAttribute('fill', '#FFD9A0');
      dustLayer.appendChild(c);
      motes.push({
        el: c,
        x: ((i * 211) % 1100) + 6,
        y: 300 + ((i * 157) % 1500),
        sp: 8 + ((i * 7) % 22),
        amp: 10 + ((i * 11) % 34),
        ph: ((i * 37) % 100) / 100
      });
    }
  }


  /* ---------------------------------------------------- poses ----------- */
  const BASE = {
    armB: 0, armF: 0, foreB: 0, foreF: -58, head: 0, headX: 0, headY: 0,
    look: [0, 0], brow: 0, mouth: 'smile', sweat: 0, glow: 0, phoneB: 0, sip: false
  };

  const POSES = {
    nv: {
      idle:   { armB: 6, foreB: -14, armF: 24, foreF: -116, head: -2, look: [-7, 2], brow: 0, mouth: 'smile' },
      sip:    { armB: -18, foreB: -96, armF: 24, foreF: -116, head: 10, headY: 6, look: [-4, 3], brow: -0.3, mouth: 'tight' },
      talk:   { armB: -16, foreB: -30, armF: 26, foreF: -122, head: 2, look: [-8, 0], brow: -0.5, mouth: 'talk' },
      point:  { armB: -42, foreB: -66, armF: 26, foreF: -124, head: 5, look: [-10, 0], brow: -0.8, mouth: 'talk' },
      show:   { armB: -30, foreB: -50, armF: 38, foreF: -150, head: 7, look: [-6, -2], brow: -0.6, mouth: 'talk' },
      laugh:  { armB: -20, foreB: -44, armF: 30, foreF: -118, head: -7, look: [-5, 1], brow: -1, mouth: 'open' },
      warm:   { armB: 2, foreB: -20, armF: 24, foreF: -116, head: -3, look: [-7, 2], brow: -0.6, mouth: 'smile' },
      proud:  { armB: 4, foreB: -16, armF: 30, foreF: -128, head: -5, look: [-6, 1], brow: -0.7, mouth: 'smile' }
    },
    ta: {
      down:   { armB: 8, armF: 6, foreF: -60, head: 8, headY: 8, look: [6, 8], brow: 1, mouth: 'tight', sweat: 0.5, glow: 0.5 },
      sad:    { armB: 6, armF: 4, foreF: -70, head: 6, headY: 5, look: [6, 7], brow: 1, mouth: 'talk', sweat: 0.8, glow: 0.8 },
      ask:    { armB: 10, armF: 2, foreF: -80, head: -2, look: [-4, 1], brow: 0.6, mouth: 'talk', sweat: 0.3, glow: 0.9 },
      listen: { armB: 8, armF: 10, foreF: -55, head: 3, look: [-6, 1], brow: 0.15, mouth: 'tight', sweat: 0.15, glow: 0.4 },
      wow:    { armB: 12, armF: 0, foreF: -85, head: -4, look: [-2, -1], brow: -1, mouth: 'open', glow: 0.85 },
      happy:  { armB: 6, armF: 14, foreF: -72, head: -2, look: [-3, 1], brow: -0.9, mouth: 'smile', glow: 0.25 },
      hold:   { armB: 4, armF: 10, foreF: -85, head: 1, look: [-5, -2], brow: -0.3, mouth: 'smile', glow: 0.35 },
      showIt: { armB: 2, armF: 0, foreF: -95, head: -3, look: [-4, -3], brow: -0.8, mouth: 'smile', glow: 0.6 }
    }
  };

  const poseOf = (who, name) => Object.assign({}, BASE, POSES[who][name] || POSES[who].idle);

  function mixPose(a, b, k) {
    const out = {};
    for (const key of ['armB', 'armF', 'foreB', 'foreF', 'head', 'headX', 'headY', 'brow', 'sweat', 'glow', 'phoneB']) {
      out[key] = lerp(a[key] ?? 0, b[key] ?? 0, k);
    }
    out.look = [0, 1].map((i) => lerp(a.look?.[i] ?? 0, b.look?.[i] ?? 0, k));
    out.mouth = k > 0.55 ? b.mouth : a.mouth;
    out.sip = k > 0.55 ? Boolean(b.sip) : Boolean(a.sip);
    return out;
  }

  function applyPose(who, pose, t, talking, phase) {
    const r = rig[who];
    const c = CHARS[who];
    const sipCycle = (t + phase * 1.7) % 8.4;
    const sip = pose.sip && sipCycle < 2.2 ? Math.sin((Math.PI * sipCycle) / 2.2) : 0;
    const talkEnv = talking
      ? 0.35 + 0.65 * Math.abs(Math.sin(t * 8.1 + phase)) * (0.6 + 0.4 * Math.sin(t * 2.3 + phase))
      : 0;

    const armB = pose.armB + (talking ? Math.sin(t * 2.0 + phase) * 3.2 : 0) - sip * 6;
    const armF = pose.armF + sip * 34 + (talking ? Math.sin(t * 2.4 + phase) * 1.8 : 0);
    const foreF = pose.foreF + sip * 16 + (talking ? Math.sin(t * 2.2 + phase) * 2.4 : 0);
    const headRot = pose.head + Math.sin(t * 1.05 + phase) * 1.1 - sip * 5;
    const headX = pose.headX + Math.sin(t * 0.75 + phase) * 1.4;
    const headY = pose.headY - sip * 2;

    if (r.armB) r.armB.setAttribute('transform', `translate(-92 -600) rotate(${r2(armB)})`);
    if (r.armF) r.armF.setAttribute('transform', `translate(92 -600) rotate(${r2(armF)})`);
    if (r.foreB) r.foreB.setAttribute('transform', `translate(0 96) rotate(${r2(pose.foreB || 0)})`);
    if (r.foreF) r.foreF.setAttribute('transform', `translate(0 92) rotate(${r2(foreF)})`);
    if (r.head) r.head.setAttribute('transform', `translate(${r2(headX)} ${r2(-654 + headY)}) rotate(${r2(headRot)}) scale(1.06)`);

    const blinkCycle = (t + (who === 'nv' ? 0.6 : 2.4)) % 4.6;
    const blink = blinkCycle < 0.16 ? Math.sin((Math.PI * blinkCycle) / 0.16) : 0;
    if (r.lidL) r.lidL.setAttribute('ry', r2(blink * 23));
    if (r.lidR) r.lidR.setAttribute('ry', r2(blink * 23));

    if (r.pupils) {
      const lx = (pose.look[0] + Math.sin(t * 0.85 + phase) * 1.1) * c.dir;
      const ly = pose.look[1] + Math.cos(t * 1.05 + phase) * 0.7;
      r.pupils.setAttribute('transform', `translate(${r2(lx)} ${r2(ly)})`);
    }

    const brow = pose.brow;
    const lift = brow < 0 ? -brow * 6 : brow * 4;
    const tilt = brow > 0 ? 8 * brow : -5 * brow;
    if (r.browL) r.browL.setAttribute('transform', `translate(0 ${r2(-lift)}) rotate(${r2(-tilt)} -28 -104)`);
    if (r.browR) r.browR.setAttribute('transform', `translate(0 ${r2(-lift)}) rotate(${r2(tilt)} 28 -104)`);

    const mouth = pose.mouth;
    const openAmt = mouth === 'open' ? 0.92 : mouth === 'talk' ? talkEnv : 0;
    if (r.mouthOpen) {
      r.mouthOpen.setAttribute('ry', r2(1.6 + openAmt * 14));
      r.mouthOpen.style.opacity = openAmt > 0.14 ? '1' : '0';
    }
    if (r.tongue) {
      r.tongue.setAttribute('cy', r2(-8 + openAmt * 4));
      r.tongue.style.opacity = openAmt > 0.2 ? '0.9' : '0';
    }
    if (r.mouthSmile) r.mouthSmile.style.opacity = mouth === 'smile' && openAmt < 0.2 ? '1' : '0';
    if (r.mouthTight) r.mouthTight.style.opacity = mouth === 'tight' ? '1' : '0';

    if (r.sweat) r.sweat.style.opacity = String(r2(clamp(pose.sweat * (0.7 + 0.3 * Math.sin(t * 3.1))) * 0.95));
    if (r.glow) r.glow.style.opacity = String(r2(clamp(pose.glow) * (0.1 + 0.04 * Math.sin(t * 5.4))));
    if (r.phoneB) r.phoneB.style.opacity = String(r2(clamp(pose.phoneB)));

    const breathe = Math.sin(t * 1.3 + phase) * 2;
    const sway = Math.sin(t * 0.85 + phase) * 0.55;
    placeChar(who, sway + CHAR_OFF[who].x, breathe + CHAR_OFF[who].y);
  }


  /* ---------------------------------------------------- direção --------- */
  const CHAR_OFF = { nv: { x: 0, y: 0 }, ta: { x: 0, y: 0 } };
  let shots = [];
  let shot = null;
  let index = 0;
  let bubbleEl = null;
  let flashLevel = 0;
  let lastPose = { nv: poseOf('nv', 'idle'), ta: poseOf('ta', 'hold') };

  function setup(list) {
    shots = list;
  }

  function makeBubble(spec) {
    const el = document.createElement('div');
    el.className = `bubble tail-${spec.tail || 'bl'}`;
    el.style.left = `${spec.x}px`;
    el.style.top = `${spec.y}px`;
    el.style.width = `${spec.w}px`;
    const who = spec.who === 'nivaldo' ? 'NIVALDO' : 'TIÃO';
    const line = spec.text.split('\n').map((s) => `<span class="line">${s}</span>`).join('');
    el.innerHTML = `<span class="who">${who}</span>${line}`;
    refs.bubbles.appendChild(el);
    return el;
  }

  function enter(i) {
    index = i;
    shot = shots[i];
    stage.className = `mode-${shot.mode}${shot.dusk ? ' dusk' : ''}`;

    const d = shot.chars || {};
    for (const who of ['nv', 'ta']) {
      const c = CHARS[who];
      const cfg = d[who] || {};
      c.x = cfg.x ?? (who === 'nv' ? 770 : 300);
      c.feet = cfg.feet ?? 1760;
      c.s = cfg.s ?? 0.76;
      CHAR_OFF[who] = { x: cfg.fromX ?? 0, y: cfg.fromY ?? 0 };
      placeChar(who);
    }

    refs.bubbles.innerHTML = '';
    bubbleEl = shot.bubble ? makeBubble(shot.bubble) : null;

    if (shot.mode === 'showcase') {
      refs.shot.src = `../captures/app/${shot.capture}.png`;
      if (shot.tapPoint) {
        refs.tap.style.left = `${r2(shot.tapPoint.nx * 552)}px`;
        refs.tap.style.top = `${r2(shot.tapPoint.ny * 1204)}px`;
      }
      refs.capKicker.textContent = shot.card?.kicker || '';
      refs.capTitle.textContent = shot.card?.title || '';
      refs.capSub.textContent = shot.card?.sub || '';
    }

    if (shot.mode === 'endcard') {
      refs.endcard.querySelectorAll('.endBadge, .endName, .endTag, .endUrl, .endFeatures, .endRow')
        .forEach((el) => {
          el.style.opacity = '0';
          el.style.transform = 'none';
        });
      refs.endcard.style.opacity = '0';
    }

    lastPose = {
      nv: poseOf('nv', shot.poses?.nivaldo || 'idle'),
      ta: poseOf('ta', shot.poses?.tiao || 'hold')
    };
    flashLevel = shot.enter === 'flash' ? 0.55 : shot.enter === 'fade' ? 0.4 : 0.08;
    refs.flash.style.opacity = String(flashLevel);
  }

  function frame(t, dur) {
    if (!shot) return;
    const d = Math.max(0.3, dur || shot.dur);

    /* câmera */
    const cfg = shot.cam || {};
    const k = smooth(t / d);
    const zoom = lerp(cfg.zoom ?? 1, cfg.zoomEnd ?? cfg.zoom ?? 1, k);
    const halfW = 540 / zoom;
    const halfH = 960 / zoom;
    const swayAmt = shot.mode === 'corral' ? 4.6 : 1.4;
    const fxRaw = lerp(cfg.fx ?? 540, cfg.fxEnd ?? cfg.fx ?? 540, k);
    const fyRaw = lerp(cfg.fy ?? 1060, cfg.fyEnd ?? cfg.fy ?? 1060, k);
    const fx = clamp(fxRaw + Math.sin(t * 0.62 + index * 1.7) * swayAmt, halfW, 1080 - halfW);
    const fy = clamp(fyRaw + Math.cos(t * 0.48 + index * 1.3) * swayAmt * 0.7, halfH, 2270 - halfH);
    const impact = t < 0.22 ? Math.sin(t * 88) * 4 * (1 - t / 0.22) : 0;
    cam.setAttribute(
      'transform',
      `translate(${r2(540 + impact)} 960) rotate(${r2(cfg.tilt || 0)}) scale(${r2(zoom)}) ` +
      `translate(${r2(-fx)} ${r2(-fy)})`
    );

    /* entrada dos personagens */
    for (const who of ['nv', 'ta']) {
      const c2 = shot.chars?.[who] || {};
      const enterDur = c2.inDur ?? 1.3;
      const hasEnter = c2.fromX || c2.fromY;
      const enterK = hasEnter ? 1 - smooth(t / enterDur) : 0;
      const stepBob = hasEnter ? Math.abs(Math.sin(t * 6.6)) * 7 * enterK : 0;
      CHAR_OFF[who] = { x: (c2.fromX ?? 0) * enterK, y: (c2.fromY ?? 0) * enterK - stepBob };
    }

    /* fala ativa */
    const bub = shot.bubble;
    let activeWho = null;
    if (bub) {
      const start = bub.at ?? 0.3;
      const end = d - 0.16;
      if (t >= start - 0.02 && t <= end + 0.3) activeWho = bub.who;
      if (bubbleEl) {
        const inQ = easeOut((t - start) / 0.3);
        const outQ = 1 - smooth((t - end) / 0.34);
        bubbleEl.style.opacity = String(r2(clamp(inQ) * clamp(outQ)));
        bubbleEl.style.transform = `translateY(${r2((1 - inQ) * 26)}px) scale(${r2(0.9 + 0.1 * inQ)})`;
      }
    }

    const kPose = smooth(t / 0.36);
    const nvPose = mixPose(lastPose.nv, poseOf('nv', shot.poses?.nivaldo || 'idle'), kPose);
    const taPose = mixPose(lastPose.ta, poseOf('ta', shot.poses?.tiao || 'hold'), kPose);
    applyPose('nv', nvPose, t, activeWho === 'nv', 0);
    applyPose('ta', taPose, t, activeWho === 'ta', 1.9);

    if (flashLevel > 0) {
      refs.flash.style.opacity = String(r2(flashLevel * (1 - smooth(t / 0.42))));
    }

    /* boiada passando */
    const span = 1700;
    for (const h of herdNodes) {
      const x = ((((h.x - 240 - t * h.sp) % span) + span) % span) - 260;
      const bob = Math.sin(t * 2.1 + h.x * 0.013) * 2.4;
      h.el.setAttribute('transform', `translate(${r2(x)} ${r2(h.y + bob)}) scale(${h.s})`);
      const phase = (x * 0.021) % 6.28;
      h.legs.forEach((leg, li) => {
        const a = Math.sin(t * 3.2 + phase + li * 1.7) * 11;
        leg.setAttribute('transform', `translate(${leg.dataset.x} -64) rotate(${r2(a)})`);
      });
    }

    /* poeira no ar */
    for (const m of motes) {
      const y = 300 + ((((m.y - t * m.sp) % 1500) + 1500) % 1500);
      const x = m.x + Math.sin(t * 0.55 + m.ph * 6.28) * m.amp;
      const life = clamp(Math.sin(((y - 260) / 1500) * Math.PI));
      m.el.setAttribute('cx', r2(x));
      m.el.setAttribute('cy', r2(y));
      m.el.setAttribute('opacity', r2(0.1 + life * 0.42));
    }

    /* showcase */
    if (shot.mode === 'showcase') {
      const q = smooth((t - 0.06) / 0.4);
      refs.caption.style.opacity = String(q);
      refs.caption.style.transform = `translateY(${r2((1 - q) * 34)}px)`;
      const press = t > 0.55 && t < 0.95 ? Math.sin(((t - 0.55) / 0.4) * Math.PI) : 0;
      const floatY = Math.sin(t * 0.72 + index) * 4;
      refs.phone.style.transform =
        `translate3d(0, ${r2(floatY)}px, 0) rotate(${r2(-0.9 + Math.sin(t * 0.5 + index) * 0.3)}deg) ` +
        `scale(${r2((1 + k * 0.012) * (1 - press * 0.006))})`;
      if (shot.tapPoint) {
        const tapK = clamp((t - 0.62) / 0.55);
        const alive = tapK > 0 && tapK < 1 ? 1 - tapK : 0;
        refs.tap.style.opacity = String(r2(alive * 0.95));
        refs.tap.style.transform = `scale(${r2(0.35 + tapK * 1.2)})`;
      }
    } else {
      refs.caption.style.opacity = '0';
    }

    /* cartela */
    if (shot.mode === 'endcard') {
      const items = [
        ['.endBadge', 0.12, -26], ['.endName', 0.28, 24], ['.endTag', 0.44, 18],
        ['.endUrl', 0.6, 26], ['.endFeatures', 0.76, 14], ['.endRow', 0.92, 22]
      ];
      for (const [sel, start, off] of items) {
        const el = refs.endcard.querySelector(sel);
        if (!el) continue;
        const q = smooth((t - start) / 0.5);
        el.style.opacity = String(q);
        el.style.transform = `translateY(${r2((1 - q) * off)}px) scale(${r2(0.975 + 0.025 * q)})`;
      }
      refs.endcard.style.opacity = String(clamp(t / 0.45));
    }
  }

  window.STAGE = { setup, enter, frame, refs, CHARS };
})();
