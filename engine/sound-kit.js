// Workshop for sound: noise, filters, struck metal, rooms, a loudness meter and a limiter.
// Voices are short mono strips; a Reel is a stereo loop that strips are laid on.
import { clamp, dice, smooth } from './math.js';

export const RATE = 44100;
export const TAU = Math.PI * 2;
export const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
export const db = (x) => Math.pow(10, x / 20);
export const strip = (seconds) => new Float32Array(Math.max(1, Math.round(seconds * RATE)));

/** A stereo loop. What is written past its end comes round to its beginning. */
export class Reel {
  constructor(n) { this.n = n; this.l = new Float32Array(n); this.r = new Float32Array(n); }
  /** Lay a strip at a time. `pan` is -1..1, or a function of 0..1 for things that travel. */
  lay(buf, at, gain = 1, pan = 0) {
    const { l, r, n } = this, m = buf.length, moving = typeof pan === 'function';
    let k = Math.round(at * RATE) % n, gl = 0, gr = 0;
    if (k < 0) k += n;
    const aim = (p) => { const a = ((clamp(p, -1, 1) + 1) * Math.PI) / 4; gl = gain * Math.cos(a) * 1.414; gr = gain * Math.sin(a) * 1.414; };
    aim(moving ? pan(0) : pan);
    for (let i = 0; i < m; i++) {
      if (moving && (i & 63) === 0) aim(pan(i / m));
      l[k] += buf[i] * gl; r[k] += buf[i] * gr;
      if (++k === n) k = 0;
    }
  }
  /** Two strips at once, already left and right. */
  lay2(a, b, at, gain = 1) { this.lay(a, at, gain * 0.7071, -1); this.lay(b, at, gain * 0.7071, 1); }
}

/** Add one strip into another, for building a sound out of layers. */
export function blend(into, buf, at = 0, gain = 1) {
  const o = Math.round(at * RATE), m = Math.min(buf.length, into.length - o);
  for (let i = Math.max(0, -o); i < m; i++) into[o + i] += buf[i] * gain;
  return into;
}
export function level(buf, peak = 1) {
  let p = 1e-9;
  for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > p) p = a; }
  const k = peak / p;
  for (let i = 0; i < buf.length; i++) buf[i] *= k;
  return buf;
}
/** Shape a strip in place: f(seconds, 0..1) is its loudness. */
export function shape(buf, f) { const n = buf.length; for (let i = 0; i < n; i++) buf[i] *= f(i / RATE, i / n); return buf; }
/** Short fades so that no strip starts or stops on a step. */
export function ends(buf, a = 0.001, b = 0.01) {
  const n = buf.length, p = Math.min(n, a * RATE), q = Math.min(n, b * RATE);
  for (let i = 0; i < p; i++) buf[i] *= i / p;
  for (let i = 0; i < q; i++) buf[n - 1 - i] *= i / q;
  return buf;
}
export const fall = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

// ---- Filters: each call makes a fresh one with its own memory -------------

export const low = (f) => { const a = 1 - Math.exp((-TAU * f) / RATE); let y = 0; return (x) => (y += (x - y) * a); };
export const high = (f) => { const p = low(f); return (x) => x - p(x); };
/** Two-pole filter whose pitch may move on every sample. run(x) returns the band; .low and .high hold the rest. */
export class Swing {
  constructor(f, q = 0.707) { this.a = 0; this.b = 0; this.k = 1 / q; this.low = 0; this.high = 0; this.tune(f); }
  tune(f) { this.g = Math.tan((Math.PI * Math.min(f, RATE * 0.45)) / RATE); this.d = 1 / (1 + this.g * (this.g + this.k)); }
  run(x) {
    const h = x - this.b, v = (this.a + this.g * h) * this.d, w = this.b + this.g * v;
    this.a = 2 * v - this.a; this.b = 2 * w - this.b;
    this.low = w; this.high = x - this.k * v - w;
    return v * this.k;
  }
}

// ---- Noise and struck things ----------------------------------------------

