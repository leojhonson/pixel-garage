// The players. Strings are strings (a delay line with a finger on it), bars are bars, bows and brass
// are several slightly disagreeing voices behind a filter that opens with effort.
import { clamp, mix, smooth } from './math.js';
import { RATE, Swing, TAU, blend, drop, ends, high, hz, level, low, noise, ring, shape, strip, touch, wind } from './sound-kit.js';

const off = (t, dur, rel) => (t < dur ? 1 : Math.max(0, 1 - (t - dur) / rel));
/** Smooth-edged saw, so that high notes stay clean. */
const saw = (p, d) => { let y = 2 * p - 1; if (p < d) { const t = p / d; y -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; y -= t * t + t + t + 1; } return y; };

// ---- Plucked and struck ---------------------------------------------------

/** A plucked string. soft: flesh or nail; last: seconds to die by 60 dB; at: where it is plucked. */
export function pluck(rnd, note, dur, { soft = 0.5, last = 2.4, at = 0.18, dull = 0.3, wood = 0.3, rel = 0.07 } = {}) {
  const f = hz(note), b = strip(Math.min(dur + rel, last * 1.2)), period = RATE / f, s = dull * 0.5, whole = Math.floor(period - s - 0.1), fr = period - s - whole, c = (1 - fr) / (1 + fr), line = new Float32Array(whole), keep = Math.pow(10, -3 / (f * last)), tone = low(1100 + 8000 * (1 - soft) + f * 2), tone2 = low(1800 + 11000 * (1 - soft) + f * 3);
  let m = 0;
  for (let i = 0; i < whole; i++) { const u = i / whole; line[i] = tone2(tone((rnd() * 2 - 1) * 0.55 + (u < at ? u / at : (1 - u) / (1 - at)) * 0.9 - 0.45)); m += line[i] / whole; }
  const gap = Math.round(whole * at), first = line.slice();
  for (let i = 0; i < whole; i++) line[i] = first[i] - m - 0.8 * (first[(i - gap + whole) % whole] - m);
  let k = 0, x1 = 0, a1 = 0, y1 = 0;
  const g1 = new Swing(104, 3), g2 = new Swing(212, 4), g3 = new Swing(410, 2.5);
  for (let i = 0; i < b.length; i++) {
    const x = line[k], y = (1 - s) * x + s * x1; x1 = x;
    const a = c * y + y1 - c * a1; y1 = y; a1 = a;
    line[k] = a * keep; if (++k === whole) k = 0;
    b[i] = (x + wood * (g1.run(x) + g2.run(x) * 0.8 + g3.run(x) * 0.6)) * off(i / RATE, dur, rel);
  }
  return ends(level(b), 0.0006, 0.01);
}
/** Piano with felt between hammer and string: few overtones, two strings that drift apart, a soft knock. */
export function felt(rnd, note, dur, vel = 0.6) {
  const f = hz(note), life = 5.5 * Math.pow(2, (52 - note) / 20), b = strip(dur + 0.35), n = b.length, B = 0.00022 * Math.pow(2, (note - 60) / 14), darker = 0.42 - 0.2 * vel;
  for (let k = 1; k < 14; k++) {
    const fk = f * k * Math.sqrt(1 + B * k * k);
    if (fk > 9000) break;
    const amp = Math.abs(Math.sin(Math.PI * k * 0.121)) * Math.exp(-(k - 1) * darker) * (1 / Math.sqrt(k)), d = life / (1 + 0.32 * (k - 1));
    for (const [cent, g] of [[-0.35, 0.5], [0.45, 0.5]]) {
      const w = (TAU * fk * Math.pow(2, cent / 1200)) / RATE, cs = Math.cos(w), sn = Math.sin(w), r1 = Math.exp(-1 / (d * 0.16 * RATE)), r2 = Math.exp(-1 / (d * RATE));
      let x = Math.sin(k), y = Math.cos(k), e1 = 0.62 * amp * g, e2 = 0.38 * amp * g;
      for (let i = 0; i < n; i++) { const z = x * cs - y * sn; y = x * sn + y * cs; x = z; e1 *= r1; e2 *= r2; b[i] += y * (e1 + e2); }
    }
  }
  const rise = 0.0045 + 0.004 * (1 - vel);
  shape(b, (t) => smooth(clamp(t / rise)) * off(t, dur, 0.35));
  level(b);
  const lp = low(420);
  blend(b, shape(noise(0.08, rnd), (t) => Math.min(1, t * 700) * Math.exp(-t / 0.014)).map((x) => lp(x)), 0, 0.22);
  return ends(b, 0.0005, 0.02);
}
/** Small tuned bars: 1 is a glockenspiel, 0 a celesta under a blanket. */
export function chime(rnd, note, bright = 0.5, last = 0.9) {
  const f = hz(note), k = Math.pow(2, (76 - note) / 24);
  return ends(level(ring(touch(1.3 - 0.9 * bright, rnd, 0.05), last * 4 * k, [[f, 1, last * k], [f * 1.0012, 0.35, last * 0.8 * k], [f * 2.0, 0.16 * (1 - bright), last * 0.5 * k], [f * 2.756, 0.42 * bright, last * 0.35 * k], [f * 5.404, 0.24 * bright, last * 0.12 * k]])), 0, 0.05);
}

