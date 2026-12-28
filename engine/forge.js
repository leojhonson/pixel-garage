// The forge: the few ways of working metal that every bone, plate and helmet is made with.
import { matrix, pose, turn } from './math.js';
import { MAT } from './palette.js';
import { Clay, lathe as turned, pipe, rod, tidy } from './solids.js';

const U = MAT.under, G = MAT.grille, GM = MAT.gunmetal, S = MAT.steel, BR = MAT.brass;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const mid = (pts) => [0, 1, 2].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length);
export const lathe = (o, opt) => turned(o, { soft: true, ...opt });
export const at = (p, q = turn(), s = 1) => matrix(pose(p, q, s));
/** Matrix that puts a mesh built along +x at p, looking in direction d. */
export function facing(p, d, up = [0, 1, 0]) {
  const x = unit(d), z = unit(cross(x, up)), y = cross(z, x);
  return [x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2]];
}
export const MIRROR = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0];
export const scaled = (x, y, z, p = [0, 0, 0]) => [x, 0, 0, p[0], 0, y, 0, p[1], 0, 0, z, p[2]];

// ---- Plates and castings ---------------------------------------------------

/** Skin over a row of rings. m is one material, a list by side, or (row, side) => material; caps are row -1. */
export function loft(rings, m, { caps = true, soft = false, flow = false } = {}) {
  const c = new Clay(), k = rings[0].length, n = rings.length, mat = typeof m === 'function' ? m : Array.isArray(m) ? (i, j) => m[Math.max(0, j) % m.length] : () => m, mids = rings.map(mid), N = [];
  for (let i = 0; i + 1 < n; i++) {
    N.push([]);
    for (let j = 0; j < k; j++) {
      const J = (j + 1) % k, a = rings[i][j], b = rings[i][J], d = rings[i + 1][J], e = rings[i + 1][j];
      let q = unit(cross(sub(d, a), sub(e, b)));
      if (dot(q, sub(mid([a, b, d, e]), mid([mids[i], mids[i + 1]]))) < 0) q = q.map((v) => -v);
      N[i].push(q);
    }
  }
  const join = (p, q) => (dot(p, q) > 0.45 ? unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]]) : p);
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < k; j++) {
    const J = (j + 1) % k, q = N[i][j], L = soft ? join(q, N[i][(j + k - 1) % k]) : q, R = soft ? join(q, N[i][J]) : q, lo = (v) => (flow && i ? join(v, N[i - 1][j]) : v), hi = (v) => (flow && i + 2 < n ? join(v, N[i + 1][j]) : v);
    c.quad(c.vert(rings[i][j], lo(L)), c.vert(rings[i][J], lo(R)), c.vert(rings[i + 1][J], hi(R)), c.vert(rings[i + 1][j], hi(L)), mat(i, j));
  }
  if (caps) for (const [r, i, o] of [[rings[0], 0, 1], [rings[n - 1], n - 1, n - 2]]) {
    let q = [0, 0, 0];
    for (let j = 0; j < k; j++) { const t = cross(sub(r[j], mids[i]), sub(r[(j + 1) % k], mids[i])); q = q.map((v, a) => v + t[a]); }
    q = unit(q); if (dot(q, sub(mids[i], mids[o])) < 0) q = q.map((v) => -v);
    const h = c.vert(mids[i], q), v = r.map((p) => c.vert(p, q));
    for (let j = 0; j < k; j++) c.tri(h, v[j], v[(j + 1) % k], mat(-1, i ? 1 : 0));
  }
  return tidy(c);
}
/**
 * Casting with cut corners along an axis. A ring is [t, a0, a1, b0, b1]: its place on the axis and its
 * reach across it (a, b = x, z for axis y; x, y for axis z; y, z for axis x).
 * Sides count 0 = +a, 2 = +b, 4 = -a, 6 = -b, the odd ones are the cut corners.
 */
