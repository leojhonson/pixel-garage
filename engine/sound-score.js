// The music. One small motif (fifth, tonic, third) belongs to all four robots; every film has its own key, pulse and band.
// Under the shift the pulse climbs with the machine, holds its breath before the last footfall and
// opens on the final lock; under the way back the same harmony walks home.
import { clamp, mix } from './math.js';
import { bass, bow, chank, chime, clap, conga, cymbal, felt, hat, horn, kick, pluck, riser, shaker, snare, taiko, tamb, timp, upright, whistle } from './sound-band.js';

/** Players in their places. near is dry and close, far stands back in the yard, low is the weight. */
export class Band {
  constructor(reels, next) { Object.assign(this, reels); this.next = next; }
  pluck(t, n, dur, g, pan = 0, o) { this.near.lay(pluck(this.next(), n, dur, o), t, g * 0.5, pan); }
  strum(t, notes, dur, g, up = false, o) { (up ? [...notes].reverse().slice(0, 4) : notes).forEach((n, i) => this.pluck(t + i * (up ? 0.007 : 0.009), n, dur, g * 0.43 * (1 - i * 0.05) * (n < 50 ? 0.7 : 1), -0.3 + i * 0.07, { soft: up ? 0.55 : 0.7, at: 0.24, last: 1.5, dull: 0.5, ...o })); }
  felt(t, n, dur, g) { this.near.lay(felt(this.next(), n, dur, clamp(g)), t, g * 0.42, clamp((n - 64) / 40, -0.6, 0.6)); }
  chime(t, n, g, pan = 0, bright = 0.5, last = 0.9) { this.far.lay(chime(this.next(), n, bright, last), t, g * 0.3, pan); }
  bow(t, n, dur, g, pan = 0, o) { const [a, b] = bow(this.next(), n, dur, o), l = Math.min(1, 1 - pan), r = Math.min(1, 1 + pan); this.far.lay(a, t, g * 0.4 * l, -0.75); this.far.lay(b, t, g * 0.4 * r, 0.75); }
  choir(t, notes, dur, g, o) { notes.forEach((n, i) => this.bow(t, n, dur, (g * 1.5) / Math.sqrt(notes.length), notes.length > 1 ? mix(-0.4, 0.4, 1 - i / (notes.length - 1)) : 0, o)); }
  horn(t, n, dur, g, pan = 0, o) { this.far.lay(horn(this.next(), n, dur, o), t, g * 0.42, pan); }
  bass(t, n, dur, g, o) { this.low.lay(bass(this.next(), n, dur, o), t, g * 0.47); }
  upright(t, n, dur, g) { this.low.lay(upright(this.next(), n, dur), t, g * 0.4); }
  drum(kind, t, g, pan = 0, ...o) { (kind === kick || kind === taiko || kind === timp ? this.low : this.drums).lay(kind(this.next(), ...o), t, g * (this.punch ?? 0.5), pan); }
}

