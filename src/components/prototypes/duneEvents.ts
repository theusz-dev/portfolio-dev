/**
 * Rare events over the hero's night dunes, one at a time, in random order
 * (each shows up once before any repeats), each time in a different place:
 *
 * 1. buraco: a star swells and collapses into a black hole that bends the
 *    starlight, feeds an accretion disk, fires jets, swallows stars and sand
 *    torn off the dunes, then evaporates.
 * 2. nave: a craft swoops in on a spring, hovers, scans the sand with a beam,
 *    then dips and shoots off to the horizon.
 * 3. meteoro: a fireball breaks up and hits the far dunes: flash, ejecta,
 *    a dust column and a shock wave that shakes the view when it arrives.
 *
 * `ParticleTerrain` owns the scene (sky and dunes) and calls the hooks below
 * while it draws: events can move and dim stars, bend and light the sand,
 * hide behind nearer dunes (an occlusion skyline per depth), and draw in the
 * sky (before the dunes) and in front of them. Colours follow the theme: on
 * the dark theme light adds up ("lighter"); on the light one ink multiplies.
 */

// The event scripts keep their state on loosely typed objects (`any`): each one
// is a small physics sketch with dozens of fields that only it reads.

type Vec = [number, number];
/** Loosely typed: each event keeps its own state on itself. */
type DuneEvent = Record<string, any>;

let ctx!: CanvasRenderingContext2D;
let W = 0;
let H = 0;
let isSmall = false;
/** Ink ("r, g, b") and the paper it's drawn on, from the theme. */
let INK = "245, 245, 245";
let PAPER = "3, 3, 3";
let DARK = true;
let terrain: (x: number, z: number, travel: number) => number = () => 0;

const TAU = Math.PI * 2;
const Z_FAR = 46;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (a: number, b: number, c: number, d: number, v: number) => smooth(a, b, v) * (1 - smooth(c, d, v));
const frac = (v: number) => v - Math.floor(v);
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const sideRnd = () => (Math.random() < 0.5 ? -1 : 1);
const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth value noise in -1..1. */
const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
};
const easeOut3 = (q: number) => 1 - Math.pow(1 - clamp01(q), 3);
const easeInOut3 = (q: number) => {
  q = clamp01(q);
  return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
};
/** A colour between the paper (0) and the ink (1). */
const shade = (t: number) => {
  const a = PAPER.split(",").map(Number);
  const b = INK.split(",").map(Number);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
};

