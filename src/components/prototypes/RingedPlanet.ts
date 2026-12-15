/**
 * A fixed, distant ringed gas giant looming softly in the background sky of
 * `ParticleTerrain`, low near the far dunes. It rotates continuously (cloud
 * decks, Keplerian icy rings with Cassini division, live 3D planetary shadow
 * across the rings, and two tiny orbiting moons), clips cleanly behind the
 * live rolling 3D dune skyline, and freezes cleanly under reduced motion.
 */

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type CloudGrain = {
  cosLat: number;
  sinLat: number;
  lon0: number;
  albedo: number;
  s: number;
};

type RingGrain = {
  rf: number;
  a0: number;
  om: number;
  br: number;
  s: number;
  tw: number;
};

type Moon = {
  rf: number;
  a0: number;
  om: number;
  r: number;
  br: number;
};

export type RingedPlanetScene = {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  isSmall: boolean;
  time: number;
  pointer: { x: number; y: number };
  cx: number;
  horizon: number;
  focal: number;
  camY: number;
  sway: number;
  travel: number;
  ink: string;
  paper: string;
  terrain: (x: number, z: number, travel: number) => number;
};

export type RingedPlanetState = {
  clouds: CloudGrain[];
  rings: RingGrain[];
  moons: Moon[];
  buckets: number[][];
  glow: HTMLCanvasElement | null;
  glowInk: string;
};

const BUCKET_COUNT = 8;
const TILT = -0.25;
const INCL = 0.23;
const COS_TILT = Math.cos(TILT);
const SIN_TILT = Math.sin(TILT);

// Sun direction in planet-equatorial coords: calm crescent/quarter phase lit
// from upper-left (towards the hero's central moon), casting a crisp shadow
// across the back-right arc of the rings.
const SUN_LOCAL: readonly [number, number, number] = (() => {
  const phi = 1.42;
  const elev = 0.26;
  const lx = -Math.sin(phi) * Math.cos(elev);
  const ly = -Math.sin(elev) * 0.9;
  const lz = Math.cos(phi) * Math.cos(elev);
  const len = Math.hypot(lx, ly, lz) || 1;
  return [lx / len, ly / len, lz / len] as const;
})();

const SUN_ANG = Math.atan2(SUN_LOCAL[1], SUN_LOCAL[0]);

const RINGLETS: readonly [number, number, number][] = [
  [1.38, 0.14, 0.024], // C-ring
  [1.57, 0.08, 0.072], // B-ring inner
  [1.68, 0.09, 0.105], // B-ring core
  [1.79, 0.09, 0.112], // B-ring bright band
  [1.89, 0.07, 0.085], // B-ring outer edge before Cassini gap
  [2.13, 0.09, 0.064], // A-ring inner
  [2.24, 0.09, 0.07],  // A-ring mid
  [2.36, 0.07, 0.052], // A-ring outer
];

const SKYLINE_Z = [3, 5.5, 8.5, 12, 16, 21, 26, 32, 38, 44];