// Each chord: low pedal, inner voices, and the climbing top line. n is its length in pulses.
const BOOK = {
  hi: {
    pulse: 0.36, tonic: 43, motif: [74, 79, 83], open: [43, 50, 57, 62], home: [43, 50, 59, 67],
    climb: [{ low: 40, in: [47, 55, 59], top: 67, n: 4 }, { low: 36, in: [48, 55, 64], top: 69, n: 4 }, { low: 45, in: [48, 55, 60], top: 71, n: 3 }, { low: 38, in: [50, 57, 60], top: 74, n: 3 }],
    home4: [{ low: 43, in: [50, 59, 62], top: 74, n: 4 }, { low: 36, in: [52, 55, 60], top: 72, n: 4 }, { low: 45, in: [52, 55, 60], top: 71, n: 3 }, { low: 38, in: [50, 57, 60], top: 69, n: 3 }],
  },
  love: {
    pulse: 0.3, tonic: 39, motif: [70, 75, 79], open: [39, 46, 53, 58], home: [39, 46, 55, 63],
    climb: [{ low: 36, in: [48, 55, 63], top: 67, n: 5 }, { low: 44, in: [51, 60, 63], top: 68, n: 5 }, { low: 41, in: [53, 60, 63], top: 72, n: 4 }, { low: 34, in: [53, 58, 60], top: 74, n: 3 }],
    home4: [{ low: 39, in: [51, 58, 67], top: 75, n: 5 }, { low: 36, in: [51, 58, 63], top: 74, n: 5 }, { low: 44, in: [51, 55, 60], top: 72, n: 4 }, { low: 34, in: [50, 56, 60], top: 70, n: 3 }],
  },
  dance: {
    pulse: 0.25, tonic: 40, motif: [71, 76, 79], open: [40, 47, 54, 57], home: [40, 47, 55, 64],
    climb: [{ low: 40, in: [47, 55, 62], top: 66, n: 8 }, { low: 36, in: [48, 55, 59], top: 67, n: 4 }, { low: 38, in: [50, 57, 60], top: 69, n: 4 }, { low: 35, in: [51, 57, 60], top: 71, n: 4 }],
    home4: [{ low: 40, in: [47, 55, 62], top: 71, n: 8 }, { low: 38, in: [50, 57, 60], top: 69, n: 4 }, { low: 36, in: [48, 55, 59], top: 67, n: 4 }, { low: 35, in: [51, 57, 59], top: 66, n: 4 }],
  },
  salute: {
    pulse: 0.3, tonic: 34, motif: [65, 70, 74], open: [34, 41, 48, 53], home: [34, 46, 53, 62],
    climb: [{ low: 43, in: [50, 55, 58], top: 62, n: 5 }, { low: 39, in: [51, 55, 58], top: 63, n: 4 }, { low: 36, in: [51, 55, 58], top: 67, n: 4 }, { low: 41, in: [48, 53, 57], top: 69, n: 4 }],
    home4: [{ low: 46, in: [53, 58, 62], top: 70, n: 5 }, { low: 43, in: [50, 58, 62], top: 69, n: 5 }, { low: 39, in: [50, 55, 58], top: 67, n: 4 }, { low: 41, in: [51, 57, 60], top: 63, n: 3 }],
  },
};
export const keyOf = (move) => BOOK[move];

/** The small ostinato, in each film's own hands. i counts pulses inside a chord, u is effort 0..1. */
const HANDS = {
  hi(b, t, c, i, u, p) {
    const n = [c.low + 12, c.in[0] + 12, c.in[1], c.in[2], c.in[1], c.in[0] + 12][i % 6];
    b.pluck(t, c.low, p * 0.8, 0.28 + 0.6 * u, -0.1, { soft: 0.8, last: 0.7, dull: 0.7 }); b.pluck(t + p / 2, n, p * 0.45, 0.16 + 0.6 * u, 0.25, { soft: 0.6, last: 0.8 });
    if (u > 0.3) { b.drum(shaker, t, 0.16 * u, 0.4, 0.7); b.drum(shaker, t + p / 2, 0.24 * u, 0.4, 0.4); }
  },
  love(b, t, c, i, u, p) {
    const n = [c.in[0], c.in[1], c.in[2], c.in[1], c.top - 12][i % 5];
    b.felt(t, n, p * 2.2, 0.3 + 0.4 * u); if (i % 2 === 0) b.felt(t, c.low, p * 3, 0.32 + 0.4 * u); else if (u > 0.5) b.felt(t + p / 2, n + 12, p, 0.12 + 0.2 * u);
  },
  dance(b, t, c, i, u, p) {
    b.bass(t, c.low - 12 + [0, 0, 12, 0, 0, 7, 12, 7][i % 8], p * (i % 2 ? 0.4 : 0.6), 0.34 + 0.5 * u, { bite: 0.15 + 0.7 * u });
    b.drum(hat, t + (i % 2 ? 0 : p / 2), 0.08 + 0.16 * u, 0.3); if (u > 0.35 && i % 2) b.near.lay(chank(b.next(), c.in.map((n) => n + 12), 0.06, 0.1 + 0.5 * u, 0.3 + 0.6 * u, true), t + p / 2, 0.1 + 0.12 * u, -0.4);
  },
  salute(b, t, c, i, u, p) {
    b.bow(t, c.low + [0, 0, 12, 0, 7][i % 5], 0.07, 0.6 + 0.6 * u, -0.1, { attack: 0.012, rel: 0.09, bright: 0.3 + 0.5 * u });
    b.drum(snare, t, (i % 4 === 0 ? 0.13 : 0.06) + 0.14 * u, 0.15, { tight: 0.9, wires: 0.8 }); if (u > 0.4) for (const k of [0.5, 0.75]) b.drum(snare, t + p * k, 0.03 + 0.08 * u, 0.15, { tight: 1, wires: 0.8 });
  },
};