// ---- Bowed, blown ---------------------------------------------------------

/** A section of strings on one note. push(t) is bow pressure 0..1 and opens the sound. Returns left and right. */
export function bow(rnd, note, dur, { attack = 0.3, rel = 0.5, players = 6, bright = 0.5, push = null, shake = 0 } = {}) {
  const f = hz(note), n = Math.round((dur + rel) * RATE), L = new Float32Array(n), R = new Float32Array(n);
  const who = Array.from({ length: players }, (_, i) => ({ p: rnd(), c: (i - (players - 1) / 2) * 3.4 + (rnd() - 0.5) * 3, v: 4.9 + rnd() * 1.1, o: rnd() * 6, k: players > 1 ? i / (players - 1) : 0.5, d: 0 }));
  const fl = new Swing(1200, 0.7), fr = new Swing(1200, 0.7), hl = high(f * 0.7), hr = high(f * 0.7), b1 = [new Swing(290, 1.6), new Swing(290, 1.6)], b2 = [new Swing(1150, 1.2), new Swing(1150, 1.2)], hair = new Swing(2600, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / RATE, a = push ? push(t) : 1, e = smooth(clamp(t / attack)) * (t < dur ? 1 : smooth(clamp(1 - (t - dur) / rel))) * a;
    if ((i & 31) === 0) { const c = Math.min(9000, 380 + f * 1.4 + 3600 * bright * a * smooth(clamp(t / attack))); fl.tune(c); fr.tune(c); for (const w of who) w.d = (f * Math.pow(2, (w.c + 7 * Math.min(1, t / 0.5) * Math.sin(TAU * w.v * t + w.o)) / 1200)) / RATE; }
    let l = 0, r = 0;
    for (const w of who) { w.p += w.d; if (w.p >= 1) w.p -= 1; const s = saw(w.p, w.d); l += s * (1 - w.k); r += s * w.k; }
    if (shake) { const q = 0.62 + 0.38 * Math.sin(TAU * shake * t + 1.3 * Math.sin(t * 5)); l *= q; r *= 0.62 + 0.38 * Math.sin(TAU * shake * 1.03 * t + 2); }
    const z = hair.run(rnd() * 2 - 1) * 0.1 * bright;
    fl.run(l + z); fr.run(r - z);
    l = hl(fl.low); r = hr(fr.low);
    L[i] = (l + b1[0].run(l) * 0.6 + b2[0].run(l) * 0.35) * e; R[i] = (r + b1[1].run(r) * 0.6 + b2[1].run(r) * 0.35) * e;
  }
  const k = 0.42 / Math.sqrt(players);
  for (let i = 0; i < n; i++) { L[i] *= k; R[i] *= k; }
  return [ends(L, 0.002, 0.02), ends(R, 0.002, 0.02)];
}
/** Brass: the lip scoops into the note and the bell brightens as the air arrives. */
export function horn(rnd, note, dur, { open = 0.6, attack = 0.045, rel = 0.14, swell = 0, vib = 0.4, tongue = 1 } = {}) {
  const f = hz(note), b = strip(dur + rel), n = b.length, F = new Swing(800, 0.8), bell = new Swing(1500, 0.9), chest = new Swing(480, 1), breath = new Swing(1800, 0.8), ph = [rnd(), rnd(), rnd()], ct = [-4, 0.5, 4.5];
  let d = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, e = smooth(clamp(t / attack)) * off(t, dur, rel), hold = swell ? mix(0.35, 1, Math.pow(clamp(t / dur), 1.4)) : 0.72 + 0.28 * Math.exp(-t / 0.13), g = e * hold;
    if ((i & 15) === 0) { F.tune(f * 1.1 + 220 + 7600 * open * g * g); d = (f * Math.pow(2, (-38 * Math.exp(-t / 0.022) * tongue + vib * 9 * Math.sin(TAU * 5.3 * t) * smooth(clamp((t - 0.25) / 0.3))) / 1200)) / RATE; }
    let x = 0;
    for (let k = 0; k < 3; k++) { const q = d * Math.pow(2, ct[k] / 1200); ph[k] += q; if (ph[k] >= 1) ph[k] -= 1; x += saw(ph[k], q); }
    F.run(x * 0.36 + breath.run(rnd() * 2 - 1) * 0.05 * Math.exp(-t / 0.03));
    const y = F.low;
    b[i] = Math.tanh((y * 0.8 + bell.run(y) * 0.65 + chest.run(y) * 0.35) * 1.3) * g;
  }
  return ends(b, 0.002, 0.012);
}
/** A whistler: one breath, notes joined by quick slides. line: [seconds, note, length, loudness]. */
export function whistle(rnd, line) {
  const last = line[line.length - 1], b = strip(last[0] - line[0][0] + last[2] + 0.12), t0 = line[0][0], air = new Swing(1500, 7), rush = new Swing(3200, 0.8);
  let k = -1, p = 0, lf = 0, e = 0, from = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE + t0;
    if (k < line.length - 1 && t >= line[k + 1][0]) { k++; from = t; if (!lf) lf = Math.log2(hz(line[0][1])) - 0.09; }
    const [s, note, len, g] = line[k], u = t - s, gate = u < len ? g : 0;
    lf += (Math.log2(hz(note)) - lf) * (1 - Math.exp(-1 / (0.012 * RATE)));
    e += (gate * (1 - 0.25 * Math.exp(-(t - from) / 0.05)) - e) * (1 - Math.exp(-1 / ((gate > e ? 0.014 : 0.035) * RATE)));
    const f = Math.pow(2, lf + (0.011 * Math.sin(TAU * 5.6 * t)) * smooth(clamp((u - 0.14) / 0.2)));
    p += f / RATE; if (p >= 1) p -= 1;
    if ((i & 15) === 0) air.tune(f);
    const z = rnd() * 2 - 1;
    b[i] = (Math.sin(TAU * p) + 0.05 * Math.sin(TAU * p * 2 + 1) + 0.015 * Math.sin(TAU * p * 3) + air.run(z) * 0.32 + rush.run(z) * 0.03) * e;
  }
  return ends(b, 0.002, 0.03);
}

