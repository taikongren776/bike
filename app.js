(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function svgEl(tag, attrs = {}, parent = null) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  // DOM References
  const sceneSvg = document.getElementById("scene");
  const celestial = document.getElementById("celestial");
  const speedSlider = document.getElementById("speed-slider");
  const speedReadout = document.getElementById("speed-readout");
  const fishReadout = document.getElementById("fish-readout");
  const soundToggle = document.getElementById("sound-toggle");
  const btnFish = document.getElementById("btn-fish");
  const btnBell = document.getElementById("btn-bell");
  const btnWheelie = document.getElementById("btn-wheelie");
  const btnCap = document.getElementById("btn-cap");
  const bikeBell = document.getElementById("bike-bell");

  const bikeRig = document.getElementById("bike-rig");
  const bikeShadow = document.getElementById("bike-shadow");
  const rearWheel = document.getElementById("rear-wheel");
  const frontWheel = document.getElementById("front-wheel");

  const nearCrankArm = document.getElementById("near-crank-arm");
  const farCrankArm = document.getElementById("far-crank-arm");
  const nearPedal = document.getElementById("near-pedal");
  const farPedal = document.getElementById("far-pedal");
  const nearLegPath = document.getElementById("near-leg");
  const farLegPath = document.getElementById("far-leg");
  const nearFootGroup = document.getElementById("near-foot");
  const farFootGroup = document.getElementById("far-foot");

  const pelicanUpper = document.getElementById("pelican-upper");
  const pelicanHead = document.getElementById("pelican-head");
  const pelicanLowerJaw = document.getElementById("pelican-lower-jaw");
  const pelicanPouch = document.getElementById("pelican-pouch");
  const pouchBulge = document.getElementById("pouch-bulge");
  const pelicanScarf = document.getElementById("pelican-scarf");
  const pelicanTail = document.getElementById("pelican-tail");
  const pelicanCap = document.getElementById("pelican-cap");
  const crestFeathers = document.getElementById("crest-feathers");
  const eyelid = document.getElementById("eyelid");
  const nearWing = document.getElementById("near-wing");
  const farWing = document.getElementById("far-wing");

  const bellRipples = document.getElementById("bell-ripples");
  const fxLayer = document.getElementById("fx-layer");

  // Parallax layers
  const starsLayer = document.getElementById("stars-layer");
  const cloudsLayer = document.getElementById("clouds-layer");
  const seaSparklesLayer = document.getElementById("sea-sparkles");
  const boatsLayer = document.getElementById("boats-layer");
  const farCoastLayer = document.getElementById("far-coast-layer");
  const midCoastLayer = document.getElementById("mid-coast-layer");
  const roadMarksLayer = document.getElementById("road-marks-layer");
  const windLinesLayer = document.getElementById("wind-lines-layer");

  // Constants matching SVG geometry
  const CRANK_X = 342;
  const CRANK_Y = 360;
  const CRANK_R = 26;
  const WHEEL_R = 66;
  const HIP_X = 288;
  const HIP_Y = 224;
  const THIGH_L = 92;
  const SHIN_L = 92;
  const REAR_AXLE_X = 240;
  const REAR_AXLE_Y = 364;

  // Simulation State
  const state = {
    speedKmh: 18,
    targetSpeedKmh: 18,
    wheelAngle: 0,
    crankAngle: 0.4,
    distancePx: 0,
    time: 0,
    fishCount: 0,
    soundEnabled: true,
    showCap: true,
    wheelieActive: false,
    wheelieAngle: 0,
    wheelieVel: 0,
    mouthOpen: 0,
    mouthTarget: 0,
    pouchWobble: 0,
    pouchWobbleVel: 0,
    wingWaveTimer: 0,
    blinkTimer: 2.5,
    isBlinking: false,
    fishProjectiles: [],
    ripples: [],
    windLines: []
  };

  // Web Audio Synthesizer (no external audio files needed)
  let audioCtx = null;
  function getAudioCtx() {
    if (!state.soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playBellSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      const t = now + offset;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(1680, t);
      osc2.frequency.setValueAtTime(3360, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.48);
      osc2.stop(t + 0.48);
    });
  }

  function playGulpSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  // Build Bicycle Wheels (spokes, rims, tires, reflectors)
  function buildWheel(container) {
    svgEl("circle", { r: WHEEL_R, fill: "none", stroke: "#1f2d3d", "stroke-width": 11 }, container);
    svgEl("circle", { r: WHEEL_R + 4.5, fill: "none", stroke: "#334155", "stroke-width": 2, "stroke-dasharray": "6 5" }, container);
    svgEl("circle", { r: WHEEL_R - 7, fill: "none", stroke: "#e2e8f0", "stroke-width": 4 }, container);

    const spokeCount = 14;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      svgEl("line", {
        x1: 0,
        y1: 0,
        x2: Math.cos(a) * (WHEEL_R - 8),
        y2: Math.sin(a) * (WHEEL_R - 8),
        stroke: "#cbd5e1",
        "stroke-width": 1.6
      }, container);
    }

    // Orange reflector on wheel so rotation speed reads clearly
    svgEl("rect", {
      x: 24,
      y: -4,
      width: 15,
      height: 8,
      rx: 3,
      fill: "#fb923c",
      stroke: "#c2410c",
      "stroke-width": 1
    }, container);

    svgEl("circle", { r: 8, fill: "#94a3b8", stroke: "#334155", "stroke-width": 2 }, container);
    svgEl("circle", { r: 3.2, fill: "#e2e8f0" }, container);
  }

  // Build Webbed Pelican Foot
  function buildWebbedFoot(container, tint) {
    svgEl("path", {
      d: "M -14 3 L 22 4 Q 26 7 21 9 Q 12 8 6 10 Q -2 9 -10 10 Q -16 8 -14 3 Z",
      fill: tint,
      stroke: "#b45309",
      "stroke-width": 1.8,
      "stroke-linejoin": "round"
    }, container);
  }

  // Populate Parallax Scenery
  function initScenery() {
    // Stars
    for (let i = 0; i < 65; i++) {
      const cx = (i * 173) % 1100;
      const cy = 18 + ((i * 89) % 235);
      const r = 0.8 + (i % 3) * 0.7;
      svgEl("circle", {
        cx,
        cy,
        r,
        fill: "#ffffff",
        opacity: (0.4 + (i % 5) * 0.14).toFixed(2)
      }, starsLayer);
    }

    // Clouds (loop width 1400)
    const cloudSpecs = [
      { x: 120, y: 78, s: 1.0 },
      { x: 420, y: 120, s: 0.75 },
      { x: 760, y: 68, s: 1.15 },
      { x: 1120, y: 112, s: 0.85 }
    ];
    cloudSpecs.forEach((c) => {
      const g = svgEl("g", { "data-base-x": c.x, "data-y": c.y, "data-scale": c.s }, cloudsLayer);
      svgEl("path", {
        d: "M -48 10 Q -54 -8 -34 -10 Q -24 -28 0 -24 Q 22 -30 34 -10 Q 54 -8 48 10 Z",
        fill: "#ffffff",
        opacity: "0.78"
      }, g);
    });

    // Sea sparkles
    for (let i = 0; i < 26; i++) {
      const x = (i * 149) % 1180;
      const y = 312 + ((i * 23) % 52);
      const w = 16 + (i % 4) * 10;
      svgEl("rect", {
        x,
        y,
        width: w,
        height: 2.5,
        rx: 1.2,
        fill: "#ffffff",
        opacity: "0.35",
        "data-base-x": x
      }, seaSparklesLayer);
    }

    // Tiny Sailboats on Horizon
    [
      { x: 180, y: 312, s: 0.9 },
      { x: 640, y: 306, s: 0.7 },
      { x: 980, y: 316, s: 1.0 }
    ].forEach((b) => {
      const g = svgEl("g", { "data-base-x": b.x, "data-y": b.y, "data-scale": b.s }, boatsLayer);
      svgEl("polygon", { points: "-16,0 16,0 11,7 -11,7", fill: "#f8fafc", stroke: "#475569", "stroke-width": "1" }, g);
      svgEl("polygon", { points: "0,-24 0,-2 13,-2", fill: "#fff7ed" }, g);
      svgEl("polygon", { points: "-2,-20 -2,-2 -11,-2", fill: "#fb7185" }, g);
    });

    // Far Coastline (Dunes + Lighthouse)
    for (let rep = -1; rep < 3; rep++) {
      const ox = rep * 1100;
      const g = svgEl("g", { "data-base-x": ox }, farCoastLayer);
      svgEl("path", {
        d: "M 0 370 Q 180 328 360 356 Q 580 318 820 354 Q 980 330 1100 370 Z",
        fill: "var(--dune-far)"
      }, g);
      // Coastal Lighthouse at x=730
      const lh = svgEl("g", { transform: "translate(730, 344)" }, g);
      svgEl("polygon", { points: "-12,0 12,0 8,-66 -8,-66", fill: "#f8fafc", stroke: "#64748b", "stroke-width": "1.5" }, lh);
      svgEl("polygon", { points: "-10,-22 10,-22 9,-38 -9,-38", fill: "#ef4444" }, lh);
      svgEl("rect", { x: -9, y: -76, width: 18, height: 10, rx: 2, fill: "#fef08a", stroke: "#475569", "stroke-width": "1.5" }, lh);
      svgEl("polygon", { points: "-12,-76 12,-76 0,-88", fill: "#ef4444" }, lh);
    }

    // Midground Palms & Boardwalk Railing Posts (1280 wrap)
    const palmPositions = [110, 410, 740, 1060];
    palmPositions.forEach((px, idx) => {
      const g = svgEl("g", { "data-base-x": px, "data-kind": "palm", "data-scale": idx % 2 === 0 ? 1 : 0.84 }, midCoastLayer);
      // Curved trunk rooted cleanly at y=372
      svgEl("path", {
        d: "M 0 372 Q -12 290 10 212",
        fill: "none",
        stroke: "#8b5a2b",
        "stroke-width": "14",
        "stroke-linecap": "round"
      }, g);
      // Fronds
      const frondAngles = [-145, -105, -60, -15, 25];
      frondAngles.forEach((deg) => {
        const rad = (deg * Math.PI) / 180;
        const ex = 10 + Math.cos(rad) * 62;
        const ey = 212 + Math.sin(rad) * 44 + 14;
        svgEl("path", {
          d: `M 10 212 Q ${10 + Math.cos(rad) * 32} ${212 + Math.sin(rad) * 20 - 12} ${ex} ${ey}`,
          fill: "none",
          stroke: "#2e9e6b",
          "stroke-width": "10",
          "stroke-linecap": "round"
        }, g);
      });
    });

    // Boardwalk Posts (every 130px across 1820)
    for (let x = 0; x < 1820; x += 130) {
      const g = svgEl("g", { "data-base-x": x, "data-kind": "post" }, midCoastLayer);
      svgEl("rect", { x: -5, y: 342, width: 10, height: 32, rx: 2, fill: "#b08456", stroke: "#7a542e", "stroke-width": "1.5" }, g);
      svgEl("line", { x1: 0, y1: 352, x2: 130, y2: 352, stroke: "#d4b28c", "stroke-width": "3.5" }, g);
    }

    // Road Dashed Center Markings & Plank Seams
    for (let x = 0; x < 1920; x += 160) {
      svgEl("rect", {
        x,
        y: 446,
        width: 72,
        height: 7,
        rx: 3.5,
        fill: "rgba(255, 248, 225, 0.55)",
        "data-base-x": x
      }, roadMarksLayer);
    }
  }

  // 2-Bone Inverse Kinematics for Pelican Leg (hip -> knee -> pedal)
  function solveLegIK(hx, hy, px, py) {
    const dx = px - hx;
    const dy = py - hy;
    const dist = Math.max(12, Math.min(THIGH_L + SHIN_L - 2, Math.hypot(dx, dy)));
    const baseAngle = Math.atan2(dy, dx);
    const cosA = (THIGH_L * THIGH_L + dist * dist - SHIN_L * SHIN_L) / (2 * THIGH_L * dist);
    const alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
    // Subtract alpha so the knee bends forward (+x) naturally
    const thighAngle = baseAngle - alpha;
    const kx = hx + Math.cos(thighAngle) * THIGH_L;
    const ky = hy + Math.sin(thighAngle) * THIGH_L;
    return { kx, ky };
  }

  // Interactive Actions
  function triggerBell() {
    playBellSound();
    state.wingWaveTimer = 0.7;
    state.ripples.push({ r: 8, opacity: 1 });
    setTimeout(() => {
      state.ripples.push({ r: 8, opacity: 1 });
    }, 140);
  }

  function triggerWheelie() {
    if (!state.wheelieActive) {
      state.wheelieActive = true;
      state.wheelieVel = -1.6;
      state.targetSpeedKmh = Math.max(state.targetSpeedKmh, 20);
      speedSlider.value = String(state.targetSpeedKmh);
      setTimeout(() => {
        state.wheelieActive = false;
      }, 1350);
    }
  }

  // Responsive SVG viewBox so the pelican & bike never clip on narrow/portrait viewports
  const view = { x: 0, y: 0, w: 1100, h: 560 };
  function updateResponsiveViewBox() {
    const rect = sceneSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const aspect = rect.width / rect.height;
    let vbW, vbH, vbX, vbY;

    if (aspect >= 1100 / 560) {
      vbH = 560;
      vbW = vbH * aspect;
      vbX = (1100 - vbW) * 0.35;
      vbY = 0;
    } else {
      vbW = Math.max(540, 560 * aspect);
      vbH = vbW / aspect;
      // Keep the bike & pelican (x ~ 150..550, center ~ 355) comfortably framed
      vbX = Math.min(82, Math.max(0, 355 - vbW * 0.5));
      vbY = 285 - vbH * 0.5;
    }

    view.x = vbX;
    view.y = vbY;
    view.w = vbW;
    view.h = vbH;
    sceneSvg.setAttribute("viewBox", `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`);

    const sunX = Math.min(920, vbX + vbW * 0.82);
    const sunY = Math.max(84, vbY + vbH * 0.22);
    celestial.setAttribute("transform", `translate(${sunX.toFixed(1)}, ${sunY.toFixed(1)})`);
  }

  function tossFish() {
    const startX = Math.min(view.x + view.w - 30, 880);
    const startY = 390;
    const g = svgEl("g", {}, fxLayer);
    svgEl("ellipse", { cx: 0, cy: 0, rx: 14, ry: 6.5, fill: "#38bdf8", stroke: "#0369a1", "stroke-width": "1.6" }, g);
    svgEl("polygon", { points: "-13,0 -21,-6 -20,6", fill: "#0ea5e9" }, g);
    svgEl("circle", { cx: 7, cy: -1.5, r: 1.6, fill: "#0f172a" }, g);

    state.fishProjectiles.push({
      el: g,
      t: 0,
      duration: 0.72,
      startX,
      startY,
      peakY: 56 + Math.random() * 26
    });
    state.mouthTarget = 1;
  }

  function updateParallax(dist) {
    // Clouds
    for (const c of cloudsLayer.children) {
      const bx = Number(c.dataset.baseX);
      const y = Number(c.dataset.y);
      const s = Number(c.dataset.scale);
      const x = ((bx - dist * 0.14 - state.time * 8) % 1400 + 1400) % 1400 - 150;
      c.setAttribute("transform", `translate(${x.toFixed(1)}, ${y}) scale(${s})`);
    }

    // Sea sparkles
    for (const sp of seaSparklesLayer.children) {
      const bx = Number(sp.dataset.baseX);
      const x = ((bx - dist * 0.18) % 1200 + 1200) % 1200 - 50;
      sp.setAttribute("x", x.toFixed(1));
    }

    // Boats
    for (const b of boatsLayer.children) {
      const bx = Number(b.dataset.baseX);
      const y = Number(b.dataset.y) + Math.sin(state.time * 2 + bx) * 1.4;
      const s = Number(b.dataset.scale);
      const x = ((bx - dist * 0.2 - state.time * 12) % 1300 + 1300) % 1300 - 100;
      b.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${s})`);
    }

    // Far coast
    const farShift = -((dist * 0.28) % 1100);
    farCoastLayer.setAttribute("transform", `translate(${farShift.toFixed(1)}, 0)`);

    // Mid coast (palms + posts)
    for (const item of midCoastLayer.children) {
      const bx = Number(item.dataset.baseX);
      const kind = item.dataset.kind;
      const wrap = kind === "palm" ? 1680 : 1820;
      const x = ((bx - dist * 0.62) % wrap + wrap) % wrap - 260;
      if (kind === "palm") {
        const s = Number(item.dataset.scale);
        // Scale around trunk base (0, 372) so every palm stays grounded behind the curb
        item.setAttribute("transform", `translate(${x.toFixed(1)}, 372) scale(${s}) translate(0, -372)`);
      } else {
        item.setAttribute("transform", `translate(${x.toFixed(1)}, 0)`);
      }
    }

    // Road marks (1:1 ground speed)
    for (const m of roadMarksLayer.children) {
      const bx = Number(m.dataset.baseX);
      const x = ((bx - dist) % 1920 + 1920) % 1920 - 300;
      m.setAttribute("x", x.toFixed(1));
    }
  }

  function updateWindLines(dt, pxPerSec) {
    if (state.speedKmh > 22 && Math.random() < dt * (state.speedKmh - 18) * 0.35) {
      const line = svgEl("line", {
        x1: 1120,
        y1: 90 + Math.random() * 270,
        x2: 1190 + Math.random() * 60,
        y2: 0,
        stroke: "rgba(255,255,255,0.45)",
        "stroke-width": 2,
        "stroke-linecap": "round"
      }, windLinesLayer);
      line.setAttribute("y2", line.getAttribute("y1"));
      state.windLines.push({ el: line, x: 1120, len: 50 + Math.random() * 70, speed: pxPerSec * 1.45 + 180 });
    }
    for (let i = state.windLines.length - 1; i >= 0; i--) {
      const w = state.windLines[i];
      w.x -= w.speed * dt;
      w.el.setAttribute("x1", w.x.toFixed(1));
      w.el.setAttribute("x2", (w.x + w.len).toFixed(1));
      if (w.x + w.len < -40) {
        w.el.remove();
        state.windLines.splice(i, 1);
      }
    }
  }

  // Main Animation Loop
  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    state.time += dt;

    // Smoothly approach target speed
    state.speedKmh += (state.targetSpeedKmh - state.speedKmh) * Math.min(1, dt * 6);
    const pxPerSec = state.speedKmh * 9.5; // visual speed scaling
    state.distancePx += pxPerSec * dt;

    // Wheel & Crank rotation
    const wheelOmega = pxPerSec / WHEEL_R;
    state.wheelAngle += wheelOmega * dt;
    // Gear ratio ~1.18 so pedaling cadence feels natural
    state.crankAngle += wheelOmega * 0.88 * dt;

    const wheelDeg = (state.wheelAngle * 180) / Math.PI;
    rearWheel.setAttribute("transform", `translate(240, 364) rotate(${wheelDeg.toFixed(1)})`);
    frontWheel.setAttribute("transform", `translate(474, 364) rotate(${wheelDeg.toFixed(1)})`);

    // Crank & Pedal positions (180° offset)
    const nearX = CRANK_X + Math.cos(state.crankAngle) * CRANK_R;
    const nearY = CRANK_Y + Math.sin(state.crankAngle) * CRANK_R;
    const farX = CRANK_X + Math.cos(state.crankAngle + Math.PI) * CRANK_R;
    const farY = CRANK_Y + Math.sin(state.crankAngle + Math.PI) * CRANK_R;

    nearCrankArm.setAttribute("x2", nearX.toFixed(1));
    nearCrankArm.setAttribute("y2", nearY.toFixed(1));
    nearPedal.setAttribute("x", (nearX - 11).toFixed(1));
    nearPedal.setAttribute("y", (nearY - 3.5).toFixed(1));

    farCrankArm.setAttribute("x2", farX.toFixed(1));
    farCrankArm.setAttribute("y2", farY.toFixed(1));
    farPedal.setAttribute("x", (farX - 11).toFixed(1));
    farPedal.setAttribute("y", (farY - 3.5).toFixed(1));

    // Subtle body bounce synced to pedaling
    const bounce = Math.sin(state.crankAngle * 2) * (state.speedKmh > 0.5 ? 2.4 : 0.4);
    const hipY = HIP_Y + bounce;

    // Solve IK for both legs
    const nearKnee = solveLegIK(HIP_X, hipY, nearX, nearY - 3);
    nearLegPath.setAttribute("d", `M ${HIP_X} ${hipY.toFixed(1)} L ${nearKnee.kx.toFixed(1)} ${nearKnee.ky.toFixed(1)} L ${nearX.toFixed(1)} ${(nearY - 3).toFixed(1)}`);
    nearFootGroup.setAttribute("transform", `translate(${nearX.toFixed(1)}, ${(nearY - 6).toFixed(1)}) rotate(${(Math.sin(state.crankAngle) * 10).toFixed(1)})`);

    const farKnee = solveLegIK(HIP_X + 4, hipY - 2, farX, farY - 3);
    farLegPath.setAttribute("d", `M ${HIP_X + 4} ${(hipY - 2).toFixed(1)} L ${farKnee.kx.toFixed(1)} ${farKnee.ky.toFixed(1)} L ${farX.toFixed(1)} ${(farY - 3).toFixed(1)}`);
    farFootGroup.setAttribute("transform", `translate(${farX.toFixed(1)}, ${(farY - 6).toFixed(1)}) rotate(${(Math.sin(state.crankAngle + Math.PI) * 10).toFixed(1)})`);

    // Pelican upper body motion & breeze flutter
    const leanForward = Math.min(7, state.speedKmh * 0.14);
    pelicanUpper.setAttribute("transform", `translate(0, ${bounce.toFixed(2)}) rotate(${leanForward.toFixed(2)} 293 200)`);

    const headBob = Math.sin(state.crankAngle * 2 - 0.6) * 1.8;
    const headPitch = state.mouthOpen * -10 + (state.wheelieAngle < -0.1 ? 8 : 0);
    pelicanHead.setAttribute("transform", `translate(342, ${(108 + headBob).toFixed(2)}) rotate(${headPitch.toFixed(1)})`);

    // Scarf & crest wind flutter
    const flutter = Math.sin(state.time * (8 + state.speedKmh * 0.55)) * (2 + state.speedKmh * 0.22);
    pelicanScarf.setAttribute("d", `M 314 148 Q 272 ${150 + flutter * 0.5} ${248 - state.speedKmh * 0.45} ${140 + flutter} Q 266 ${164 + flutter * 0.4} 306 160 Z`);
    crestFeathers.setAttribute("transform", `rotate(${(flutter * 0.7).toFixed(1)} -12 -6)`);
    pelicanTail.setAttribute("transform", `rotate(${(Math.sin(state.crankAngle * 2) * 3).toFixed(1)} 248 210)`);

    // Wing waving when ringing bell
    if (state.wingWaveTimer > 0) {
      state.wingWaveTimer = Math.max(0, state.wingWaveTimer - dt);
      const wave = Math.sin(state.time * 24) * 14;
      nearWing.setAttribute("d", `M 294 184 Q 345 162 ${384} ${156 + wave}`);
    } else {
      nearWing.setAttribute("d", `M 294 ${184 + bounce * 0.7} Q 332 ${222 + bounce * 0.4} 387 227`);
      farWing.setAttribute("d", `M 304 ${184 + bounce * 0.7} Q 348 ${214 + bounce * 0.4} 388 225`);
    }

    // Mouth & Gular Pouch Spring Physics
    state.mouthOpen += (state.mouthTarget - state.mouthOpen) * Math.min(1, dt * 11);
    const pouchForce = -state.pouchWobble * 90 - state.pouchWobbleVel * 7;
    state.pouchWobbleVel += pouchForce * dt;
    state.pouchWobble += state.pouchWobbleVel * dt;

    const jawAngle = state.mouthOpen * 26;
    const pouchSag = 34 + state.mouthOpen * 16 + state.pouchWobble * 20;
    pelicanLowerJaw.setAttribute("transform", `translate(10, 4) rotate(${jawAngle.toFixed(1)})`);
    pelicanPouch.setAttribute("d", `M -2 2 Q 24 ${pouchSag.toFixed(1)} 62 ${(24 + state.pouchWobble * 10).toFixed(1)} Q 88 18 94 2 L 0 0 Z`);

    // Blinking
    state.blinkTimer -= dt;
    if (state.blinkTimer <= 0) {
      state.isBlinking = !state.isBlinking;
      state.blinkTimer = state.isBlinking ? 0.13 : 2.2 + Math.random() * 2.8;
      eyelid.setAttribute("opacity", state.isBlinking ? "1" : "0");
    }

    // Wheelie Physics (spring around rear axle 240, 364)
    const targetWheelie = state.wheelieActive ? -22 : 0;
    const wForce = (targetWheelie - state.wheelieAngle) * 48 - state.wheelieVel * 9;
    state.wheelieVel += wForce * dt;
    state.wheelieAngle += state.wheelieVel * dt;
    bikeRig.setAttribute("transform", `rotate(${state.wheelieAngle.toFixed(2)} ${REAR_AXLE_X} ${REAR_AXLE_Y})`);
    bikeShadow.setAttribute("rx", (164 - Math.abs(state.wheelieAngle) * 1.4).toFixed(1));

    // Update Flying Fish Projectiles
    let keepMouthOpen = false;
    for (let i = state.fishProjectiles.length - 1; i >= 0; i--) {
      const f = state.fishProjectiles[i];
      f.t += dt / f.duration;
      if (f.t < 0.92) keepMouthOpen = true;

      if (f.t >= 1) {
        f.el.remove();
        state.fishProjectiles.splice(i, 1);
        state.fishCount += 1;
        fishReadout.textContent = `${state.fishCount} 尾`;
        pouchBulge.setAttribute("opacity", "0.75");
        state.pouchWobbleVel = 2.6;
        playGulpSound();
        continue;
      }

      // Aim smoothly toward pelican's open beak at (~415, 118)
      const targetX = 415;
      const targetY = 122 + bounce;
      const u = f.t;
      const x = (1 - u) * f.startX + u * targetX;
      // Quadratic Bezier arc peaking high
      const y = (1 - u) * (1 - u) * f.startY + 2 * (1 - u) * u * f.peakY + u * u * targetY;
      const rot = -45 + u * 165;
      f.el.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`);
    }
    if (!keepMouthOpen && state.fishProjectiles.length === 0) {
      state.mouthTarget = 0;
    }

    // Update Bell Ripples
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += 72 * dt;
      rp.opacity -= 1.6 * dt;
      if (rp.opacity <= 0) {
        if (rp.el) rp.el.remove();
        state.ripples.splice(i, 1);
        continue;
      }
      if (!rp.el) {
        rp.el = svgEl("circle", { cx: 0, cy: 0, fill: "none", stroke: "#facc15", "stroke-width": 2.4 }, bellRipples);
      }
      rp.el.setAttribute("r", rp.r.toFixed(1));
      rp.el.setAttribute("opacity", rp.opacity.toFixed(2));
    }

    updateParallax(state.distancePx);
    updateWindLines(dt, pxPerSec);
    speedReadout.textContent = `${Math.round(state.speedKmh)} km/h`;

    requestAnimationFrame(tick);
  }

  // Event Listeners
  speedSlider.addEventListener("input", (e) => {
    state.targetSpeedKmh = Number(e.target.value);
  });

  btnFish.addEventListener("click", tossFish);
  btnBell.addEventListener("click", triggerBell);
  bikeBell.addEventListener("click", triggerBell);
  btnWheelie.addEventListener("click", triggerWheelie);

  btnCap.addEventListener("click", () => {
    state.showCap = !state.showCap;
    pelicanCap.style.display = state.showCap ? "block" : "none";
    btnCap.classList.toggle("is-active", state.showCap);
    btnCap.setAttribute("aria-pressed", String(state.showCap));
  });

  soundToggle.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    soundToggle.textContent = state.soundEnabled ? "🔊" : "🔇";
    soundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
  });

  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const theme = btn.dataset.theme;
      document.body.dataset.theme = theme;
      document.querySelectorAll(".theme-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space" || e.key.toLowerCase() === "b") {
      e.preventDefault();
      triggerBell();
    } else if (e.key.toLowerCase() === "f") {
      e.preventDefault();
      tossFish();
    } else if (e.code === "ArrowUp") {
      e.preventDefault();
      triggerWheelie();
    } else if (e.code === "ArrowRight") {
      state.targetSpeedKmh = Math.min(42, state.targetSpeedKmh + 4);
      speedSlider.value = String(state.targetSpeedKmh);
    } else if (e.code === "ArrowLeft") {
      state.targetSpeedKmh = Math.max(0, state.targetSpeedKmh - 4);
      speedSlider.value = String(state.targetSpeedKmh);
    }
  });

  // Initialize Scene
  buildWheel(rearWheel);
  buildWheel(frontWheel);
  buildWebbedFoot(nearFootGroup, "#f59e0b");
  buildWebbedFoot(farFootGroup, "#d97706");
  initScenery();
  updateResponsiveViewBox();
  window.addEventListener("resize", updateResponsiveViewBox);
  requestAnimationFrame(tick);
})();