/** Music for the shift. at: { start, left, right, last } - two footfalls and the final lock, in seconds. */
export function climb(b, move, at) {
  const { pulse: p, climb: chords, open, home, motif, tonic } = BOOK[move], total = chords.reduce((s, c) => s + c.n, 0), t0 = (move === 'dance' ? Math.round(at.right / 0.5) * 0.5 : at.right) - total * p, stop = at.right - 0.17;
  let t = t0;
  chords.forEach((c, k) => {
    const len = Math.min(c.n * p, stop - t), u0 = k / 4, push = (x) => mix(0.35 + 0.5 * u0, 0.35 + 0.5 * (u0 + 0.25), clamp(x / len));
    b.bow(t, c.low, len, 0.42 + 0.4 * u0, 0, { attack: k ? 0.06 : 0.9, rel: k === 3 ? 0.09 : 0.14, bright: 0.2 + 0.4 * u0, push });
    b.choir(t, c.in, len, 0.32 + 0.45 * u0, { attack: k ? 0.12 : 1.1, rel: k === 3 ? 0.09 : 0.2, bright: 0.15 + 0.5 * u0, push });
    b.bow(t, c.top + (k > 1 ? 0 : -12), len, 0.2 + 0.42 * u0, 0.25, { attack: 0.18, rel: k === 3 ? 0.08 : 0.15, bright: 0.25 + 0.5 * u0, push, shake: k > 1 ? 11 : 0 });
    if (k > 1) b.horn(t + 0.02, c.low + 12, len - 0.05, 0.2 + 0.24 * (k - 1), -0.35, { open: 0.25 + 0.2 * (k - 1), attack: 0.12, swell: 1, rel: 0.09 });
    for (let i = 0; i < c.n; i++) { const x = t + i * p, u = (x - t0) / (total * p); if (x < stop - 0.05) { HANDS[move](b, x, c, i, u, p); if (i === 0 || (u > 0.55 && i % 2 === 0)) b.drum(taiko, x, 0.18 + 0.5 * u * u, i % 4 ? 0.2 : -0.2, 66); } }
    t += c.n * p;
  });
  b.drums.lay(riser(b.next(), 1.35, 400, 5200), stop - 1.35, 0.07);
  // The last foot: tonic without its third, wide open; the third arrives with the final lock.
  const hold = at.last - at.right;
  b.drum(taiko, at.left, 0.55, 0.25, 58); b.drum(taiko, at.right, 0.7, -0.1, 52); b.drum(cymbal, at.right, 0.2, 0.2, 0.9, 0.03);
  b.choir(at.right, open, hold - 0.03, 0.85, { attack: 0.03, rel: 0.12, bright: 0.65, push: (x) => 0.5 + 0.5 * Math.exp(-x / 0.25) });
  b.horn(at.right, tonic + 12, hold - 0.04, 0.55, -0.3, { open: 0.5 }); b.horn(at.right, tonic + 19, hold - 0.04, 0.45, 0.3, { open: 0.5 });
  b.choir(at.last, home, 0.55, 0.62, { attack: 0.05, rel: 0.75, bright: 0.45, push: (x) => 0.4 + 0.6 * Math.exp(-x / 0.4) });
  motif.forEach((n, i) => b.chime(at.last + 0.06 + i * (move === 'dance' ? 0.125 : 0.13), n + 12, 0.32 + 0.06 * i, (i - 1) * 0.4, 0.5, move === 'dance' ? 0.3 : 0.5));
}