// ---- Low end and groove ---------------------------------------------------

/** Upright bass: a long gut string and a big box. */
export const upright = (rnd, note, dur) => { const b = pluck(rnd, note, dur, { soft: 0.93, last: 1.7, at: 0.28, dull: 0.7, wood: 0.5, rel: 0.09 }); blend(b, drop(hz(note) * 1.04, hz(note), 0.02, 0.22, 0.006), 0, 0.5); return level(b); };
/** Electric bass through a filter that bites and lets go. slap adds thumb. */
export function bass(rnd, note, dur, { slap = 0, bite = 0.6, from = 0 } = {}) {
  const f0 = hz(note), b = strip(dur + 0.03), F = new Swing(300, 1.7), sm = low(2600);
  let p = rnd() * 0.1, q = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE, f = f0 * (from ? Math.pow(2, (from * Math.max(0, 1 - t / 0.09)) / 12) : 1), d = f / RATE;
    p += d; if (p >= 1) p -= 1; q += d;
    if ((i & 7) === 0) F.tune(170 + f * 1.5 + 2100 * bite * Math.exp(-t / 0.075));
    F.run(saw(p, d) * 0.55 + saw((p + 0.31) % 1, d) * -0.35);
    b[i] = (Math.tanh(sm(F.low) * 1.7) * 0.6 + Math.sin(TAU * q) * 0.55) * Math.min(1, t / 0.0025) * Math.exp(-t * 1.1) * off(t, dur, 0.03);
  }
  if (slap) blend(b, level(ring(touch(0.35, rnd, 0.5), 0.06, [[1150, 1, 0.008], [2300, 0.7, 0.006], [3700, 0.4, 0.004]])), 0, 0.28 * slap);
  return ends(b, 0.001, 0.01);
}
/** Damped steel strings behind a rocking foot pedal: `wah` runs 0 closed to 1 open. */
export function chank(rnd, notes, dur, wah0, wah1, dead = false) {
  const b = strip(dur + 0.05), F = new Swing(700, 3.2);
  notes.forEach((n, i) => blend(b, pluck(rnd, n, dur, { soft: 0.1, last: dead ? 0.07 : 0.5, at: 0.09, dull: 0.25, wood: 0, rel: 0.03 }), i * 0.004, 0.5));
  for (let i = 0; i < b.length; i++) { if ((i & 15) === 0) F.tune(420 + 1750 * mix(wah0, wah1, smooth(i / b.length))); const x = b[i]; b[i] = F.run(x) * 1.3 + x * 0.12; }
  return ends(level(b), 0.001, 0.01);
}
export function kick(rnd, deep = 0.5) { const b = strip(0.42); blend(b, drop(168, 47, 0.021, 0.075 + 0.05 * deep, 0.001), 0, 1); blend(b, level(ring(touch(0.8, rnd, 0.6), 0.05, [[1900, 0.6, 0.004], [3300, 0.4, 0.003], [410, 0.8, 0.008]])), 0, 0.22); return ends(level(b), 0, 0.02); }
export function snare(rnd, { tight = 0.5, wires = 0.6 } = {}) {
  const b = strip(0.34), hp = high(1500), lp = low(7800), d = 0.035 + 0.06 * (1 - tight);
  blend(b, level(ring(touch(0.9, rnd, 0.3), 0.2, [[192, 1, 0.045], [331, 0.7, 0.03], [517, 0.35, 0.02], [742, 0.25, 0.014]])), 0, 0.6);
  blend(b, shape(noise(0.33, rnd), (t) => Math.min(1, t * 1800) * (0.65 * Math.exp(-t / d) + 0.35 * Math.exp(-t / (d * 0.25)))).map((x) => lp(hp(x))), 0, 0.8 * wires);
  return ends(level(b), 0, 0.03);
}
/** Wire brush: a swish into the skin. */
export const brush = (rnd, seconds = 0.2, tap = 0.6) => { const b = strip(seconds + 0.14); blend(b, level(wind(seconds + 0.1, rnd, () => 3900, 0.6, (t, u) => (1 - tap) * Math.sin(Math.PI * u) * 0.8 + tap * Math.min(1, t * 500) * Math.exp(-t / 0.05))), 0, 0.8); if (tap > 0.3) blend(b, drop(240, 185, 0.01, 0.03), 0, 0.3 * tap); return level(b); };
export function hat(rnd, open = 0) { const b = strip(open ? 0.32 : 0.075), hp = high(6800), hq = high(5200), F = [3173, 4127, 5441, 5903, 7307, 8713].map((f) => [f * 1.06, rnd()]), d = open ? 0.085 : 0.016; for (let i = 0; i < b.length; i++) { let x = 0; for (const o of F) { o[1] = (o[1] + o[0] / RATE) % 1; x += o[1] < 0.5 ? 0.17 : -0.17; } b[i] = hq(hp(x * 0.8 + (rnd() * 2 - 1) * 0.7)) * Math.min(1, i / 20) * Math.exp(-i / RATE / d); } return ends(level(b), 0, 0.01); }
export function clap(rnd) { const b = strip(0.28), F = new Swing(1350, 1.1); for (const [t, g] of [[0, 0.7], [0.011, 0.8], [0.021, 1]]) blend(b, shape(noise(0.2, rnd), (s) => Math.exp(-s / (t > 0.02 ? 0.05 : 0.005))), t, g); return ends(level(b.map((x) => F.run(x) + F.high * 0.12)), 0, 0.03); }
export const shaker = (rnd, hard = 0.5) => level(wind(0.09, rnd, () => 6400, 0.9, (t, u) => Math.min(1, t / (0.026 - 0.02 * hard)) * Math.pow(1 - u, 1.7)));
export const tamb = (rnd) => { const push = strip(0.12); for (let i = 0; i < 26; i++) push[(Math.pow(rnd(), 1.6) * 0.1 * RATE) | 0] += rnd() * 2 - 1; push[0] = 1; return ends(level(ring(push, 0.22, [[5200, 0.8, 0.03], [6730, 1, 0.035], [8120, 0.8, 0.03], [9640, 0.6, 0.025]])), 0, 0.03); };
/** Hand on skin. slap 0 is an open tone, 1 a slap. */
export const conga = (rnd, f = 196, slap = 0) => { const b = level(ring(touch(slap ? 0.5 : 2, rnd, 0.3), 0.4, [[f, 1, slap ? 0.05 : 0.13], [f * 1.59, 0.45, 0.06], [f * 2.14, 0.35, 0.05], [f * 2.65, 0.2, 0.035], [f * 5.2, 0.5 * slap, 0.012], [f * 7.7, 0.45 * slap, 0.01]])); return ends(b, 0, 0.03); };
/** Large drum with a soft beater. */
export function taiko(rnd, f = 62) { const b = strip(0.95); blend(b, drop(f * 1.9, f, 0.02, 0.15, 0.002), 0, 1); blend(b, level(ring(touch(3, rnd, 0.35), 0.9, [[f * 1.5, 1, 0.12], [f * 2.3, 0.6, 0.09], [f * 3.4, 0.35, 0.06], [f * 6.1, 0.2, 0.03], [f * 11, 0.12, 0.012]])), 0, 0.5); return ends(level(b), 0, 0.08); }
export const timp = (rnd, note, last = 0.5) => { const f = hz(note); return ends(level(ring(touch(2.6, rnd, 0.2), last * 3.5, [[f, 1, last], [f * 1.5, 0.62, last * 0.8], [f * 1.99, 0.42, last * 0.65], [f * 2.44, 0.25, last * 0.5], [f * 0.63, 0.35, 0.06], [f * 4.3, 0.12, 0.03]])), 0, 0.08); };
/** Bronze: many close partials that bloom a moment after the hit. */
export function cymbal(rnd, last = 0.8, bloom = 0.02) {
  const b = strip(last * 3.2), hp = high(2600), a = new Swing(5600, 0.5), F = Array.from({ length: 22 }, () => [2300 * Math.pow(4.4, rnd()), rnd(), 0.35 + rnd()]);
  for (let i = 0; i < b.length; i++) { const t = i / RATE; let x = 0; for (const o of F) { o[1] += o[0] / RATE; x += Math.sin(TAU * o[1] + 2 * Math.sin(TAU * o[1] * 0.413)) * 0.07 * o[2]; } b[i] = hp(x + a.run(rnd() * 2 - 1) * 0.75) * (0.35 * Math.exp(-t / (last * 0.12)) + 0.65 * smooth(clamp(t / bloom)) * Math.exp(-t / last)); }
  return ends(level(b), 0.0005, 0.2);
}
/** Air and bronze rising towards a hit. */
export const riser = (rnd, seconds, lo = 500, hi = 7000) => ends(level(wind(seconds, rnd, (t, u) => lo * Math.pow(hi / lo, u), 1.1, (t, u) => Math.pow(u, 2.2) * (0.8 + 0.2 * Math.sin(TAU * t * (8 + 14 * u))))), 0.005, 0.006);