export const hush = (rnd) => () => rnd() * 2 - 1;
export function noise(seconds, rnd) { const b = strip(seconds); for (let i = 0; i < b.length; i++) b[i] = rnd() * 2 - 1; return b; }
/** Noise in a band; f and loud are functions of (seconds, 0..1). */
export function wind(seconds, rnd, f, q, loud) {
  const b = strip(seconds), s = new Swing(f(0, 0), q), n = b.length;
  for (let i = 0; i < n; i++) { const t = i / RATE, u = i / n; if ((i & 15) === 0) s.tune(f(t, u)); b[i] = s.run(rnd() * 2 - 1) * loud(t, u); }
  return b;
}
/** The same, twice filtered: moving air without the hiss around it. */
export function draught(seconds, rnd, f, q, loud) {
  const b = strip(seconds), s = new Swing(f(0, 0), q), r = new Swing(f(0, 0), q), n = b.length;
  for (let i = 0; i < n; i++) { const t = i / RATE, u = i / n; if ((i & 15) === 0) { const c = f(t, u); s.tune(c); r.tune(c * 1.15); } b[i] = r.run(s.run(rnd() * 2 - 1)) * loud(t, u); }
  return b;
}
/** One touch of two surfaces: a short push, harder when shorter, with some grit, then rebounds. */
export function touch(ms, rnd, grit = 0.3, bounces = []) {
  const n = Math.max(2, Math.round((ms / 1000) * RATE)), last = bounces.length ? bounces[bounces.length - 1][0] : 0, b = new Float32Array(Math.round(last * RATE) + n + 1);
  for (const [at, g] of [[0, 1], ...bounces]) { const o = Math.round(at * RATE); for (let i = 0; i < n; i++) { const w = Math.sin((Math.PI * (i + 0.5)) / n); b[o + i] += ((w * w * 2) / n) * g * (1 + grit * 3 * (rnd() * 2 - 1)); } }
  return b;
}
/** Ring a set of modes [hertz, loudness, seconds to fall by 1/e] with a push. */
export function ring(push, seconds, modes) {
  const out = strip(seconds), n = out.length, m = Math.min(n, push.length);
  for (const [f, amp, d] of modes) {
    if (f > 15500 || f < 15) continue;
    const w = (TAU * f) / RATE, r = Math.exp(-1 / (d * RATE)), a = 2 * r * Math.cos(w), b = r * r, g = amp * Math.sin(w), stop = Math.min(n, m + Math.round(d * 8 * RATE));
    let y1 = 0, y2 = 0;
    for (let i = 0; i < stop; i++) { const y = a * y1 - b * y2 + (i < m ? push[i] * g : 0); y2 = y1; y1 = y; out[i] += y; }
  }
  return out;
}
/** Partials of a thin plate of given proportions: the crowded, slightly sour ring of sheet metal. */
export function plate(f0, aspect, seconds, rnd, count = 14, dull = 1) {
  const list = [], a = aspect * aspect, base = 1 + a;
  for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) list.push((i * i + j * j * a) / base);
  return list.sort((x, y) => x - y).slice(0, count).map((k) => { const f = f0 * k * (1 + (rnd() - 0.5) * 0.05); return [f, (0.55 + 0.45 * rnd()) / Math.pow(k, 0.18 * dull), seconds / (1 + (f / 2600) * 0.8 * dull)]; });
}
const BAR = [1, 2.756, 5.404, 8.933, 13.345], TUBE = [1, 1.99, 2.71, 4.21, 5.15, 6.83, 8.43, 11.2];
export const bar = (f0, seconds, rnd, bright = 1) => BAR.map((k, i) => [f0 * k * (1 + (rnd() - 0.5) * 0.02), Math.pow(bright * 0.6, i), seconds / (1 + i * 0.8)]);
export const tube = (f0, seconds, rnd, bright = 1) => TUBE.map((k, i) => [f0 * k * (1 + (rnd() - 0.5) * 0.03), Math.pow(bright * 0.74, i) * (0.7 + rnd() * 0.3), seconds / (1 + i * 0.45)]);
/** A falling low tone: the weight under a blow. */
export function drop(from, to, slide, seconds, attack = 0.002) {
  const b = strip(seconds * 6);
  let p = 0;
  for (let i = 0; i < b.length; i++) { const t = i / RATE; p += (to + (from - to) * Math.exp(-t / slide)) / RATE; b[i] = Math.sin(TAU * p) * Math.min(1, t / attack) * Math.exp(-t / seconds); }
  return ends(b, 0, 0.02);
}

// ---- Rooms ----------------------------------------------------------------