/** Music for the way back, from its first moment to the springs. */
export function home(b, move, from, to, rest) {
  const { pulse: p, home4, home: chord, motif, tonic } = BOOK[move], total = home4.reduce((s, c) => s + c.n, 0), w = [], T = [from];
  for (let i = 0; i < total; i++) w.push(1 + 0.45 * Math.pow(clamp((i / total - 0.6) / 0.4), 1.5));
  const start = to - from - 0.12 - p * w.reduce((a, x) => a + x, 0), lead = clamp(start, 0, 0.6), k = (to - from - lead) / w.reduce((a, x) => a + x, 0);
  T[0] = from + lead; w.forEach((x, i) => T.push(T[i] + x * k));
  let i0 = 0;
  home4.forEach((c, j) => {
    const t = T[i0], len = T[i0 + c.n] - t, u = 1 - j / 4, push = (x) => mix(0.3 + 0.5 * u, 0.3 + 0.5 * (u - 0.25), clamp(x / len));
    b.bow(t, c.low, len, 0.3 + 0.34 * u, 0, { attack: 0.12, rel: 0.2, bright: 0.15 + 0.35 * u, push });
    b.choir(t, c.in, len, 0.26 + 0.32 * u, { attack: 0.16, rel: 0.28, bright: 0.12 + 0.35 * u, push });
    if (j < 3) b.bow(t, c.top, len, 0.12 + 0.24 * u, 0.25, { attack: 0.2, rel: 0.3, bright: 0.2 + 0.3 * u, push });
    if (j === 0) b.horn(t, c.low + 12, len, 0.26, -0.35, { open: 0.3, attack: 0.1 });
    for (let i = 0; i < c.n; i++) { const e = 1 - (i0 + i) / total; HANDS[move](b, T[i0 + i], c, c.n - 1 - i, e * 0.75, T[i0 + i + 1] - T[i0 + i]); if (i === 0) b.drum(taiko, T[i0], 0.12 + 0.3 * e, 0, 62); }
    i0 += c.n;
  });
  b.choir(to, chord, 0.5, 0.4, { attack: 0.06, rel: 0.8, bright: 0.2 }); b.drum(taiko, to, 0.4, 0, 54);
  if (move === 'love') { b.felt(to, tonic, 1.2, 0.4); b.felt(to, tonic + 19, 1.2, 0.25); } else b.pluck(to, tonic + (tonic < 40 ? 12 : 0), 1.1, 0.5, -0.1, { soft: 0.75 });
  b.chime(rest + 0.62, motif[0] + 12, 0.24, -0.2, 0.3, 0.7); b.chime(rest + 0.86, motif[1] + 12, 0.3, 0.2, 0.3, 0.9);
}

// ---- The four pieces, m seconds into the film -----------------------------