/** Deterministic PRNG so the fixed giant always renders with balanced richness. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGlowSprite(ink: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${ink}, 1)`);
  gr.addColorStop(0.14, `rgba(${ink}, 0.55)`);
  gr.addColorStop(0.38, `rgba(${ink}, 0.14)`);
  gr.addColorStop(0.7, `rgba(${ink}, 0.03)`);
  gr.addColorStop(1, `rgba(${ink}, 0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}

export function createRingedPlanet(isSmall: boolean): RingedPlanetState {
  const rand = mulberry32(20260417);
  const rnd = (a: number, b: number) => a + rand() * (b - a);

  const cloudCount = isSmall ? 180 : 300;
  const clouds: CloudGrain[] = Array.from({ length: cloudCount }, () => {
    const sinLat = rnd(-0.97, 0.97);
    const lat = Math.asin(sinLat);
    const belt =
      0.58 +
      0.24 * Math.cos(lat * 4.5) +
      0.15 * Math.sin(lat * 11.5 + 0.6) +
      0.1 * Math.cos(lat * 21.0 - 0.8);
    const polar = 0.52 + 0.48 * Math.cos(lat);
    return {
      cosLat: Math.cos(lat),
      sinLat,
      lon0: rnd(0, TAU),
      albedo: clamp01(belt * polar),
      s: rnd(0.45, 0.85),
    };
  });

  const ringCount = isSmall ? 360 : 660;
  const rings: RingGrain[] = Array.from({ length: ringCount }, () => {
    const pick = rand();
    let rf: number;
    let br: number;
    if (pick < 0.12) {
      rf = rnd(1.26, 1.5);
      br = rnd(0.16, 0.34);
    } else if (pick < 0.66) {
      rf = rnd(1.5, 1.94);
      br = (0.62 + 0.32 * Math.sin((rf - 1.5) * 48) * 0.5 + 0.16) * rnd(0.75, 1.15);
    } else {
      rf = rnd(2.06, 2.42);
      if (Math.abs(rf - 2.31) < 0.014) rf += 0.025;
      br = (0.45 + 0.2 * Math.cos((rf - 2.06) * 40)) * rnd(0.75, 1.12);
    }
    return {
      rf,
      a0: rnd(0, TAU),
      om: 0.068 * Math.pow(1.5 / rf, 1.5),
      br: clamp01(br),
      s: rnd(0.45, 0.8),
      tw: rnd(0, TAU),
    };
  });

  const moons: Moon[] = [
    { rf: 2.66, a0: 2.65, om: 0.036, r: 1.0, br: 0.72 },
    { rf: 2.95, a0: 0.72, om: -0.025, r: 0.8, br: 0.54 },
  ];

  return {
    clouds,
    rings,
    moons,
    buckets: Array.from({ length: BUCKET_COUNT }, () => []),
    glow: null,
    glowInk: "",
  };
}

/** True 3D ray-cylinder shadow factor (0 = in shadow, 1 = sunlit) on the ring plane. */
function ringShadow(u: number, v: number, R: number) {
  const [lx, ly, lz] = SUN_LOCAL;
  const tSun = u * lx + v * lz;
  if (tSun >= 0) return 1;
  const px = u - tSun * lx;
  const py = -tSun * ly;
  const pz = v - tSun * lz;
  return smooth(R * 0.94, R * 1.06, Math.hypot(px, py, pz));
}

function pushDot(buckets: number[][], x: number, y: number, s: number, a: number) {
  if (!(a > 0.012)) return;
  const idx = a >= 1 ? BUCKET_COUNT - 1 : (a * BUCKET_COUNT) | 0;
  buckets[idx].push(x, y, s);
}

function flushDots(ctx: CanvasRenderingContext2D, buckets: number[][], ink: string, op: GlobalCompositeOperation) {
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha = 1;
  for (let b = 0; b < BUCKET_COUNT; b++) {
    const l = buckets[b];
    if (!l.length) continue;
    ctx.fillStyle = `rgba(${ink}, ${((b + 1) / BUCKET_COUNT).toFixed(2)})`;
    for (let i = 0; i < l.length; i += 3) {
      const s = l[i + 2];
      ctx.fillRect(l[i] - s / 2, l[i + 1] - s / 2, s, s);
    }
    l.length = 0;
  }
}

/** Clips drawing strictly above the live rolling 3D dune ridges across the planet's span. */
function clipAboveDunes(s: RingedPlanetScene, px: number, R: number) {
  const { ctx, width, height, cx, horizon, focal, camY, sway, travel, terrain } = s;
  const x0 = Math.max(-20, px - R * 3.1);
  const x1 = Math.min(width + 20, px + R * 3.1);
  const steps = 44;

  ctx.beginPath();
  ctx.moveTo(x0, -100);
  for (let i = 0; i <= steps; i++) {
    const sx = x0 + ((x1 - x0) * i) / steps;
    let minY = height + 40;
    for (let k = 0; k < SKYLINE_Z.length; k++) {
      const z = SKYLINE_Z[k];
      const wx = ((sx - cx) * z) / focal + sway * 0.15;
      const h = terrain(wx + sway, z, travel);
      const sy = horizon + (((camY - h) * focal) / z) * 0.55;
      if (sy < minY) minY = sy;
    }
    ctx.lineTo(sx, minY + 1.5);
  }
  ctx.lineTo(x1, -100);
  ctx.closePath();
  ctx.clip();
}

