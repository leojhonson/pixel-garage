// Dust, steam, sparks and a few petals. Dust and petals belong to the garden, so they use its big
// pixels; sparks belong to the machine and use its small ones.
import { clamp, dice } from './math.js';
import { colour } from './palette.js';

const DUST = ['#bdaa95', '#d3c2a9', '#e6d8bf', '#f6ecd7'].map(colour), HOT = ['#ffffff', '#fff3b8', '#ffd166', '#f08a3c'].map(colour), FOG = ['#c3c9cb', '#dbdfdb', '#edeee6', '#fbfaf2'].map(colour);

/** One puff: a lumpy ball lit from above. It never fades; it shrinks away, square by square. */
function blob(out, w, k, x, y, r, c, seed) {
  const X = Math.round(x / k), Y = Math.round(y / k), n = Math.ceil((r * 1.2) / k), W = w / k;
  if (r < k * 0.6) return;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const a = X + i, b = Y + j; if (a < 0 || b < 0 || a >= W || b >= W) continue;
    const ang = Math.atan2(j, i), edge = r * (0.9 + 0.13 * Math.sin(ang * 3 + seed) + 0.08 * Math.sin(ang * 5 + seed * 2)), d = Math.hypot(i, j * 1.12) * k;
    if (d > edge) continue;
    const up = -j * k / r + (-i * k / r) * 0.45, t = up > 0.55 ? c.length - 1 : up > -0.05 ? c.length - 2 : up > -0.6 ? c.length - 3 : c.length - 4, q0 = c[clamp(t, 0, c.length - 1)];
    for (let q = 0; q < k; q++) for (let p = 0; p < k; p++) out[(b * k + q) * w + a * k + p] = q0;
  }
}
/** A ring of dust kicked out along the ground. The far half goes under the subject, the near half over it. */
export function dust(yard, p, t, size, seed, near, hero = null, times = 1) {
  const rnd = dice(seed * 97), n = 14, k = near ? times : 1, out = near ? hero.out : yard.out, w = near ? hero.w : yard.w;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5, far = 0.25 + rnd() * 0.45, late = rnd() * 0.08, u = clamp((t - late) / (0.55 + rnd() * 0.3)), big = 0.1 + rnd() * 0.1;
    if (u <= 0 || u >= 1) continue;
    const go = 1 - Math.pow(1 - u, 3), z = Math.sin(a), q = yard.project([p[0] + Math.cos(a) * (0.16 + far * go * 1.7) * size, 0.02 + go * 0.07 + u * 0.08, p[2] + z * (0.16 + far * go * 1.7) * size]);
    if (z >= 0 !== near) continue;
    blob(out, w, k, q[0] * k, q[1] * k, big * size * Math.sin(Math.PI * Math.pow(u, 0.45)) * 1.1 * yard.scale * k, DUST, i + seed);
  }
}
export function steam(hero, yard, p, t, seed) {
  const rnd = dice(seed * 131);
  for (let i = 0; i < 7; i++) {
    const side = rnd() - 0.5, late = rnd() * 0.18, u = clamp((t - late) / 0.55), v = 0.5 + rnd() * 0.6;
    if (u <= 0 || u >= 1) continue;
    const go = 1 - Math.pow(1 - u, 2), q = hero.project([p[0] + side * 0.7 + side * go * 0.6, p[1] + 0.12 + go * v * 0.75, p[2] + 0.2]);
    blob(hero.out, hero.w, 2, q[0], q[1], (0.05 + go * 0.08) * Math.pow(1 - u, 0.6) * hero.scale, FOG, i + seed);
  }
}
export function spark(hero, p, t, seed) {
  const rnd = dice(seed), q = hero.project(p), S = hero.scale, w = hero.w;
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.283, v = 0.9 + rnd() * 1.7, life = 0.12 + rnd() * 0.17, u = t / life;
    if (u >= 1) continue;
    const vx = Math.cos(a) * v, vy = Math.sin(a) * v + 0.7;
    for (let s = 0; s < 5; s++) {
      const tt = t - s * 0.007; if (tt < 0) break;
      const x = Math.round(q[0] + vx * tt * S * 1.3), y = Math.round(q[1] - (vy * tt - 5 * tt * tt) * S * 1.3);
      if (x < 1 || y < 1 || x >= w - 1 || y >= w - 1) continue;
      const c = HOT[Math.min(3, Math.floor(u * 3) + (s >> 1))]; hero.out[y * w + x] = c; if (s < 2) hero.out[y * w + x + 1] = c;
    }
  }
}
/** Petals on a loop: each one drifts a whole number of times across the film, so the ends join. */
export function petals(yard, time, period, colours) {
  const rnd = dice(41), c = colours.map(colour), w = yard.w;
  for (let i = 0; i < 5; i++) {
    const turns = 1 + (i & 1), u = (time / period) * turns + rnd(), k = u % 1, x = (0.02 + rnd() * 0.75 + k * 0.32) * w + Math.sin(u * Math.PI * 12 + i) * 2.5, y = (0.12 + rnd() * 0.3 + k * 0.55) * w;
    if (k > 0.96 || x < 0 || x >= w - 1 || y >= w) continue;
    const o = (y | 0) * w + (x | 0); yard.out[o] = c[i % c.length]; if (Math.sin(u * Math.PI * 20) > 0) yard.out[o + 1] = c[i % c.length];
  }
}