const PIECE = {
  /** G major. The hand swings every 0.36 s from 1.15 on: strums and tune sit on the swings. */
  hi(b, m) {
    const h = (k) => m + 1.15 + k * 0.36, G = [43, 50, 55, 59, 62, 67], C = [48, 52, 55, 62, 64], D = [50, 57, 60, 66], g2 = [55, 59, 62, 67];
    b.pluck(m + 0.07, 50, 0.5, 0.4, -0.2); b.pluck(m + 0.25, 57, 0.45, 0.36, 0); b.strum(m + 0.43, [50, 57, 60, 64], 0.34, 0.42); b.strum(m + 0.79, D, 0.3, 0.55);
    const chords = [G, G, C, C, D, D, D, G];
    chords.forEach((c, k) => { if (k > 5 && k < 7) return; b.strum(h(k), c, k === 7 ? 1.3 : 0.33, k === 7 ? 0.72 : k < 5 ? 0.86 : 0.55); if (k < 7) b.strum(h(k) + 0.18, k < 2 ? g2 : c, 0.14, k < 5 ? 0.36 : 0.26, true); });
    b.upright(h(-1), 38, 0.3, 0.6);
    for (const [k, n, d, g] of [[0, 31, 0.6, 1], [1.5, 38, 0.16, 0.6], [2, 36, 0.6, 0.95], [3.5, 40, 0.16, 0.6], [4, 38, 0.6, 0.95], [6, 38, 0.32, 0.6], [7, 31, 1.1, 0.85]]) b.upright(h(k), n, d, g);
    for (let k = -4; k < 13; k++) b.drum(shaker, h(k * 0.5), k % 2 ? 0.2 : 0.32, 0.45, k % 2 ? 0.35 : 0.75);
    for (let k = 0; k < 5; k++) { b.drum(conga, h(k), k % 2 ? 0.34 : 0.5, -0.45, k % 2 ? 262 : 174, k % 2); b.drum(conga, h(k + 0.5), 0.2, -0.3, 262, 0); if (k % 2) b.drum(clap, h(k), 0.36, 0.2); b.drum(tamb, h(k), 0.13, 0.55); }
    b.drum(kick, h(0), 0.62, 0, 0.3); b.drum(kick, h(2), 0.5, 0, 0.3); b.drum(kick, h(4), 0.55, 0, 0.3); b.drum(kick, h(7), 0.4, 0, 0.3);
    b.near.lay(whistle(b.next(), [[h(-1), 74, 0.15, 0.6], [h(-0.5), 76, 0.15, 0.7], [h(0), 79, 0.33, 1], [h(1), 83, 0.33, 1], [h(2), 81, 0.16, 1], [h(2.5), 79, 0.15, 0.8], [h(3), 83, 0.33, 1], [h(4), 86, 0.62, 1], [h(6), 83, 0.15, 0.75], [h(6.5), 81, 0.15, 0.7], [h(7), 79, 0.62, 0.75]]), h(-1), 0.145, 0.08);
    for (const [k, n] of [[0, 91], [1, 95], [2, 93], [3, 95], [4, 98]]) b.chime(h(k), n - 12, 0.36, 0.3, 0.8, 0.4);
    b.choir(h(0), [55, 62, 71], 0.68, 0.24, { attack: 0.12, rel: 0.2, bright: 0.3 }); b.choir(h(2), [55, 64, 72], 0.68, 0.24, { attack: 0.12, rel: 0.2, bright: 0.3 }); b.choir(h(4), [57, 62, 69], 0.98, 0.26, { attack: 0.12, rel: 0.2, bright: 0.3 }); b.choir(h(7), [55, 62, 71], 0.7, 0.24, { attack: 0.1, rel: 0.7, bright: 0.25 });
  },

  /** E flat. Two heartbeats, a held breath, and the bloom when the hands meet over the head. */
  love(b, m) {
    const bloom = m + 2.7, q = (k) => bloom + k * 0.3;
    b.choir(m + 0.05, [56, 63, 67], 1.45, 0.24, { attack: 0.5, rel: 0.5, bright: 0.1 }); b.bow(m + 0.98, 44, 0.9, 0.3, 0, { attack: 0.2, rel: 0.4, bright: 0.12 });
    for (const [t, n, d, g] of [[0.38, 75, 0.8, 0.3], [0.68, 74, 0.7, 0.34], [0.98, 67, 1, 0.46], [0.98, 44, 1.2, 0.42], [0.98, 51, 1.2, 0.3], [1.28, 72, 0.6, 0.3], [1.58, 70, 0.8, 0.44], [1.58, 43, 1, 0.42], [1.58, 58, 0.9, 0.3], [2.0, 41, 0.9, 0.4], [2.0, 60, 0.6, 0.3], [2.18, 63, 0.5, 0.34], [2.36, 68, 0.4, 0.4], [2.52, 70, 0.3, 0.46]]) b.felt(m + t, n, d, g);
    b.choir(m + 1.96, [53, 60, 63, 68], 0.4, 0.55, { attack: 0.25, rel: 0.2, bright: 0.4 }); b.choir(m + 2.34, [53, 58, 63, 68], 0.32, 0.8, { attack: 0.12, rel: 0.08, bright: 0.6, push: (x) => 0.6 + x }); b.bow(m + 1.98, 46, 0.68, 0.6, 0, { attack: 0.3, rel: 0.09, bright: 0.4 });
    b.drums.lay(riser(b.next(), 0.75, 700, 6000), bloom - 0.78, 0.05);
    const pads = [[0, 2, 39, [51, 58, 67, 70]], [2, 2, 36, [51, 58, 63, 70]], [4, 2.2, 44, [51, 60, 63, 72]], [6.2, 2.2, 46, [53, 56, 60, 65]]];
    pads.forEach(([k, d, lo, c], i) => { b.choir(q(k), c, d * 0.3, 0.95 - i * 0.16, { attack: i ? 0.18 : 0.1, rel: 0.3, bright: 0.62 - i * 0.1 }); b.bow(q(k), lo, d * 0.3, 0.62 - i * 0.08, 0, { attack: 0.09, rel: 0.25, bright: 0.35 }); b.felt(q(k), lo, d * 0.3 + 0.4, 0.62 - i * 0.08); b.felt(q(k), lo + 12, d * 0.3 + 0.3, 0.4 - i * 0.05); });
    for (const [k, n, d, g] of [[0, 79, 0.9, 0.9], [1.5, 77, 0.3, 0.55], [2, 75, 0.5, 0.7], [3, 82, 0.8, 0.8], [4, 80, 0.5, 0.7], [5, 79, 0.4, 0.55], [5.6, 77, 0.4, 0.5], [6.2, 75, 0.7, 0.48], [7.4, 74, 0.6, 0.36]]) { b.felt(q(k), n, d + 0.3, g); b.felt(q(k), n - 12, d + 0.2, g * 0.42); b.bow(q(k), n, d, g * 0.34, 0.2, { attack: 0.09, rel: 0.2, bright: 0.4 }); }
    [[0.5, 63], [1, 67], [2.5, 67], [3.5, 70], [4.5, 68], [5.2, 72], [6.7, 65]].forEach(([k, n]) => b.felt(q(k), n, 0.6, 0.3));
    [87, 91, 94, 99].forEach((n, i) => b.chime(bloom + i * 0.075, n, 0.4 - i * 0.05, i * 0.25 - 0.35, 0.25, 0.8)); b.chime(q(3), 94, 0.22, -0.4, 0.2); b.chime(q(4), 92, 0.18, 0.4, 0.2);
    b.horn(q(0), 58, 1.1, 0.3, -0.4, { open: 0.22, attack: 0.12, tongue: 0.3 }); b.horn(q(4), 60, 0.6, 0.2, -0.4, { open: 0.18, attack: 0.12, tongue: 0.3 });
    b.drum(taiko, bloom, 0.34, 0, 58); b.drum(cymbal, bloom, 0.12, 0.2, 1, 0.12);
  },

  /** E minor, 120. Groove, hook, everybody, stop for the spin, and the hit. */
  dance(b, m) {
    b.punch = 0.72;
    const s = (k) => m + k * 0.125 + (k % 2 === 1 ? 0.011 : 0); // sixteenths, leaning back a hair on the weak ones
    const hit = (k, g = 1) => { b.drum(kick, s(k), 0.95 * g, 0, 0.6); };
    const riff = [[0, 0, 1.7, 1], [3, 12, 0.6, 0.6], [6, 10, 0.7, 0.72], [7, 12, 0.8, 0.8], [8, 0, 1.1, 0.95], [10, 0, 0.5, 0.5], [11, 3, 0.7, 0.72], [12, 5, 1, 0.85], [14, 7, 0.7, 0.8], [15, 10, 0.7, 0.75]];
    for (const [k, n, d, g] of riff) { b.bass(s(k), 28 + n, d * 0.125, 0.92 * g, { slap: n >= 10 ? 1 : 0.3, bite: 0.75 }); b.bass(s(16 + k), 28 + (k >= 8 ? [5, 5, 9, 12, 10, 8][[8, 10, 11, 12, 14, 15].indexOf(k)] : n), d * 0.125, 0.92 * g, { slap: n >= 10 ? 1 : 0.3, bite: 0.8 }); }
    for (let k = 32; k < 48; k++) { const r = k < 40 ? 36 : 38, o = [0, null, 12, 0, 0, 12, null, 12][k % 8]; if (o !== null) b.bass(s(k), (k >= 46 ? r + (k - 45) : r) - (o ? 0 : 12), 0.095, o ? 0.7 : 0.95, { slap: o ? 1 : 0.2, bite: 0.9 }); }
    for (let i = 0; i < 12; i++) {
      const k = i * 4, full = i >= 8, mid = i >= 4;
      hit(k); if (i % 4 === 1) hit(k + 2.98, 0.55); if (i % 4 === 3) hit(k + 2, 0.6);
      if (i % 2) { b.drum(snare, s(k), 0.78, 0.04, { tight: 0.55, wires: 0.65 }); b.drum(clap, s(k), full ? 0.62 : 0.42, -0.12); } else if (mid) b.drum(snare, s(k + 3), 0.14, 0.04, { tight: 0.9 });
      for (let j = 0; j < 4; j++) b.drum(hat, s(k + j), [0.2, 0.13, full ? 0.4 : 0.3, 0.15][j], 0.32, j === 2 ? 1 : 0);
      if (mid) { b.drum(conga, s(k + 1), 0.2, -0.5, 262, 0); b.drum(conga, s(k + 2), 0.34, -0.5, 262, 1); b.drum(conga, s(k + 3), 0.32, -0.42, i % 2 ? 196 : 174, 0); } if (full) b.drum(tamb, s(k + 2), 0.24, 0.55);
      const c = i < 6 ? [59, 62, 66] : i < 8 ? [61, 64, 67] : i < 10 ? [59, 62, 64] : [60, 64, 66];
      for (const [j, dead, g] of [[1, true, 0.18], [2, false, 0.4], [3, true, 0.24]]) b.near.lay(chank(b.next(), c.map((n) => n + 12 * (n < 62 ? 1 : 0)), dead ? 0.05 : 0.11, i % 2 ? 0.75 : 0.15, i % 2 ? 0.2 : 0.8, dead), s(k + j), g * 1.5, -0.5);
    }
    b.drum(cymbal, s(0), 0.26, 0.3, 0.6); b.drum(cymbal, s(32), 0.3, -0.3, 0.7);
    const tune = [[16, 76, 1, 0.9], [18, 76, 1, 0.8], [19, 79, 2.4, 1], [22, 74, 1, 0.8], [23, 76, 1.8, 0.95], [26, 73, 1, 0.75], [27, 76, 2.4, 1], [30, 74, 0.9, 0.8], [31, 71, 0.9, 0.8], [32, 76, 1, 0.9], [34, 76, 1, 0.8], [35, 79, 2.4, 1], [38, 78, 1, 0.8], [39, 76, 1, 0.85], [40, 78, 1, 0.9], [42, 78, 1, 0.8], [43, 81, 2.4, 1], [46, 79, 0.9, 0.85], [47, 78, 0.9, 0.85]];
    const under = { 71: 67, 73: 69, 74: 71, 76: 71, 78: 74, 79: 76, 81: 78 };
    for (const [k, n, d, g] of [[13, 71, 0.8, 0.5], [14, 74, 0.8, 0.6], [15, 74, 0.7, 0.55], [6, 74, 0.7, 0.45], [7, 76, 0.7, 0.5], ...tune]) { const o = { open: 0.75, attack: 0.018, rel: 0.05, vib: d > 2 ? 0.7 : 0 }; b.horn(s(k), n - 12, d * 0.125, 0.52 * g, 0.22, o); b.horn(s(k), under[n] - 12, d * 0.125, 0.36 * g, -0.22, { ...o, open: 0.6 }); if (k >= 32) b.horn(s(k), n, d * 0.125, 0.3 * g, 0.4, o); if (k >= 16) b.pluck(s(k), n, d * 0.11, 0.55 * g, -0.1, { soft: 0.05, at: 0.08, last: 0.6, wood: 0 }); }
    for (const [k, d, n] of [[32, 7.4, 83], [40, 5.4, 85], [46, 0.9, 86], [47, 0.9, 87]]) for (const x of [n, n - 12]) b.bow(s(k), x - (n === 85 ? 4 : n === 83 ? 0 : 0), d * 0.125, 0.3, 0.2, { attack: 0.03, rel: 0.06, bright: 0.7 });
    // Beat 12: stop. The robot turns alone with a rising breath and a run on the skins.
    hit(48, 0.9); b.bass(s(48), 28, 0.16, 0.9, { slap: 0.5, bite: 1 }); for (const n of [56, 62, 67]) b.horn(s(48), n, 0.1, 0.42, (n - 62) / 14, { open: 0.7, attack: 0.012, rel: 0.05 }); b.drum(clap, s(48), 0.4);
    [[50, 330], [51, 330], [52, 262], [53, 262], [53.98, 196], [55, 174]].forEach(([k, f], i) => b.drum(conga, s(k), 0.4 + 0.03 * i, 0.6 - i * 0.24, f, i % 2));
    for (let k = 52; k < 55; k++) b.drum(snare, s(k), 0.2 + (k - 52) * 0.16, 0.05, { tight: 0.7 }); b.drum(snare, s(54) + 0.0625, 0.4, 0.05, { tight: 0.7 });
    b.drums.lay(riser(b.next(), 0.72, 500, 6500), s(54.8) - 0.72, 0.13); b.bass(s(53), 40, 0.22, 0.4, { from: -12, bite: 0.8 });
    // Beat 14: the hit. Two dry notes at the end say thank you.
    b.drum(kick, s(56), 1, 0, 0.9); b.drum(snare, s(56), 0.8, 0.04, { tight: 0.25 }); b.drum(clap, s(56), 0.5); b.drum(cymbal, s(56), 0.55, 0.15, 0.9, 0.008); b.drum(taiko, s(56), 0.25, 0, 50); b.bass(s(56), 28, 0.75, 1, { bite: 1 });
    for (const [n, p] of [[55, -0.5], [59, -0.2], [64, 0.1], [66, 0.35], [71, 0.5], [76, 0.2]]) b.horn(s(56), n, 0.62, 0.42, p, { open: 0.8, attack: 0.012, rel: 0.2, vib: 0.8 });
    b.choir(s(56), [64, 71, 78, 83], 0.6, 0.5, { attack: 0.02, rel: 0.35, bright: 0.7 }); b.chime(s(56), 88, 0.4, 0.3, 0.8, 0.8); b.chime(s(56), 95, 0.3, -0.3, 0.8, 0.8);
    for (const [k, g] of [[62, 0.6], [64, 0.75]]) { b.bass(s(k), k === 62 ? 38 : 40, 0.09, 0.7 * g, { slap: 1, bite: 0.9 }); b.drum(kick, s(k), 0.6 * g, 0, 0.3); b.drum(clap, s(k), 0.4 * g); for (const n of k === 62 ? [62, 66] : [64, 67]) b.horn(s(k), n, 0.07, 0.45 * g, (n - 65) / 8, { open: 0.6, attack: 0.012, rel: 0.05 }); }
  },

  /** B flat, a slow march. Heels, roll, and the call as the hand arrives. */
  salute(b, m) {
    b.punch = 0.8;
    const t0 = m + 1.02, q = (k) => t0 + k * 0.6;
    b.bow(m + 0.05, 41, 0.85, 0.42, 0, { attack: 0.35, rel: 0.07, bright: 0.3, push: (x) => 0.5 + 0.6 * x }); b.choir(m + 0.42, [53, 57, 60, 63], 0.5, 0.4, { attack: 0.2, rel: 0.07, bright: 0.4, push: (x) => 0.4 + 1.2 * x });
    b.drum(timp, m + 0.42, 0.55, -0.2, 41, 0.3);
    for (let i = 0; i < 15; i++) b.drum(snare, m + 0.42 + i * 0.0385, 0.07 + 0.34 * Math.pow(i / 14, 1.5), 0.12, { tight: 0.75 + 0.2 * (i % 2), wires: 0.8 });
    const bars = [[0, 1, 34, [53, 58, 62, 65]], [1, 1, 43, [53, 58, 62, 65]], [2, 1, 39, [55, 58, 62, 67]], [3, 0.5, 45, [51, 53, 60, 63]], [3.5, 0.5, 41, [51, 57, 60, 65]], [4, 1.15, 34, [53, 58, 62, 65]]];
    bars.forEach(([k, d, lo, c], i) => {
      const g = i === 5 ? 0.8 : 1, dur = d * 0.6 - 0.03;
      b.choir(q(k), c, dur, 0.55 * g, { attack: 0.06, rel: i === 5 ? 0.6 : 0.12, bright: 0.45 }); b.bow(q(k), lo, dur, 0.7 * g, 0, { attack: 0.04, rel: i === 5 ? 0.6 : 0.1, bright: 0.45 });
      b.horn(q(k), lo + (lo < 38 ? 12 : 0), dur, 0.5 * g, 0.3, { open: 0.4 }); b.horn(q(k), c[1], dur, 0.32 * g, -0.45, { open: 0.35 }); b.horn(q(k), c[0], dur, 0.3 * g, 0.5, { open: 0.35 });
      b.drum(timp, q(k), (d < 1 ? 0.42 : 0.62) * g, -0.2, lo < 38 ? lo + 12 : lo, 0.4);
    });
    for (const [k, n, d, g] of [[0, 65, 0.7, 1], [0.75, 67, 0.22, 0.8], [1, 70, 0.7, 0.95], [1.75, 72, 0.22, 0.85], [2, 74, 0.95, 1], [3, 75, 0.46, 0.92], [3.5, 72, 0.46, 0.85], [4, 74, 1.1, 0.88]]) { const o = { open: k === 4 ? 0.5 : 0.68, attack: 0.024, rel: k === 4 ? 0.45 : 0.08, vib: d > 0.9 ? 0.8 : 0.1 }; b.horn(q(k), n, d * 0.6, 0.72 * g, -0.12, o); b.horn(q(k), n - 12, d * 0.6, 0.38 * g, 0.12, { ...o, open: 0.4 }); if (k >= 2) b.bow(q(k), n + 12, d * 0.6, 0.2 * g, 0.2, { attack: 0.06, rel: k === 4 ? 0.6 : 0.1, bright: 0.4 }); }
    for (let k = 0; k < 4; k++) { b.drum(snare, q(k), k ? 0.4 : 0.62, 0.12, { tight: 0.6, wires: 0.8 }); if (k) for (const [x, g] of [[0.5, 0.2], [0.75, 0.16]]) b.drum(snare, q(k + x), g, 0.12, { tight: 0.85, wires: 0.8 }); }
    for (let i = 0; i < 6; i++) b.drum(snare, q(3.5) + i * 0.05, 0.1 + 0.03 * i, 0.12, { tight: 0.9, wires: 0.8 });
    b.drum(snare, q(4), 0.36, 0.12, { tight: 0.6, wires: 0.8 }); b.drum(cymbal, q(0), 0.36, 0.25, 1, 0.02); b.drum(cymbal, q(4), 0.16, -0.25, 1, 0.04);
    b.drum(taiko, q(0), 0.6, 0, 54); b.chime(q(0), 89, 0.3, 0.35, 0.8, 0.8); b.chime(q(4), 86, 0.22, 0.35, 0.7, 0.9);
  },
};
export const play = (b, move, at) => { PIECE[move](b, at); b.punch = undefined; };