type Stops = [number, number][];
function makeSprite(stops: Stops) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, a] of stops) gr.addColorStop(o, `rgba(${INK},${a})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}
const GLOW_STOPS: Stops = [[0, 1], [0.1, 0.62], [0.3, 0.18], [0.6, 0.04], [1, 0]];
const SOFT_STOPS: Stops = [[0, 0.75], [0.35, 0.45], [0.7, 0.12], [1, 0]];
/** A light source: hot core, long soft falloff. Redrawn when the ink changes. */
let GLOW: HTMLCanvasElement;
/** A puff of dust: soft and flat. */
let SOFT: HTMLCanvasElement;
let spriteInk = "";

function sprite(img: HTMLCanvasElement, x: number, y: number, r: number, a: number) {
  if (!(a > 0.003) || !(r > 0.3)) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
}
const ADD = () => (DARK ? "lighter" : "multiply") as GlobalCompositeOperation;
/** Light adds up on the dark theme; on the light one, ink darkens. */
function additive(fn: () => void) {
  ctx.globalCompositeOperation = ADD();
  fn();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

/** Dots grouped by opacity so a frame needs only a few fillStyle changes. */
const NB = 10;
const buckets: number[][] = Array.from({ length: NB }, () => []);
function dot(x: number, y: number, s: number, a: number) {
  if (!(a > 0.012)) return;
  buckets[a >= 1 ? NB - 1 : (a * NB) | 0].push(x, y, s);
}
function flush(add: boolean) {
  if (add) ctx.globalCompositeOperation = ADD();
  ctx.globalAlpha = 1;
  for (let b = 0; b < NB; b++) {
    const l = buckets[b];
    if (!l.length) continue;
    ctx.fillStyle = `rgba(${INK},${((b + 1) / NB).toFixed(2)})`;
    for (let i = 0; i < l.length; i += 3) {
      const s = l[i + 2];
      ctx.fillRect(l[i] - s / 2, l[i + 1] - s / 2, s, s);
    }
    l.length = 0;
  }
  if (add) ctx.globalCompositeOperation = "source-over";
}
const stroke = (a: number, w = 1) => {
  ctx.strokeStyle = `rgba(${INK},${clamp01(a).toFixed(3)})`;
  ctx.lineWidth = w;
};

/** Particles, either in screen pixels or in world units. */
class Dust {
  list: any[] = [];
  add(p: any) {
    p.age = 0;
    this.list.push(p);
    return p;
  }
  step(dt: number, fn?: (p: any, dt: number) => boolean | void) {
    const l = this.list;
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i];
      p.age += dt;
      if (p.age >= p.life) {
        l[i] = l[l.length - 1];
        l.pop();
        continue;
      }
      if (fn && fn(p, dt) === false) continue;
      p.vy += (p.g || 0) * dt;
      const k = p.drag ? Math.exp(-p.drag * dt) : 1;
      p.vx *= k;
      p.vy *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vz !== undefined) {
        p.vz *= k;
        p.z += p.vz * dt;
      }
    }
  }
}

type Light = { x: number; y: number; z: number; r: number; i: number; exp?: boolean };

/** The dunes' camera, refreshed every frame by `beginDuneEvents`. */
const V = {
  time: 0,
  cx: 0,
  horizon: 0,
  focal: 1,
  camY: 0,
  sway: 0,
  travel: 0,
  lights: [] as Light[],
  flash: 0,
  proj(x: number, h: number, z: number): Vec {
    return [this.cx + ((x - this.sway * 0.15) * this.focal) / z, this.horizon + (((this.camY - h) * this.focal) / z) * 0.55];
  },
  ground(x: number, z: number) {
    return terrain(x + this.sway, z, this.travel);
  },
  unprojX(sx: number, z: number) {
    return ((sx - this.cx) * z) / this.focal + this.sway * 0.15;
  },
  /** World height whose projection at depth z lands on screen row sy. */
  unprojY(sy: number, z: number) {
    return this.camY - ((sy - this.horizon) / 0.55) * (z / this.focal);
  },
};

// Occlusion: for each depth level, the top-most dune dot per column among the
// dunes nearer than that level.
const OCC_Z = [3, 4.5, 6, 7.5, 9, 10.5, 12, 14, 16, 19, 22, 26, 31, 37, 46];
const OCC_STEP = 6;
let occCols = 0;
let occ: Float32Array[] = [];
function occReset() {
  const c = Math.ceil(W / OCC_STEP) + 2;
  if (c !== occCols) {
    occCols = c;
    occ = OCC_Z.map(() => new Float32Array(c));
  }
  for (const a of occ) a.fill(1e9);
}
function occAdd(sx: number, sy: number, z: number) {
  const c = (sx / OCC_STEP) | 0;
  if (c < 0 || c >= occCols) return;
  for (let k = OCC_Z.length - 1; k >= 0 && OCC_Z[k] > z; k--) {
    const a = occ[k];
    if (sy < a[c]) a[c] = sy;
  }
}
function occLevel(z: number) {
  let k = -1;
  for (let i = 0; i < OCC_Z.length; i++) {
    if (OCC_Z[i] <= z) k = i;
    else break;
  }
  return k;
}
function skyline(k: number, sx: number) {
  const c = (sx / OCC_STEP) | 0;
  if (k < 0 || c < 1 || c >= occCols - 1) return 1e9;
  const a = occ[k];
  return Math.min(a[c - 1], a[c], a[c + 1]);
}
function hidden(sx: number, sy: number, z: number) {
  return sy > skyline(occLevel(z), sx) + 1;
}
/** Clip drawing to what nearer dunes don't cover, for a solid at depth z. */
function clipAbove(z: number) {
  const k = occLevel(z);
  ctx.beginPath();
  ctx.moveTo(-50, -4000);
  for (let c = 0; c < occCols; c++) ctx.lineTo(c * OCC_STEP, Math.min(H + 60, skyline(k, c * OCC_STEP + 1)));
  ctx.lineTo(W + 50, Math.min(H + 60, skyline(k, W - 8)));
  ctx.lineTo(W + 50, -4000);
  ctx.closePath();
  ctx.clip();
}

/* =============================================================================
   1 · Buraco negro
   A star swells and collapses; the black hole grows out of the flash, lenses
   the sky, eats the star's debris into a Doppler-bright disk, fires polar
   jets, pulls sand off the far dunes, then evaporates.
   ========================================================================== */
const blackHole: DuneEvent = {
  id: "buraco", name: "Buraco negro", duration: 19, TC: 2.6,
  speed: 1 / 0.7, // plays its 19 s timeline in ~13.3 s
  start() {
    this.side = sideRnd();
    this.fy = rnd(0.15, 0.24);
    this.tilt = rnd(-0.32, 0.32);
    this.spin = sideRnd();
    this.incl = rnd(0.16, 0.23);
    this.a0 = rnd(0, TAU);
    this.clumps = Array.from({ length: isSmall ? 240 : 420 }, () => ({ f: Math.pow(Math.random(), 1.5), a: Math.random() * TAU, s: Math.random() }));
    this.shell = new Dust(); this.stream = new Dust(); this.sand = new Dust(); this.jet = new Dust();
    this.collapsed = false; this.popped = false; this.popT = 0;
    this.resize();
  },
  resize() {
    this.hx = W * (0.5 + this.side * (isSmall ? 0.22 : 0.27));
    this.hy = H * this.fy;
    this.Rmax = Math.min(W, H) * (isSmall ? 0.05 : 0.045);
    this.G = Math.pow(this.Rmax * 3, 3) * 1.3;
  },
  toScreen(u: any, v: any) {
    const c = Math.cos(this.tilt), s = Math.sin(this.tilt);
    const y = v * this.incl;
    return [this.hx + u * c - y * s, this.hy + u * s + y * c];
  },
  update(t: any, dt: any) {
    const TC = this.TC;
    this.R = t > TC ? this.Rmax * easeOut3((t - TC) / 4.2) * (1 - smooth(13.4, 15.9, t)) : 0;
    this.I = smooth(3.4, 7.8, t) * (1 - smooth(12.3, 15.2, t));
    this.jets = bump(8.2, 8.9, 11.9, 12.8, t);
    this.rin = this.R * 1.32;
    this.rout = this.R * (2.6 + 2.9 * this.I);
    const k = Math.min(W, H) / 900;

    if (!this.collapsed && t >= TC) {
      this.collapsed = true;
      for (let i = 0; i < 340; i++) {
        const a = rnd(0, TAU), sp = rnd(30, 190) * k * (Math.random() < 0.2 ? 1.6 : 1);
        this.shell.add({ x: this.hx, y: this.hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.9, life: rnd(3.5, 6), s: rnd(0.7, 1.6) });
      }
    }
    if (this.collapsed && !this.popped && t > 15.9) {
      this.popped = true; this.popT = t;
      for (let i = 0; i < 120; i++) {
        const a = rnd(0, TAU), sp = rnd(20, 90) * k;
        this.shell.add({ x: this.hx, y: this.hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 1.2, life: rnd(1, 2), s: rnd(0.6, 1.2) });
      }
    }
    if (t >= TC) V.flash += 0.6 * Math.exp(-(t - TC) * 3);
    if (this.popped) V.flash += 0.2 * Math.exp(-(t - this.popT) * 5);

    // The star's debris: a tidal stream that winds into the disk (disk plane).
    const feed = bump(3.0, 3.6, 7.6, 8.8, t);
    if (feed > 0) {
      const n = Math.floor(Math.random() + 90 * feed * dt);
      for (let i = 0; i < n; i++) {
        const a = this.a0 + rnd(-0.12, 0.12) + (t - 3) * 0.08 * this.spin;
        const r0 = this.Rmax * rnd(5.6, 6.6);
        const vt = Math.sqrt(this.G / r0) * rnd(0.5, 0.66) * this.spin;
        this.stream.add({ x: Math.cos(a) * r0, y: Math.sin(a) * r0, vx: -Math.sin(a) * vt, vy: Math.cos(a) * vt, life: 14, s: rnd(0.8, 1.5), b: rnd(0.5, 1) });
      }
    }
    const G = this.G, rin = this.rin, soft = this.Rmax * this.Rmax * 0.3;
    this.stream.step(dt, (p: any, h: any) => {
      for (let s = 0; s < 3; s++) {
        const hh = h / 3, d2 = p.x * p.x + p.y * p.y, d = Math.sqrt(d2) + 1e-3;
        const a = -G / (d2 + soft);
        p.vx += ((a * p.x) / d) * hh; p.vy += ((a * p.y) / d) * hh;
        p.vx *= 1 - 0.18 * hh; p.vy *= 1 - 0.18 * hh;   // viscous drag: orbits decay inwards
        p.x += p.vx * hh; p.y += p.vy * hh;
      }
      if (Math.hypot(p.x, p.y) < Math.max(rin, 2) * 0.95) p.age = p.life;
      return false;
    });

    // Sand torn off the dunes: it peels off slowly, then is steered along an
    // inward spiral that speeds up as it closes in, and is swallowed.
    const lift = smooth(4.4, 5.4, t) * (1 - smooth(12.4, 13.2, t));
    if (lift > 0) {
      const n = Math.floor(Math.random() + (isSmall ? 320 : 480) * lift * dt);
      for (let i = 0; i < n; i++) {
        const z = rnd(12, 42);
        const x = V.unprojX(this.hx + rnd(-1, 1) * W * 0.34, z);
        const [sx, sy] = V.proj(x, V.ground(x, z), z);
        if (sy > H) continue;
        this.sand.add({ x: sx, y: sy, vx: rnd(-6, 6) * k, vy: -rnd(10, 40) * k, home: sy, life: 16, s: rnd(0.6, 1.4), fall: false });
      }
    }
    const hx = this.hx, hy = this.hy, R = this.R, spin = this.spin;
    const holding = R > this.Rmax * 0.3;
    this.sand.step(dt, (p: any, h: any) => {
      if (!p.fall && !holding && t > 12) p.fall = true;
      if (p.fall) {
        p.vy += 240 * h; p.vx *= 1 - 0.8 * h;
        p.x += p.vx * h; p.y += p.vy * h;
        if (p.y >= p.home) p.age = p.life;
        return false;
      }
      const dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy) + 1e-3;
      const ramp = Math.min(1, 0.25 + p.age * 0.6);
      const vin = 150 * k * (1 + (320 * k) / (d + 18 * k)) * ramp;
      const vt = spin * vin * 0.8 * clamp01(1.5 - d / (R * 9 + 1));
      const tx = (dx / d) * vin - (dy / d) * vt, ty = (dy / d) * vin + (dx / d) * vt;
      const st = 1 - Math.exp(-h * (3 + (4 * vin) / d)); // faster than the orbit turns, so it can't settle into one
      p.vx += (tx - p.vx) * st; p.vy += (ty - p.vy) * st;
      p.x += p.vx * h; p.y += p.vy * h;
      if (d < Math.max(R * 1.08, 3)) p.age = p.life;
      return false;
    });

    // Relativistic jets along the disk's axis.
    if (this.jets > 0) {
      const ax = -Math.sin(this.tilt), ay = Math.cos(this.tilt);
      const n = Math.floor(Math.random() + 260 * this.jets * dt);
      for (let i = 0; i < n; i++) {
        const sg = sideRnd(), sp = rnd(0.5, 1) * H * 0.42, lat = rnd(-1, 1) * 10 * k;
        this.jet.add({ x: hx + ax * sg * R * 0.8, y: hy + ay * sg * R * 0.8, vx: ax * sg * sp - ay * lat, vy: ay * sg * sp + ax * lat, drag: 1.1, life: rnd(0.45, 0.8), s: rnd(0.7, 1.5) });
      }
    }
    this.jet.step(dt);
    const back = smooth(TC + 0.5, TC + 2.2, t);
    this.shell.step(dt, (p: any, h: any) => {
      if (back <= 0 || this.R < 0.5) return;
      const dx = this.hx - p.x, dy = this.hy - p.y, d = Math.hypot(dx, dy) + 1e-3;
      const acc = back * 320 * k * (1 + (140 * k) / (d + 8 * k));
      p.vx += (dx / d) * acc * h - (dy / d) * acc * 0.35 * this.spin * h;
      p.vy += (dy / d) * acc * h + (dx / d) * acc * 0.35 * this.spin * h;
      if (p.age > 0.4 && d < this.R * 1.05) p.age = p.life;
    });
    for (const c of this.clumps) c.a += this.spin * 1.7 * Math.pow(1 / (1 + c.f * 2.2), 1.5) * dt;
  },
  star(s: any, o: any, t: any) {
    const R = this.R;
    if (R < 0.2) return;
    let dx = s.x - this.hx, dy = s.y - this.hy;
    let r = Math.hypot(dx, dy) || 1;
    // Stars inside the reach get pulled in along a spiral (and grow faint).
    const Rs = Math.min(W, H) * 0.34;
    const eat = this.I * Math.pow(clamp01(1.3 - r / Rs), 1.1) * smooth(4.2, 9.5, t);
    let f = 0;
    if (eat > 0) {
      f = Math.min(0.92, eat * 0.85);
      const a0 = Math.atan2(dy, dx) + this.spin * f * 2.2;
      r *= 1 - f;
      dx = Math.cos(a0) * r; dy = Math.sin(a0) * r;
      o.a *= Math.pow(1 - f, 2.6);
    }
    const Re = R * 3.4;
    if (r > Re * 11) { o.ox = this.hx + dx - s.x; o.oy = this.hy + dy - s.y; return; }
    const r1 = (r + Math.sqrt(r * r + 4 * Re * Re)) / 2;
    const ang = Math.atan2(dy, dx) + (this.spin * 0.85 * (Re * Re)) / (r * r + Re * Re);
    o.ox = this.hx + Math.cos(ang) * r1 - s.x;
    o.oy = this.hy + Math.sin(ang) * r1 - s.y;
    o.a *= 1 + 3.2 * (1 - f) * Math.exp(-(((r1 - Re) / (Re * 0.25)) ** 2));
    const r2 = (Math.sqrt(r * r + 4 * Re * Re) - r) / 2;
    if (r2 > R * 1.04 && r < Re * 7 && f < 0.3) dot(this.hx - Math.cos(ang) * r2, this.hy - Math.sin(ang) * r2, s.r, 0.5 * s.alpha);
  },
  shake(t: any) {
    const k = Math.min(W, H) / 900;
    const boom = t >= this.TC ? 6 * Math.exp(-(t - this.TC) * 2.5) : 0;
    return (boom + 2.2 * this.I + 1.5 * this.jets) * k;
  },
  dune(p: any, x: any, h: any, out: any) {
    const I = this.I + this.jets * 0.3;
    if (I < 0.01) return;
    const m0 = Math.min(W, H);
    const ddx = out.sx - this.hx, ddy = out.sy - this.hy;
    const d = Math.hypot(ddx, ddy) + 1;
    const far = clamp01((p.z - 6) / (Z_FAR - 6));
    const fall = Math.exp(-((ddx / (W * 0.3)) ** 2));
    out.dh += this.I * fall * far * far * 6;
    const P = (this.I * m0 * 0.13 * (0.35 + 0.65 * far)) / (1 + (d / (m0 * 0.38)) ** 2);
    const m = Math.min(P, d * 0.45);
    out.dx -= (ddx / d) * m; out.dy -= (ddy / d) * m;
    out.glow += I * fall * far * 0.6;
  },
  drawRings(t: any, far: any) {
    const { hx, hy, R, I, tilt, incl, spin, rin, rout } = this;
    const NR = isSmall ? 13 : 18, NS = isSmall ? 30 : 38;
    const dr = (rout - rin) / NR;
    ctx.lineCap = "butt";
    for (let j = 0; j < NR; j++) {
      const f = j / (NR - 1);
      const r = lerp(rin, rout, Math.pow(f, 1.25));
      const br = Math.pow(rin / r, 2) * (j === 0 ? 1.35 : 1);
      const om = spin * 1.6 * Math.pow(rin / r, 1.5);
      for (let k = 0; k < NS; k++) {
        const p0 = (k / NS) * TAU, p1 = ((k + 1) / NS) * TAU, pm = (p0 + p1) / 2;
        const back = Math.sin(pm) < 0;
        if (back !== far) continue;
        const dop = 0.2 + 1.25 * Math.pow((1 + spin * Math.cos(pm)) / 2, 2.4);
        const ph = pm - om * t;
        const turb = 0.7 + 0.18 * Math.sin(3 * ph + j * 1.7) + 0.12 * Math.sin(7 * ph + j * 2.9);
        const a = I * br * dop * turb * 0.95;
        if (a < 0.01) continue;
        stroke(a, Math.max(0.7, dr * incl * 1.7 + 0.4));
        ctx.beginPath(); ctx.ellipse(hx, hy, r, r * incl, tilt, p0, p1 + 0.015); ctx.stroke();
        if (far) {
          // Light from the far side, bent over the top of the shadow (and a
          // fainter image under it).
          const rho = R * (1.06 + 0.42 * Math.pow(f, 0.85));
          const q0 = -Math.PI / 2 + Math.cos(p0) * (Math.PI / 2) * 0.97, q1 = -Math.PI / 2 + Math.cos(p1) * (Math.PI / 2) * 0.97;
          this.lensed.push(rho, Math.min(q0, q1) + tilt, Math.max(q0, q1) + tilt + 0.015, Math.min(1, a * 1.1));
          const rho2 = R * (1.03 + 0.12 * f);
          const s0 = Math.PI / 2 - Math.cos(p0) * (Math.PI / 2) * 0.97, s1 = Math.PI / 2 - Math.cos(p1) * (Math.PI / 2) * 0.97;
          this.lensed.push(rho2, Math.min(s0, s1) + tilt, Math.max(s0, s1) + tilt + 0.015, a * 0.32);
        }
      }
    }
  },
  drawHole(t: any) {
    const { hx, hy, R, I } = this;
    this.lensed = [];
    const near: any[] = [];
    additive(() => {
      sprite(GLOW, hx, hy, R * 9, 0.07 * I);
      this.drawRings(t, true);
      for (const c of this.clumps) {
        const r = lerp(this.rin, this.rout, c.f);
        const u = Math.cos(c.a) * r, v = Math.sin(c.a) * r;
        const [x, y] = this.toScreen(u, v);
        const dop = 0.3 + 1.1 * Math.pow((1 + this.spin * Math.cos(c.a)) / 2, 2);
        const a = I * (0.35 + 0.65 * (1 - c.f)) * dop * (0.6 + 0.4 * Math.sin(t * 3 + c.s * 20));
        if (v < 0) dot(x, y, 0.8 + (1 - c.f) * 1.1, a); else near.push(x, y, 0.8 + (1 - c.f) * 1.1, a);
      }
      for (const p of this.stream.list) {
        const [x, y] = this.toScreen(p.x, p.y);
        if (p.y < 0) dot(x, y, p.s, 0.75 * p.b); else near.push(x, y, p.s, 0.75 * p.b);
      }
      flush(true);
    });
    // The shadow.
    ctx.fillStyle = `rgb(${PAPER})`;
    ctx.beginPath(); ctx.arc(hx, hy, R, 0, TAU); ctx.fill();
    additive(() => {
      const L = this.lensed;
      const NR = isSmall ? 13 : 18;
      for (let i = 0; i < L.length; i += 4) {
        stroke(L[i + 3], Math.max(0.8, ((0.42 * R) / NR) * 2.2));
        ctx.beginPath(); ctx.arc(hx, hy, L[i], L[i + 1], L[i + 2]); ctx.stroke();
      }
      const lens = R / this.Rmax;
      stroke(0.85 * lens, 1.2); ctx.beginPath(); ctx.arc(hx, hy, R * 1.035, 0, TAU); ctx.stroke();
      stroke(0.18 * lens, 3.5); ctx.beginPath(); ctx.arc(hx, hy, R * 1.07, 0, TAU); ctx.stroke();
      this.drawRings(t, false);
      for (let i = 0; i < near.length; i += 4) dot(near[i], near[i + 1], near[i + 2], near[i + 3]);
      flush(true);
    });
  },
  sky(t: any) {
    const { hx, hy, TC } = this;
    const k = Math.min(W, H) / 900;
    // The progenitor star: brightens, pulses faster and faster, then implodes.
    if (t < TC + 0.02) {
      const b = smooth(0, 2.1, t);
      const pulse = Math.sin(t * t * 4.5) * 0.5 + 0.5;
      const pinch = 1 - smooth(2.25, TC, t);
      additive(() => {
        sprite(GLOW, hx, hy, (10 + 46 * b * (0.8 + 0.2 * pulse)) * k * pinch + 2, (0.35 + 0.5 * b) * pinch + 0.15);
        dot(hx, hy, (1.4 + 2.6 * b + pulse) * pinch + 1, 1);
        flush(true);
      });
    }
    if (this.R > 0.3 || this.I > 0.01) this.drawHole(t);
    additive(() => {
      if (t >= TC) {
        const e = t - TC;
        sprite(GLOW, hx, hy, Math.min(W, H) * (0.08 + e * 0.5), 0.95 * Math.exp(-e * 3.2));
        const L = 140 * k * Math.exp(-e * 1.6);
        stroke(0.6 * Math.exp(-e * 2.2), 1);
        ctx.beginPath(); ctx.moveTo(hx - L, hy); ctx.lineTo(hx + L, hy); ctx.moveTo(hx, hy - L * 0.6); ctx.lineTo(hx, hy + L * 0.6); ctx.stroke();
      }
      if (this.popped) {
        const e = t - this.popT;
        sprite(GLOW, hx, hy, 60 * k + e * 40, 0.8 * Math.exp(-e * 4));
      }
      for (const p of this.shell.list) dot(p.x, p.y, p.s, (1 - p.age / p.life) * 0.85);
      for (const p of this.jet.list) dot(p.x, p.y, p.s, (1 - p.age / p.life) * 0.8);
      flush(true);
      if (this.jets > 0) {
        const ax = -Math.sin(this.tilt), ay = Math.cos(this.tilt);
        for (const sg of [-1, 1]) for (let i = 1; i <= 4; i++) sprite(GLOW, hx + ax * sg * this.R * (1 + i * 1.3), hy + ay * sg * this.R * (1 + i * 1.3), this.R * (1.4 - i * 0.2), 0.12 * this.jets * (1 + 0.3 * noise(t * 9 + i)));
      }
    });
    for (const p of this.sand.list) {
      dot(p.x, p.y, p.s, 0.75);
      dot(p.x - p.vx * 0.022, p.y - p.vy * 0.022, p.s * 0.8, 0.32);
    }
    flush(false);
  },
};

/* =============================================================================
   2 · Nave
   A craft swoops in on a spring (overshoots, settles, banks into its turns),
   hovers, opens a volumetric beam that maps the sand with a scan line and a
   mesh and lifts grains up; then it dips, spins up and leaves.
   ========================================================================== */
const ship: DuneEvent = {
  id: "nave", name: "Nave", duration: 18, DEPART: 13.6,
  start() {
    this.side = sideRnd();
    this.pos = null; this.vel = [0, 0, 0]; this.prevVel = [0, 0, 0];
    this.bank = 0; this.pitch = 0; this.spinA = 0;
    this.trail = []; this.kick = new Dust(); this.boomT = -1;
    this.motes = Array.from({ length: isSmall ? 220 : 380 }, () => ({ h: Math.random(), a: Math.random() * TAU, f: Math.sqrt(Math.random()), sp: rnd(0.08, 0.22), w: Math.random() }));
    this.seedA = rnd(0, 10);
  },
  hover() {
    const hz = 16;
    return [V.unprojX(W * (0.5 + this.side * (isSmall ? 0.2 : 0.26)), hz), V.unprojY(H * (isSmall ? 0.25 : 0.28), hz), hz];
  },
  targetAt(t: any) {
    const hv = this.hover();
    if (t < 4.6) {
      const s = this.side;
      const P0 = [hv[0] - s * 48, hv[1] + 24, 110], P1 = [hv[0] - s * 30, hv[1] + 10, 55], P2 = [hv[0] + s * 6, hv[1] + 3, 26];
      const q = easeInOut3(t / 4.6), m = 1 - q;
      return [0, 1, 2].map((i) => m * m * m * P0[i] + 3 * m * m * q * P1[i] + 3 * m * q * q * P2[i] + q * q * q * hv[i]);
    }
    const tau = t - 4.6;
    const d = [Math.sin(tau * 0.45 + this.seedA) * 0.9, Math.sin(tau * 0.9 + 1) * 0.12, Math.sin(tau * 0.3) * 0.6];
    const dip = bump(12.6, 13.2, 13.4, 13.6, t) * 0.45;
    return [hv[0] + d[0], hv[1] + d[1] - dip, hv[2] + d[2]];
  },
  update(t: any, dt: any) {
    if (!this.pos) { this.pos = this.targetAt(0); this.vel = [0, -2, -30]; }
    const P = this.pos, Vv = this.vel;
    this.prevVel = Vv.slice();
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let s = 0; s < n; s++) {
      if (t < this.DEPART) {
        const T = this.targetAt(t);
        const K = 16, C = 2 * Math.sqrt(K) * 0.55;
        for (let i = 0; i < 3; i++) { Vv[i] += (K * (T[i] - P[i]) - C * Vv[i]) * h; P[i] += Vv[i] * h; }
      } else {
        const e = t - this.DEPART;
        const dir = [this.side * 0.5, 0.33, 1], l = Math.hypot(...dir);
        const acc = 26 + 220 * e * e;
        for (let i = 0; i < 3; i++) { Vv[i] += (dir[i] / l) * acc * h; P[i] += Vv[i] * h; }
      }
    }
    const ax = (Vv[0] - this.prevVel[0]) / Math.max(dt, 1e-3);
    this.bank = lerp(this.bank, clamp(-ax * 0.045, -0.55, 0.55), 1 - Math.exp(-dt * 6));
    this.pitch = lerp(this.pitch, clamp(-Vv[2] * 0.01, -0.3, 0.3), 1 - Math.exp(-dt * 4));
    const charge = smooth(12.6, 13.6, t);
    this.spinA += (1.1 + 9 * charge) * dt;
    this.beam = bump(5.4, 6.4, 11.4, 12.4, t);
    this.ext = smooth(5.4, 6.2, t) * (1 - smooth(11.6, 12.4, t));
    this.rb = 2.5;
    if (P[2] > 1) {
      const [sx, sy] = V.proj(P[0], P[1], P[2]);
      this.trail.unshift([sx, sy]);
      if (this.trail.length > 30) this.trail.pop();
    }
    if (t > this.DEPART && this.boomT < 0) {
      this.boomT = t; this.boomX = P[0]; this.boomZ = P[2];
      for (let i = 0; i < 260; i++) {
        const a = rnd(0, TAU), r = rnd(0.2, 1.5), sp = rnd(1, 4);
        const x = P[0] + Math.cos(a) * r, z = P[2] + Math.sin(a) * r;
        this.kick.add({ x, y: V.ground(x, z) + 0.05, z, vx: Math.cos(a) * sp, vy: rnd(0.3, 1.6), vz: Math.sin(a) * sp * 0.6, g: -3, drag: 1.2, life: rnd(1.2, 2.4), s: rnd(0.8, 1.6) });
      }
    }
    this.kick.step(dt);
    if (this.beam > 0.01) V.lights.push({ x: P[0], y: V.ground(P[0], P[2]) + 0.4, z: P[2], i: 0.9 * this.beam, r: this.rb * 0.9, exp: true });
    if (t < this.DEPART + 1 && P[2] > 1) V.lights.push({ x: P[0], y: P[1], z: P[2], i: 0.18 + 0.25 * charge, r: 7, exp: true });
  },
  dune(p: any, x: any, h: any, out: any, t: any) {
    const b = this.beam, P = this.pos;
    if (b > 0.01) {
      const dx = x - P[0], dz = p.z - P[2];
      if (dx > -4 && dx < 4 && dz > -4 && dz < 4) {
        const d = Math.hypot(dx, dz), rb = this.rb * this.ext;
        if (d < rb) {
          const scanZ = P[2] + rb - frac(V.time * 0.36) * rb * 2;
          const ds = p.z - scanZ;
          if (ds > -0.18 && ds < 0.18) { out.glow += 1.4 * (1 - Math.abs(ds) / 0.18); out.size *= 1.5; }
          if (ds > 0) {
            const zz = p.z + V.travel;
            const g = Math.min(frac(x * 1.5), 1 - frac(x * 1.5), frac(zz * 1.5), 1 - frac(zz * 1.5));
            if (g < 0.08) out.glow += 1.2 * b;
          }
          if (p.seed < 0.12) {
            const q = frac(V.time * 0.3 + p.seed * 23);
            const lift = Math.pow(q, 1.6) * this.ext;
            const yy = lerp(h, P[1] - 0.3, lift);
            const xx = lerp(x, P[0], lift * 0.9) + Math.cos(q * 9 + p.seed * 40) * 0.3 * (1 - lift);
            const zc = lerp(p.z, P[2], lift * 0.9);
            const [nx, ny] = V.proj(xx, yy, zc);
            out.dx += nx - out.sx; out.dy += ny - (V.horizon + (V.camY - h) * (V.focal / p.z) * 0.55); out.glow += lift;
            if (q > 0.9) out.alpha = 0;
          }
        } else if (d < rb + 0.16) out.glow += 0.7 * b;
      }
    }
    if (this.boomT > 0) {
      const age = t - this.boomT;
      const w = Math.hypot(x - this.boomX, p.z - this.boomZ) - age * 7;
      if (w < 5 && w > -5) {
        const wave = Math.exp(-(w * w) / 2.5) * Math.cos(w * 2.3) * Math.exp(-age * 0.6);
        out.dh += wave * 0.45;
        if (wave > 0) out.glow += wave * 0.7;
      }
    }
  },
  drawBeam(t: any) {
    const P = this.pos, b = this.beam, ext = this.ext;
    if (b < 0.01) return;
    const rb = this.rb * Math.max(0.05, ext);
    const gy = V.ground(P[0], P[2]);
    const top = V.proj(P[0], P[1] - 0.22, P[2]);
    const gnd = V.proj(P[0], gy, P[2]);
    const ps = V.focal / P[2];
    const botY = lerp(top[1], gnd[1], ext);
    const botW = lerp(0.25, rb, ext) * ps;
    const topW = 0.28 * ps;
    additive(() => {
      const g = ctx.createLinearGradient(0, top[1], 0, botY);
      g.addColorStop(0, `rgba(${INK},${0.022 * b})`);
      g.addColorStop(0.6, `rgba(${INK},${0.012 * b})`);
      g.addColorStop(1, `rgba(${INK},${0.008 * b})`);
      for (let i = 1; i <= 18; i++) {
        const f = Math.pow(i / 18, 0.8);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(top[0] - topW * f, top[1]); ctx.lineTo(top[0] + topW * f, top[1]);
        ctx.lineTo(gnd[0] + botW * f, botY); ctx.lineTo(gnd[0] - botW * f, botY);
        ctx.closePath(); ctx.fill();
      }
      // Footprint glow, squashed onto the ground plane.
      const zA = V.proj(P[0], gy, P[2] - rb)[1], zB = V.proj(P[0], gy, P[2] + rb)[1];
      ctx.save();
      ctx.translate(gnd[0], (zA + zB) / 2);
      ctx.scale(1, Math.max(0.08, Math.abs(zA - zB) / 2 / Math.max(1, botW)));
      sprite(GLOW, 0, 0, botW * 1.3, 0.28 * b * ext);
      ctx.restore();
      ctx.globalAlpha = 1;
      for (const m of this.motes) {
        m.h = frac(m.h + m.sp * (1 / 60));
        const r = lerp(rb, 0.22, m.h) * m.f;
        const a = m.a + m.h * 4;
        const x = P[0] + Math.cos(a) * r, z = P[2] + Math.sin(a) * r * 0.7;
        const y = lerp(V.ground(x, z), P[1] - 0.22, m.h);
        const [px, py] = V.proj(x, y, z);
        if (py > botY + 2) continue;
        dot(px, py, 0.9 + m.w * 0.7, 0.45 * b * Math.sin(m.h * Math.PI) * (0.5 + 0.5 * Math.sin(t * 6 + m.w * 30)));
      }
      flush(true);
    });
  },
  drawShip(t: any) {
    const P = this.pos;
    if (P[2] < 2) return;
    const [cx, cy] = V.proj(P[0], P[1], P[2]);
    const ps = V.focal / P[2];
    const R = 1.25;
    const a = R * ps;
    if (a < 0.6) return;
    const elev = Math.atan2(P[1] - V.camY, P[2]) + this.pitch;
    const b = a * clamp(Math.sin(elev) * 0.7, 0.1, 0.34);
    const th = R * 0.16 * ps * 0.55;
    const fade = 1 - smooth(this.DEPART + 0.8, this.DEPART + 1.6, t);
    const glint = smooth(this.DEPART, this.DEPART + 0.5, t);
    const charge = smooth(12.6, 13.6, t);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.bank);
    ctx.globalAlpha = fade;
    // Dome peeking over the far rim.
    ctx.fillStyle = shade(0.02);
    ctx.beginPath(); ctx.ellipse(0, -th * 0.9, a * 0.36, th * 2.6 + a * 0.05, 0, Math.PI, TAU); ctx.fill();
    stroke(0.5 * fade, 1);
    ctx.beginPath(); ctx.ellipse(0, -th * 0.9, a * 0.36, th * 2.6 + a * 0.05, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    // Hull: moonlit rim band on top, the underside below.
    const g = ctx.createLinearGradient(0, -b - th, 0, b);
    g.addColorStop(0, shade(0.23)); g.addColorStop(0.22, shade(0.075)); g.addColorStop(1, shade(0.02));
    ctx.fillStyle = g;
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.ellipse(0, -th, a, b, 0, Math.PI, TAU);
    ctx.ellipse(0, 0, a, b, 0, 0, Math.PI);
    ctx.closePath(); ctx.fill();
    stroke(0.6 * fade, 1.1);
    ctx.beginPath(); ctx.ellipse(0, -th, a, b, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    stroke(0.18 * fade, 0.8);
    ctx.beginPath(); ctx.ellipse(0, 0, a, b, 0, 0, Math.PI); ctx.stroke();
    ctx.globalAlpha = 1;
    // Underside: dotted rings and spokes, slowly turning.
    for (const s of [0.82, 0.58, 0.3]) {
      const n = Math.max(12, Math.round(a * s * 0.5));
      for (let i = 0; i < n; i++) { const q = (i / n) * TAU + this.spinA * 0.2 * (s > 0.5 ? 1 : -1); dot(Math.cos(q) * a * s, Math.sin(q) * b * s, 0.9, 0.3 * fade); }
    }
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU + this.spinA * 0.2;
      for (let j = 0; j < 6; j++) { const r = lerp(0.32, 0.8, j / 5); dot(Math.cos(q) * a * r, Math.sin(q) * b * r, 0.8, 0.18 * fade); }
    }
    flush(false);
    // Running lights around the rim and the emitter under it.
    additive(() => {
      const NL = 14;
      for (let i = 0; i < NL; i++) {
        const q = (i / NL) * TAU + this.spinA;
        const on = 0.2 + 0.8 * Math.pow(Math.max(0, Math.cos(q * 2 - t * 4)), 6);
        const x = Math.cos(q) * a, y = Math.sin(q) * b - (Math.sin(q) < 0 ? th * 0.5 : 0);
        const br = (Math.sin(q) > 0 ? 1 : 0.55) * on * fade;
        sprite(GLOW, x, y, Math.max(5, a * 0.17) * (0.6 + on), br * 0.8);
        dot(x, y, Math.max(1.7, a * 0.045), br);
      }
      flush(true);
      sprite(GLOW, 0, b * 0.08, a * (0.35 + 0.25 * this.beam), (0.25 + 0.6 * this.beam + 0.5 * charge) * fade);
    });
    ctx.restore();
    if (glint > 0) {
      additive(() => {
        const g2 = glint * (1 - smooth(this.DEPART + 1.2, this.DEPART + 2.4, t));
        sprite(GLOW, cx, cy, 30 + 60 * (1 - fade), 0.8 * g2);
        const L = 40 * (1 - fade) + 10;
        stroke(0.5 * g2, 1);
        ctx.beginPath(); ctx.moveTo(cx - L, cy); ctx.lineTo(cx + L, cy); ctx.moveTo(cx, cy - L * 0.5); ctx.lineTo(cx, cy + L * 0.5); ctx.stroke();
      });
    }
  },
  sky() {
    // Streak while it moves fast (arrival and departure).
    const sp = (Math.hypot(...this.vel) / Math.max(1, this.pos[2])) * V.focal * 0.01;
    const k = clamp01((sp - 1) / 6);
    if (k > 0.02) {
      additive(() => {
        const tr = this.trail;
        for (let i = 1; i < tr.length; i++) {
          const f = 1 - i / tr.length;
          stroke(0.55 * f * k, 0.5 + 2.4 * f);
          ctx.beginPath(); ctx.moveTo(tr[i - 1][0], tr[i - 1][1]); ctx.lineTo(tr[i][0], tr[i][1]); ctx.stroke();
        }
      });
    }
  },
  front(t: any) {
    this.drawBeam(t);
    if (t < this.DEPART + 2.5) this.drawShip(t);
    for (const p of this.kick.list) {
      if (p.z < 1) continue;
      const [x, y] = V.proj(p.x, p.y, p.z);
      if (!hidden(x, y, p.z)) dot(x, y, p.s * Math.min(1.6, 12 / p.z), 0.5 * (1 - p.age / p.life));
    }
    flush(false);
  },
};

/* =============================================================================
   3 · Meteoro
   A bolide lights up as it enters, fragments, and strikes the far dunes:
   flash over the ridge, a fireball, an ejecta curtain, incandescent sparks,
   a rising dust column, a shock ring that rolls through the sand and shakes
   the view when it arrives, and a glowing crater that drifts closer.
   ========================================================================== */
const meteor: DuneEvent = {
  id: "meteoro", name: "Meteoro", duration: 18, T: 4.4,
  start() {
    this.side = sideRnd();
    this.from = sideRnd();
    this.iz = rnd(24, 29);
    this.ix = this.side * rnd(4.5, 7.5) * (isSmall ? 0.75 : 1);
    this.zw = null;
    const d = [-this.from * rnd(0.7, 1.1), rnd(0.5, 0.75), rnd(0.5, 0.85)], l = Math.hypot(...d);
    this.D = d.map((v) => v / l);
    this.Lp = 105;
    this.frags = [0, 1].map((k) => ({ o: [rnd(-1, 1) * 2.6, 0, rnd(-1, 1) * 2.2], dt: 0.1 + k * 0.12, hit: false, t: 0 }));
    this.train = new Dust(); this.ejecta = new Dust(); this.smoke = new Dust(); this.sparks = new Dust(); this.skirt = new Dust(); this.shed = new Dust();
    this.hit = false;
  },
  cz(zw: any) { return zw - V.travel; },
  /** World point on the path at time t (z is world, anchored to the sand). */
  pathAt(t: any, o = [0, 0, 0], tOff = 0) {
    const q = Math.pow(clamp01(t / (this.T + tOff)), 1.12);
    const S = this.S;
    return [lerp(S[0], this.ix + o[0], q), lerp(S[1], this.gy, q), lerp(S[2], this.zw + o[2], q)];
  },
  impactPoint(o = [0, 0, 0]) { return [this.ix + o[0], this.gy, this.zw + o[2]]; },
  burst(I: any, scale: any) {
    const n = Math.round((isSmall ? 650 : 1300) * scale);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), el = rnd(0.55, 1.05), sp = (2.5 + 11 * Math.pow(Math.random(), 2.2)) * Math.sqrt(scale);
      this.ejecta.add({ x: I[0], y: I[1] + 0.1, z: I[2], vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp, g: -7, drag: 0.12, life: rnd(4, 7), s: rnd(0.8, 1.7), landed: false });
    }
    for (let i = 0; i < 70 * scale; i++) {
      const a = rnd(0, TAU), el = rnd(0.3, 1.2), sp = rnd(8, 17) * Math.sqrt(scale);
      this.sparks.add({ x: I[0], y: I[1] + 0.2, z: I[2], vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp, g: -8, drag: 0.3, life: rnd(0.9, 1.7), s: rnd(1, 2), px: null, py: null });
    }
    for (let i = 0; i < 420 * scale; i++) {
      const a = rnd(0, TAU), r = rnd(0, 0.7);
      this.smoke.add({ x: I[0] + Math.cos(a) * r, y: I[1] + rnd(0, 0.4), z: I[2] + Math.sin(a) * r, vx: Math.cos(a) * rnd(0.2, 1.2), vy: rnd(2.5, 6.5) * Math.sqrt(scale), vz: Math.sin(a) * rnd(0.2, 1.2), drag: 0.55, life: rnd(7, 12), s: rnd(0.5, 1.1), cap: rnd(6, 9) * scale, a });
    }
  },
  update(t: any, dt: any) {
    if (this.zw === null) {
      this.zw = this.iz + V.travel + this.T * 0.55;
      this.gy = terrain(this.ix + V.sway, this.iz, this.zw - this.iz);
      // Entry point high in the sky, off to one side and further away.
      const zs = this.iz + rnd(14, 24);
      const half = ((W / 2) * zs) / V.focal;
      this.S = [this.ix - this.from * half * rnd(0.7, 1.15), V.unprojY(-H * rnd(0.02, 0.12), zs), this.zw + (zs - this.iz)];
    }
    const age = t - this.T;
    if (!this.hit && t >= this.T) { this.hit = true; this.burst(this.impactPoint(), 1); }
    for (const f of this.frags) if (!f.hit && t >= this.T + f.dt) { f.hit = true; f.t = t; this.burst(this.impactPoint(f.o), 0.25); }

    if (t < this.T) {
      const P = this.pathAt(t);
      for (let i = 0; i < 3; i++) this.train.add({ x: P[0] + rnd(-0.15, 0.15), y: P[1] + rnd(-0.15, 0.15), z: P[2], vx: rnd(-0.1, 0.1), vy: rnd(-0.05, 0.1), vz: 0, drag: 0.2, life: rnd(3.5, 6.5), s: rnd(0.25, 0.5) });
      const zc = this.cz(P[2]);
      const q = t / this.T;
      if (zc > 1) V.lights.push({ x: P[0], y: P[1], z: zc, i: 0.25 + 1.8 * q * q, r: 9 + 8 * q, exp: false });
    }
    this.train.step(dt, (p: any, h: any) => { p.x += 0.35 * h + noise(p.y * 0.3 + V.time * 0.2) * 0.25 * h; });
    const Ic = this.impactPoint();
    const izc = this.cz(Ic[2]);
    if (this.hit) {
      V.flash += 0.9 * Math.exp(-age * 5);
      V.lights.push({ x: Ic[0], y: Ic[1] + 2, z: izc, i: 3.2 * Math.exp(-age * 1.6), r: 7, exp: false });
      V.lights.push({ x: Ic[0], y: Ic[1] + 0.2, z: izc, i: 0.9 * Math.exp(-age * 0.3) * (0.85 + 0.15 * noise(t * 8)), r: 1.7, exp: true });
      // Dust curtain riding the shock ring.
      const rs = age * 9;
      if (age < 3.2) {
        for (let i = 0; i < 26; i++) {
          const a = rnd(0, TAU), x = Ic[0] + Math.cos(a) * rs, zw = Ic[2] + Math.sin(a) * rs;
          const z = this.cz(zw);
          if (z < 1.5 || z > Z_FAR) continue;
          this.skirt.add({ x, y: V.ground(x, z), z: zw, vx: Math.cos(a) * 1.5, vy: rnd(0.6, 2.2), vz: Math.sin(a) * 1.5, g: -2.2, drag: 1, life: rnd(0.8, 1.6), s: rnd(0.8, 1.5) });
        }
      }
    }
    this.ejecta.step(dt, (p: any) => {
      if (p.landed) return false;
      const g = V.ground(p.x, this.cz(p.z));
      if (p.y < g && p.vy < 0) { p.landed = true; p.y = g; p.life = p.age + rnd(1, 2.4); return false; }
    });
    this.sparks.step(dt);
    this.skirt.step(dt);
    this.smoke.step(dt, (p: any, h: any) => {
      if (p.y - this.gy > p.cap * 0.75) { p.vx += Math.cos(p.a) * 1.6 * h; p.vz += Math.sin(p.a) * 1.0 * h; p.vy *= 1 - 0.9 * h; }
      p.vx += 0.3 * h;
    });
    this.shed.step(dt);
  },
  shake(t: any) {
    if (!this.hit) return 0;
    const age = t - this.T;
    const arrive = (this.iz - 2) / 9;
    return 2.5 * Math.exp(-age * 7) + (age > arrive ? 11 * Math.exp(-(age - arrive) * 3) : 0);
  },
  dune(p: any, x: any, h: any, out: any, t: any) {
    if (!this.hit) return;
    const age = t - this.T;
    const zw = p.z + V.travel;
    const settle = 1 - smooth(13.5, 18, t);
    const form = smooth(0, 0.25, age);
    for (let c = 0; c < 3; c++) {
      let cx, cz, rc, depth;
      if (c === 0) { cx = this.ix; cz = this.zw; rc = 2.6; depth = 1.4; }
      else { const f = this.frags[c - 1]; if (!f.hit) continue; cx = this.ix + f.o[0]; cz = this.zw + f.o[2]; rc = 0.9; depth = 0.5; }
      const dx = x - cx, dz = zw - cz;
      if (dx > rc * 2.6 || dx < -rc * 2.6 || dz > rc * 2.6 || dz < -rc * 2.6) continue;
      const d = Math.hypot(dx, dz);
      let dh = 0;
      if (d < rc) dh = -depth * (1 - (d / rc) ** 2);
      dh += depth * 0.45 * Math.exp(-(((d - rc) / (rc * 0.2)) ** 2));
      if (d > rc && d < rc * 2.6) dh += depth * 0.1 * (1 - (d - rc) / (rc * 1.6));
      out.dh += dh * settle * form;
      if (d < rc) out.glow += 1.1 * Math.exp(-age * 0.4) * (1 - d / rc) * (0.8 + 0.2 * noise(t * 6 + x * 3));
    }
    const w = Math.hypot(x - this.ix, zw - this.zw) - age * 9;
    if (w < 6 && w > -6) {
      const wave = Math.exp(-(w * w) / 3.5) * Math.cos(w * 2) * Math.exp(-age * 0.25);
      out.dh += wave * 0.9;
      if (wave > 0) out.glow += wave * 0.9;
    }
  },
  sky(t: any) {
    // The persistent smoke train left in the sky.
    for (const p of this.train.list) {
      const z = this.cz(p.z);
      if (z < 2) continue;
      const [x, y] = V.proj(p.x, p.y, z);
      const life = p.age / p.life;
      sprite(SOFT, x, y, (p.s + life * 1.1) * (V.focal / z) * 0.45, 0.07 * (1 - life) * (t < this.T ? 1.5 : 1));
    }
    ctx.globalAlpha = 1;
    if (t >= this.T + 0.02) return;
    // Head, ionisation trail and fragments.
    const q = t / this.T, k = Math.min(W, H) / 900;
    const tf = this.T * 0.72;
    const flare = Math.exp(-(((t - tf) / 0.1) ** 2));
    const heads: any[] = [[[0, 0, 0], 0, 1]];
    if (t > tf) for (const f of this.frags) heads.push([f.o.map((v: any) => v * smooth(tf, this.T, t)), f.dt, 0.45]);
    additive(() => {
      for (const [o, tOff, sc] of heads) {
        const pts = [];
        for (let j = 0; j < 26; j++) {
          const P = this.pathAt(Math.max(0, t - j * 0.028), o, tOff);
          const z = this.cz(P[2]);
          if (z < 1) break;
          pts.push(V.proj(P[0], P[1], z));
        }
        for (let j = 1; j < pts.length; j++) {
          const f = 1 - j / pts.length;
          stroke(Math.min(1, (0.2 + 0.8 * q) * f * sc * 1.1), (0.6 + 3.6 * f * q) * sc + 0.3);
          ctx.beginPath(); ctx.moveTo(pts[j - 1][0], pts[j - 1][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
        }
        const P = this.pathAt(t, o, tOff);
        const z = this.cz(P[2]);
        if (z < 1) continue;
        const [x, y] = V.proj(P[0], P[1], z);
        const b = smooth(0, 1, t) * (0.5 + 0.5 * q) + flare * 1.2;
        sprite(GLOW, x, y, (10 + 52 * q * q) * k * (1 + flare * 1.5) * sc, Math.min(1, 0.55 + 0.45 * b) * sc);
        dot(x, y, (2 + 3 * q) * sc, 1);
        if (Math.random() < 0.7 * sc) this.shed.add({ x, y, vx: rnd(-14, 14), vy: rnd(-10, 14), drag: 1.2, g: 12, life: rnd(0.5, 1.2), s: rnd(0.6, 1.3) });
      }
      for (const p of this.shed.list) dot(p.x, p.y, p.s, 0.8 * (1 - p.age / p.life));
      flush(true);
    });
  },
  front(t: any) {
    if (!this.hit) return;
    const age = t - this.T;
    const Ic = this.impactPoint(), izc = this.cz(Ic[2]);
    const [cx, cy] = V.proj(Ic[0], Ic[1], izc);
    const ps = V.focal / izc;
    // Dust column (normal blending: lit dust, not light), cut by the
    // silhouette of the dunes in front of the impact.
    ctx.save();
    clipAbove(izc - 1.5);
    for (const p of this.smoke.list) {
      const z = this.cz(p.z);
      if (z < 1.5) continue;
      const [x, y] = V.proj(p.x, p.y, z);
      const life = p.age / p.life;
      const lit = 1 + 1.6 * Math.exp(-p.age * 1.2);
      sprite(SOFT, x, y, (p.s + p.age * 0.32) * (V.focal / z) * 0.5, 0.022 * (1 - life) * lit);
    }
    ctx.globalAlpha = 1;
    sprite(GLOW, cx, cy - ps * 0.4, ps * (0.8 + age * 1.6), 0.9 * Math.exp(-age * 2.2));
    ctx.restore();
    ctx.globalAlpha = 1;
    for (const list of [this.ejecta.list, this.skirt.list]) {
      const hotList = list === this.ejecta.list;
      for (const p of list) {
        const z = this.cz(p.z);
        if (z < 1) continue;
        const [x, y] = V.proj(p.x, p.y, z);
        if (hidden(x, y, z)) continue;
        const life = 1 - p.age / p.life;
        const hot = hotList ? Math.exp(-p.age * 0.6) : 0;
        dot(x, y, Math.max(0.7, p.s * Math.min(2, 14 / z)), Math.min(1, (0.35 + 0.6 * hot) * Math.min(1, life * 2)));
      }
    }
    flush(false);
    additive(() => {
      for (const p of this.sparks.list) {
        const z = this.cz(p.z);
        if (z < 1) continue;
        const [x, y] = V.proj(p.x, p.y, z);
        const a = 1 - p.age / p.life;
        if (p.px !== null && !hidden(x, y, z)) { stroke(a, p.s * 0.8); ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(x, y); ctx.stroke(); }
        p.px = x; p.py = y;
      }
      // Fireball and flash: drawn over the ridge, since light spills above it.
      sprite(GLOW, cx, cy, Math.min(W, H) * 0.5, 0.5 * Math.exp(-age * 2.6));
      for (const f of this.frags) if (f.hit) {
        const P = this.impactPoint(f.o), z = this.cz(P[2]);
        const [x, y] = V.proj(P[0], P[1], z);
        sprite(GLOW, x, y - ps * 0.2, ps * (0.5 + (t - f.t) * 1.2), 0.7 * Math.exp(-(t - f.t) * 2));
      }
    });
    if (DARK && age < 0.5) { ctx.fillStyle = `rgba(${INK},${0.22 * (1 - age / 0.5) ** 2})`; ctx.fillRect(-50, -50, W + 100, H + 100); }
  },
};

/* =============================================================================
   Director and the hooks `ParticleTerrain` calls while it draws a frame.
   ========================================================================== */
const EVENTS: DuneEvent[] = [blackHole, ship, meteor];
export const DUNE_EVENT_IDS: readonly string[] = EVENTS.map((e) => e.id);

const FIRST_AT = 0.5; // seconds after the hero shows up, so a visitor catches one
const GAP: Vec = [7, 15]; // quiet seconds between two events

const D = {
  current: null as DuneEvent | null,
  start: 0,
  nextAt: FIRST_AT,
  bag: [] as number[],
  last: -1,
  /** Index of the event `?evento=` pins (it then loops), or -1. */
  pinned: -1,
  clock: 0,
  lastTime: -1,
  t: 0,
  dt: 0,
};

function startEvent(i: number) {
  for (const e of EVENTS) e.live = false;
  const ev = EVENTS[i];
  ev.live = true;
  D.current = ev;
  D.start = D.clock;
  D.last = i;
  ev.start();
}
function nextRandom() {
  if (!D.bag.length) {
    D.bag = EVENTS.map((_, i) => i).sort(() => Math.random() - 0.5);
    if (D.bag[D.bag.length - 1] === D.last) D.bag.unshift(D.bag.pop()!);
  }
  return D.bag.pop()!;
}

/** Pins one event by id (it then repeats), or goes back to random with null. */
export function pinDuneEvent(id: string | null) {
  D.pinned = id ? EVENTS.findIndex((e) => e.id === id) : -1;
}

export type DuneFrame = {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  isSmall: boolean;
  /** The loop's clock, in seconds (frozen with reduced motion). */
  time: number;
  cx: number;
  horizon: number;
  focal: number;
  camY: number;
  sway: number;
  travel: number;
  /** Particle colour and the background it sits on, as "r, g, b". */
  ink: string;
  paper: string;
  terrain: (x: number, z: number, travel: number) => number;
};

/**
 * Advances the director and the live event. Call once per frame, before the
 * sky. Returns whether an event is on screen (the other hooks are no-ops when
 * it isn't, so the caller can skip them).
 */
export function beginDuneEvents(f: DuneFrame): boolean {
  ctx = f.ctx;
  if (f.width !== W || f.height !== H || f.isSmall !== isSmall) {
    W = f.width;
    H = f.height;
    isSmall = f.isSmall;
    occCols = 0;
    if (D.current?.resize) D.current.resize();
  }
  if (f.ink !== INK || f.paper !== PAPER || !GLOW) {
    INK = f.ink;
    PAPER = f.paper;
    const [r, g, b] = INK.split(",").map(Number);
    DARK = 0.2126 * r + 0.7152 * g + 0.0722 * b > 128;
  }
  if (spriteInk !== INK) {
    spriteInk = INK;
    GLOW = makeSprite(GLOW_STOPS);
    SOFT = makeSprite(SOFT_STOPS);
  }
  terrain = f.terrain;

  const dt = D.lastTime < 0 ? 0 : Math.max(0, Math.min(0.05, f.time - D.lastTime));
  D.lastTime = f.time;
  D.clock += dt;

  V.time = D.clock;
  V.cx = f.cx;
  V.horizon = f.horizon;
  V.focal = f.focal;
  V.camY = f.camY;
  V.sway = f.sway;
  V.travel = f.travel;
  V.lights.length = 0;
  V.flash = 0;

  if (!D.current && D.clock >= D.nextAt) startEvent(D.pinned >= 0 ? D.pinned : nextRandom());
  let ev = D.current;
  let t = ev ? (D.clock - D.start) * (ev.speed || 1) : 0;
  if (ev && t > ev.duration) {
    ev.live = false;
    D.current = ev = null;
    D.nextAt = D.clock + (D.pinned >= 0 ? 1.6 : rnd(GAP[0], GAP[1]));
    t = 0;
  }
  D.t = t;
  D.dt = ev ? dt * (ev.speed || 1) : dt; // event time can run faster than the clock
  if (ev) ev.update(t, D.dt);
  return !!ev;
}

/** How far to shake the view this frame, in pixels. */
export function duneShake() {
  const ev = D.current;
  return ev && ev.shake ? ev.shake(D.t) : 0;
}

/** Where the live event moves a star, and how much brighter it makes it. */
export const starShift = { ox: 0, oy: 0, a: 1 };
const starIn = { x: 0, y: 0, r: 1, alpha: 1 };
export function shiftStar(x: number, y: number, r: number, alpha: number) {
  starShift.ox = 0;
  starShift.oy = 0;
  starShift.a = 1;
  const ev = D.current;
  if (!ev || !ev.star) return starShift;
  starIn.x = x;
  starIn.y = y;
  starIn.r = r;
  starIn.alpha = alpha;
  ev.star(starIn, starShift, D.t);
  return starShift;
}

/** Draws the event's sky layer (after the stars, before the dunes). */
export function drawDuneSky() {
  const ev = D.current;
  flush(false); // extra star images the star hook queued
  if (ev && ev.sky) {
    ev.sky(D.t, D.dt);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  occReset();
}

/** A dune grain as the event leaves it: moved, lifted, lit, faded or grown. */
export const duneOut = { sx: 0, sy: 0, h: 0, dx: 0, dy: 0, dh: 0, glow: 0, alpha: 1, size: 1 };
/**
 * Applies the live event to one dune grain at world (x, p.z) with sand height
 * h, seen at (sx, sy); `scale` is the projection factor at its depth. Also
 * records it in the occlusion skyline.
 */
export function shadeDune(p: { z: number; seed: number }, x: number, h: number, sx: number, sy: number, scale: number) {
  const out = duneOut;
  out.sx = sx;
  out.sy = sy;
  out.dx = 0;
  out.dy = 0;
  out.dh = 0;
  out.glow = 0;
  out.alpha = 1;
  out.size = 1;
  const ev = D.current;
  if (ev && ev.dune) ev.dune(p, x, h, out, D.t);
  const hh = h + out.dh;
  out.h = hh;
  out.sx = sx + out.dx;
  out.sy = V.horizon + (V.camY - hh) * scale + out.dy;
  let glow = out.glow;
  for (const L of V.lights) {
    const dx = x - L.x;
    const dz = p.z - L.z;
    const dy = hh - L.y;
    if (L.exp) {
      const r3 = L.r * 3;
      if (dx > r3 || dx < -r3 || dz > r3 || dz < -r3) continue;
      glow += L.i * Math.exp(-(dx * dx + dz * dz + dy * dy * 0.5) / (L.r * L.r));
    } else {
      glow += (L.i * L.r * L.r) / (L.r * L.r + dx * dx + dz * dz + dy * dy);
    }
  }
  glow += V.flash * (0.35 + 0.65 * (p.z / Z_FAR));
  out.glow = glow;
  occAdd(out.sx, out.sy, p.z);
  return out;
}

/** Draws what stands in front of the dunes. */
export function drawDuneFront() {
  const ev = D.current;
  if (!ev || !ev.front) return;
  ctx.save();
  ev.front(D.t, D.dt);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}