export function hull(rings, m, { axis = 'y', cut = 0.26, bev = 0.014, ...rest } = {}) {
  const P = axis === 'y' ? (t, a, b) => [a, t, b] : axis === 'z' ? (t, a, b) => [a, b, t] : (t, a, b) => [t, a, b];
  const list = rings.map((r) => [...r]);
  if (bev) for (const e of [0, 1]) {
    const i = e ? list.length - 1 : 0, r = list[i], s = Math.sign((e ? list[i - 1] : list[1])[0] - r[0]), end = [r[0], r[1] + bev, r[2] - bev, r[3] + bev, r[4] - bev];
    r[0] += s * bev;
    if (e) list.push(end); else list.unshift(end);
  }
  const flat = list.map(([t, a0, a1, b0, b1, k = cut]) => { const q = Math.min(a1 - a0, b1 - b0) * k; return [[a1, b0 + q], [a1, b1 - q], [a1 - q, b1], [a0 + q, b1], [a0, b1 - q], [a0, b0 + q], [a0 + q, b0], [a1 - q, b0]].map(([a, b]) => P(t, a, b)); });
  return loft(flat, m, rest);
}
/** Flat plate with a bevelled face. The outline is [y, z] pairs, the face looks to +x. */
export function slab(outline, thick, m, { edge = m, rim = 0.016 } = {}) {
  const c = mid(outline.map(([y, z]) => [0, y, z])), r = outline.reduce((t, [y, z]) => t + Math.hypot(y - c[1], z - c[2]), 0) / outline.length, k = Math.max(0.3, 1 - (rim * 1.25) / r);
  const ring = (x, s) => outline.map(([y, z]) => [x, c[1] + (y - c[1]) * s, c[2] + (z - c[2]) * s]);
  return loft([ring(0, 1), ring(thick - rim * 0.7, 1), ring(thick, k)], (i) => (i === 0 ? edge : m));
}
/** Bent plate: a closed [radius, height] section carried round the y axis from angle a to b (degrees). */
export function bend(section, a, b, m, { n = 10, sx = 1, sz = 1, ...o } = {}) {
  const rings = [];
  for (let i = 0; i <= n; i++) { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; rings.push(section.map(([r, h]) => [Math.cos(t) * r * sx, h, Math.sin(t) * r * sz])); }
  return loft(rings, typeof m === 'number' ? m : (i, j) => m[Math.max(0, j) % m.length], { flow: true, ...o });
}

// ---- Small parts, all built along +x ---------------------------------------

export const stud = (r = 0.018, h = 0.016, m = S) => turned([[r, -0.01, m], [r, h * 0.5, m], [r * 0.6, h, m], [0, h, m]], { sides: 7, axis: 'x' });
/** Joint cover: bright rim, dark groove, a cap in the middle. */
export const dial = (r, len, { rim = S, wall = GM, cap = BR, sides = 12, plain = false } = {}) => plain ? turned([[r, 0, wall], [r, len - 0.02, rim], [r - 0.02, len, rim], [r * 0.5, len, cap], [0, len, cap]], { sides: 10, axis: 'x' }) : lathe([[r, 0, wall], [r, len - 0.022, rim], [r - 0.022, len, rim], [r * 0.7, len, G], [r * 0.66, len - 0.02, G], [r * 0.46, len - 0.02, cap], [r * 0.42, len + 0.004, cap], [r * 0.16, len + 0.012, U], [0, len + 0.004, U]], { sides, axis: 'x' });
/** Toothed wheel with a dished face. */
export function gear(r, teeth, len, m = S, cap = BR) {
  const ring = (x, k) => Array.from({ length: teeth * 4 }, (_, i) => { const a = ((i + 0.5) / (teeth * 4)) * Math.PI * 2, q = r * k * (i % 4 < 2 ? 1 : 0.84); return [x, Math.cos(a) * q, Math.sin(a) * q]; });
  return loft([ring(0, 1), ring(len - 0.01, 1), ring(len, 0.95)], m).add(lathe([[r * 0.62, len, G], [r * 0.6, len + 0.004, G], [r * 0.38, len + 0.004, cap], [r * 0.34, len + 0.03, cap], [r * 0.12, len + 0.035, U], [0, len + 0.03, U]], { sides: 12, axis: 'x' }));
}
/** Rubber or brass concertina along y. */
export function bellows(y0, y1, n, rx, rz, m = U, edge = GM, dip = 0.82) {
  const o = [[0, y0, m]], h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) o.push([dip, y0 + h * i, m], [dip, y0 + h * (i + 0.28), m], [1, y0 + h * (i + 0.42), edge], [1, y0 + h * (i + 0.84), m], [dip, y0 + h * (i + 0.98), m]);
  o.push([0, y1, m]);
  const c = turned(o, { sides: 16, axis: 'y' });
  return new Clay().add(c, scaled(rx, 1, rz));
}
/** Cylinder with cooling fins along x. */
export function finned(r, len, n, m = S, core = U) {
  const o = [[0, 0, core]], h = len / n;
  for (let i = 0; i < n; i++) o.push([r * 0.78, h * i, core], [r * 0.78, h * (i + 0.45), core], [r, h * (i + 0.45), m], [r, h * (i + 0.95), m], [r * 0.78, h * (i + 0.95), core]);
  o.push([r * 0.5, len, BR], [0, len + 0.02, BR]);
  return turned(o, { sides: 8, axis: 'x' });
}
/** Plain pin through a joint. */
export const pin = (r, len, m, axis = 'z', sides = 10) => turned([[0, -len / 2, m], [r, -len / 2, m], [r, len / 2, m], [0, len / 2, m]], { sides, axis });
export const tube = (points, r, m, sides = 6) => pipe(points, r, m, sides);