/** Walls first, then a soft diffuse tail. Runs a lead-in lap so that the loop has no seam. */
export function court(n, feeds, { taps, lines, seconds, damp, floor = 160, spread = 1 }) {
  const out = new Reel(n), warm = Math.round(RATE * Math.min(3, seconds * 1.6 + 0.3)), size = 8192, il = new Float32Array(size), ir = new Float32Array(size), mask = size - 1;
  const L = lines.map((s) => Math.round(s * RATE)), bufs = L.map((d) => new Float32Array(d)), at = L.map(() => 0), lp = L.map(() => 0), loss = lines.map((s) => Math.pow(10, (-3 * s) / seconds)), k = 1 - Math.exp((-TAU * damp) / RATE);
  const hl = high(floor), hr = high(floor), T = taps.map(([ms, g, p]) => [Math.round((ms / 1000) * RATE), g * Math.cos(((p + 1) * Math.PI) / 4), g * Math.sin(((p + 1) * Math.PI) / 4)]), pre = Math.round(0.011 * RATE), y = new Float64Array(L.length);
  const wl = low(damp * 1.6), wr = low(damp * 1.6);
  for (let i = -warm; i < n; i++) {
    const j = i < 0 ? ((i % n) + n) % n : i;
    let a = 0, b = 0;
    for (const [reel, g] of feeds) { a += reel.l[j] * g; b += reel.r[j] * g; }
    const w = (i + warm) & mask;
    il[w] = hl(a); ir[w] = hr(b);
    let el = 0, er = 0, sum = 0;
    for (const [d, gl, gr] of T) { const q = (w - d) & mask; el += il[q] * gl + ir[q] * gl * 0.4; er += ir[q] * gr + il[q] * gr * 0.4; }
    el = wl(el); er = wr(er);
    const q = (w - pre) & mask, xl = il[q] * 0.5 + el * 0.5, xr = ir[q] * 0.5 + er * 0.5;
    for (let c = 0; c < L.length; c++) { const v = bufs[c][at[c]]; lp[c] += (v - lp[c]) * k; y[c] = lp[c] * loss[c]; sum += y[c]; }
    sum *= 2 / L.length;
    let tl = 0, tr = 0;
    for (let c = 0; c < L.length; c++) {
      bufs[c][at[c]] = y[c] - sum + (c & 1 ? xr : xl);
      if (++at[c] === L[c]) at[c] = 0;
      const s = c & 2 ? -1 : 1;
      if (c & 1) { tr += y[c] * s; tl += y[c] * s * 0.25 * (1 - spread); } else { tl += y[c] * s; tr += y[c] * s * 0.25 * (1 - spread); }
    }
    if (i >= 0) { out.l[i] = el + tl * 0.6; out.r[i] = er + tr * 0.6; }
  }
  return out;
}
/** The machine hears itself: a few very short, slightly tuned reflections inside its own shell. */
export function shell(n, feeds) {
  const out = new Reel(n), D = [101, 137, 191, 263], bufs = D.map((d) => new Float32Array(d)), at = D.map(() => 0), lp = D.map(() => 0), f = [new Swing(1100, 0.5), new Swing(1100, 0.5)];
  for (let i = -RATE >> 2; i < n; i++) {
    const j = i < 0 ? i + n : i;
    let a = 0, b = 0;
    for (const [reel, g] of feeds) { a += reel.l[j] * g; b += reel.r[j] * g; }
    a = f[0].run(a); b = f[1].run(b);
    let l = 0, r = 0;
    for (let c = 0; c < 4; c++) { const y = bufs[c][at[c]]; lp[c] += (y - lp[c]) * 0.55; bufs[c][at[c]] = (c & 1 ? b : a) - lp[c] * 0.58; if (++at[c] === D[c]) at[c] = 0; if (c & 1) r += y; else l += y; }
    if (i >= 0) { out.l[i] = l; out.r[i] = r; }
  }
  return out;
}

// ---- Curves over the whole film -------------------------------------------

/** A gain curve that dips for each { at, depth, before, hold, back }: a held breath, then a slow return. */
export function dips(n, list) {
  const g = new Float32Array(n).fill(1);
  for (const { at, depth, before = 0.008, hold = 0.05, back = 0.25 } of list) {
    const a = Math.round((at - before) * RATE), b = Math.round((at + hold) * RATE), c = Math.round((at + hold + back) * RATE), edge = Math.max(1, Math.min(b - a, Math.max(0.006, before * 0.35) * RATE));
    for (let i = a; i < c; i++) { const w = i < a + edge ? smooth((i - a) / edge) : i < b ? 1 : 1 - smooth((i - b) / (c - b)), k = ((i % n) + n) % n; g[k] *= 1 - depth * w; }
  }
  return g;
}
/** Straight lines between [second, value] points. */
export function lineup(n, points) {
  const g = new Float32Array(n);
  let k = 0;
  for (let i = 0; i < n; i++) { const t = i / RATE; while (k < points.length - 2 && t > points[k + 1][0]) k++; const [a, x] = points[k], [b, y] = points[k + 1]; g[i] = x + (y - x) * smooth(clamp((t - a) / (b - a))); }
  return g;
}