export function drawRingedPlanet(state: RingedPlanetState, s: RingedPlanetScene) {
  const { ctx, width, height, isSmall, time, pointer, ink, paper } = s;
  const [ir, ig, ib] = ink.split(",").map(Number);
  const dark = 0.2126 * ir + 0.7152 * ig + 0.0722 * ib > 128;
  const addOp: GlobalCompositeOperation = dark ? "lighter" : "multiply";

  if (state.glowInk !== ink || !state.glow) {
    state.glowInk = ink;
    state.glow = makeGlowSprite(ink);
  }

  // Distant background presence: softer contrast and near-zero parallax so it reads far into deep space.
  const presence = dark ? 0.24 : 0.23;
  const linePresence = dark ? 0.28 : 0.26;

  // Fixed position low on the far-right horizon, nestled below the title and tucked behind the dunes.
  const px = width * (isSmall ? 0.81 : 0.85) + pointer.x * 0.4;
  const py = height * (isSmall ? 0.57 : 0.52) + pointer.y * 0.2;
  const R = Math.min(width, height) * (isSmall ? 0.066 : 0.046);

  const ringToScreen = (u: number, v: number): [number, number] => {
    const y = v * INCL;
    return [px + u * COS_TILT - y * SIN_TILT, py + u * SIN_TILT + y * COS_TILT];
  };

  const drawRingHalf = (far: boolean) => {
    const NS = isSmall ? 32 : 46;
    ctx.globalCompositeOperation = addOp;
    ctx.globalAlpha = 1;
    ctx.lineCap = "butt";

    for (const [rf, wf, ba] of RINGLETS) {
      const r = R * rf;
      const lw = Math.max(0.8, R * wf * INCL * 1.15);
      for (let k = 0; k < NS; k++) {
        const a0 = (k / NS) * TAU;
        const a1 = ((k + 1) / NS) * TAU;
        const am = (a0 + a1) / 2;
        if ((Math.sin(am) < 0) !== far) continue;
        const u = Math.cos(am) * r;
        const v = Math.sin(am) * r;
        const sh = ringShadow(u, v, R);
        const gleam = 0.72 + 0.28 * clamp01(-Math.cos(am) * 0.5 + 0.5);
        const a = ba * presence * 1.45 * gleam * (0.04 + 0.96 * sh);
        if (a < 0.005) continue;
        ctx.strokeStyle = `rgba(${ink}, ${a.toFixed(4)})`;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * INCL, TILT, a0, a1 + 0.02);
        ctx.stroke();
      }
    }

    for (const d of state.rings) {
      const a = d.a0 + time * d.om;
      const sn = Math.sin(a);
      if ((sn < 0) !== far) continue;
      const r = R * d.rf;
      const u = Math.cos(a) * r;
      const v = sn * r;
      const sh = ringShadow(u, v, R);
      if (sh < 0.04) continue;
      const [x, y] = ringToScreen(u, v);
      const glint = 0.72 + 0.28 * Math.sin(time * 1.6 + d.tw);
      pushDot(state.buckets, x, y, d.s, d.br * presence * 1.4 * sh * glint * 0.9);
    }

    for (const m of state.moons) {
      const a = m.a0 + time * m.om;
      const sn = Math.sin(a);
      if ((sn < 0) !== far) continue;
      const u = Math.cos(a) * R * m.rf;
      const v = sn * R * m.rf;
      const sh = ringShadow(u, v, R);
      if (sh < 0.08) continue;
      const [x, y] = ringToScreen(u, v);
      const alpha = m.br * linePresence * sh;
      if (state.glow && alpha > 0.01) {
        ctx.globalAlpha = Math.min(1, alpha * 0.42);
        const gr = m.r * 5;
        ctx.drawImage(state.glow, x - gr, y - gr, gr * 2, gr * 2);
        ctx.globalAlpha = 1;
      }
      pushDot(state.buckets, x, y, m.r, alpha);
    }

    flushDots(ctx, state.buckets, ink, addOp);
  };

  ctx.save();
  // Clip cleanly behind the live rolling 3D desert ridges so foreground dunes silhouette over it.
  clipAboveDunes(s, px, R);

  // Soft distant atmospheric aura behind the planet.
  if (state.glow) {
    ctx.globalCompositeOperation = addOp;
    ctx.globalAlpha = 0.055 * presence;
    const hr = R * 2.8;
    ctx.drawImage(state.glow, px - hr, py - hr, hr * 2, hr * 2);
    ctx.globalAlpha = 1;
  }

  // 1. Far half of the rings (behind the globe).
  drawRingHalf(true);

  // 2. Solid sky-matched globe occluding far rings and background stars behind it.
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgb(${paper})`;
  ctx.beginPath();
  ctx.arc(px, py, R, 0, TAU);
  ctx.fill();

  // 3. Crescent illumination, banded cloud decks & rotating stippled surface clipped to the globe.
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, R, 0, TAU);
  ctx.clip();
  ctx.translate(px, py);
  ctx.rotate(TILT);

  const [lx, ly, lz] = SUN_LOCAL;
  const sunX = lx * R * 1.1;
  const sunY = ly * R * 1.1;
  const glowPeak = 0.24 * presence;
  const grad = ctx.createRadialGradient(sunX * 0.78, sunY * 0.78, R * 0.08, sunX * 0.2, sunY * 0.2, R * 1.25);
  grad.addColorStop(0, `rgba(${ink}, ${glowPeak.toFixed(4)})`);
  grad.addColorStop(0.5, `rgba(${ink}, ${(glowPeak * 0.42).toFixed(4)})`);
  grad.addColorStop(0.84, `rgba(${ink}, ${(glowPeak * 0.08).toFixed(4)})`);
  grad.addColorStop(1, `rgba(${ink}, 0)`);
  ctx.globalCompositeOperation = addOp;
  ctx.fillStyle = grad;
  ctx.fillRect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4);

  // Subtle curved atmospheric cloud belts across the lit crescent.
  for (let i = -5; i <= 5; i++) {
    const yBand = (i / 6) * R;
    const halfW = Math.sqrt(Math.max(0, R * R - yBand * yBand));
    const bAlpha = (0.02 + 0.032 * (0.5 + 0.5 * Math.sin(i * 2.1 + 0.7))) * presence;
    const bg = ctx.createLinearGradient(-halfW, yBand, halfW, yBand);
    bg.addColorStop(0, `rgba(${ink}, ${bAlpha.toFixed(4)})`);
    bg.addColorStop(0.52, `rgba(${ink}, ${(bAlpha * 0.32).toFixed(4)})`);
    bg.addColorStop(1, `rgba(${ink}, 0)`);
    ctx.strokeStyle = bg;
    ctx.lineWidth = Math.max(1.8, R * 0.095);
    ctx.beginPath();
    ctx.moveTo(-halfW, yBand);
    ctx.quadraticCurveTo(0, yBand + INCL * R * 0.28, halfW, yBand);
    ctx.stroke();
  }

  // Slowly rotating 3D stippled cloud grains with Lambertian crescent shading + ring shadow.
  const rot = time * 0.012;
  for (const b of state.clouds) {
    const lon = b.lon0 + rot;
    const nz = b.cosLat * Math.cos(lon);
    if (nz <= 0.02) continue;
    const nx = b.cosLat * Math.sin(lon);
    const ny = b.sinLat;
    const ndotl = nx * lx + ny * ly + nz * lz;
    const diff = clamp01((ndotl + 0.1) / 1.08);
    const limb = Math.pow(1 - nz, 2.8) * clamp01((ndotl + 0.34) / 0.9) * 0.45;
    const lit = (diff * b.albedo * Math.pow(nz, 0.25) + limb) * presence;
    if (lit < 0.015) continue;
    const ringSh = Math.abs(ny - 0.14) < 0.062 && ndotl > 0 ? 0.32 : 1;
    pushDot(state.buckets, nx * R, ny * R, b.s, clamp01(lit * ringSh * 0.95));
  }
  flushDots(ctx, state.buckets, ink, addOp);

  // Delicate backlit atmospheric crescent rim arc facing the light.
  const rimArc = 1.38;
  const segs = 26;
  ctx.globalCompositeOperation = addOp;
  for (let i = 0; i < segs; i++) {
    const f0 = (i / segs) * 2 - 1;
    const f1 = ((i + 1) / segs) * 2 - 1;
    const fm = (f0 + f1) / 2;
    const w = Math.pow(Math.cos(fm * Math.PI * 0.5), 1.5);
    const a = 0.68 * w * linePresence;
    if (a < 0.012) continue;
    ctx.strokeStyle = `rgba(${ink}, ${a.toFixed(4)})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, R - 0.4, SUN_ANG + f0 * rimArc, SUN_ANG + f1 * rimArc + 0.02);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${ink}, ${(a * 0.18).toFixed(4)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, R - 0.8, SUN_ANG + f0 * rimArc, SUN_ANG + f1 * rimArc + 0.02);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Near half of the rings passing cleanly in front of the planet's crescent.
  drawRingHalf(false);

  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}