// ---- Last steps -----------------------------------------------------------

const biquad = (b0, b1, b2, a1, a2) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
function ear() {
  const K = Math.tan((Math.PI * 1681.974) / RATE), V = 1.58486, q = 0.70718, B = Math.pow(V, 0.49967), d = 1 + K / q + K * K;
  const s = biquad((V + (B * K) / q + K * K) / d, (2 * (K * K - V)) / d, (V - (B * K) / q + K * K) / d, (2 * (K * K - 1)) / d, (1 - K / q + K * K) / d);
  const H = Math.tan((Math.PI * 38.1355) / RATE), p = 0.50033, e = 1 + H / p + H * H, h = biquad(1, -2, 1, (2 * (H * H - 1)) / e, (1 - H / p + H * H) / e);
  return (x) => h(s(x));
}
/** Integrated loudness in LUFS, with the usual two gates. */
export function loudness({ l, r }) {
  const hop = RATE / 10, m = Math.floor(l.length / hop), p = new Float64Array(m), a = ear(), b = ear();
  for (let i = 0; i < m * hop; i++) { const x = a(l[i]), y = b(r[i]); p[(i / hop) | 0] += (x * x + y * y) / hop; }
  const z = [];
  for (let i = 0; i + 4 <= m; i++) z.push((p[i] + p[i + 1] + p[i + 2] + p[i + 3]) / 4);
  const lk = (v) => -0.691 + 10 * Math.log10(v + 1e-20), mean = (v) => v.reduce((s, x) => s + x, 0) / Math.max(1, v.length), one = z.filter((v) => lk(v) > -70), gate = lk(mean(one)) - 10;
  return lk(mean(one.filter((v) => lk(v) > gate)));
}
/** Peak between samples as well as on them. */
const MID = [0.25, 0.5, 0.75].map((f) => Array.from({ length: 12 }, (_, i) => { const x = i - 5 - f; return (Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / 6.5)); }));
function peaks(x, gain, floor) {
  const n = x.length, p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let a = Math.abs(x[i]) * gain;
    if (a > floor) for (const h of MID) { let s = 0; for (let k = 0; k < 12; k++) s += x[(i + k - 5 + n) % n] * h[k]; a = Math.max(a, Math.abs(s) * gain); }
    p[i] = a;
  }
  return p;
}
/** Hold the loudest moments under a ceiling, looking a little ahead. Works round the loop. */
export function limit({ l, r }, gain, ceiling, back = 0.09) {
  const n = l.length, look = 132, a = peaks(l, gain, ceiling * 0.6), b = peaks(r, gain, ceiling * 0.6), need = new Float32Array(n), g = new Float32Array(n), rel = 1 - Math.exp(-1 / (back * RATE));
  for (let i = 0; i < n; i++) need[i] = Math.min(1, ceiling / Math.max(a[i], b[i], 1e-9));
  const q = new Int32Array(n * 2 + look + 8);
  let h = 0, t = 0, cur = 1;
  const seen = new Float32Array(n);
  for (let i = 0; i < n + n; i++) { // sliding minimum over the next few samples, then a slow way back up
    const v = need[i % n];
    while (t > h && need[q[t - 1] % n] >= v) t--;
    q[t++] = i;
    while (q[h] < i - look) h++;
    const m = need[q[h] % n], at = (i - look + n) % n;
    cur = Math.min(m, cur + (1 - cur) * rel);
    seen[at] = cur;
  }
  let sum = 0;
  for (let i = 0; i < look; i++) sum += seen[(n - look + i) % n];
  for (let i = 0; i < n; i++) { sum += seen[i] - seen[(i - look + n) % n]; g[i] = sum / look; }
  const out = { l: new Float32Array(n), r: new Float32Array(n), most: 1 };
  for (let i = 0; i < n; i++) { out.l[i] = l[i] * gain * g[i]; out.r[i] = r[i] * gain * g[i]; if (g[i] < out.most) out.most = g[i]; }
  return out;
}
/** A family of repeatable random streams, one for each voice. */
export const streams = (seed) => { let k = seed * 7919; return () => dice((k += 104729)); };
