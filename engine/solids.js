// Shapes. Two ways to make one:
//   1. build a simple solid directly (box, tube, lathe), used for mechanical parts;
//   2. describe a smooth body as a field (negative inside), skin it, and cut the skin into panels.
import { dice } from './math.js';

/** A mesh that is still being put together. */
export class Clay {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.idx = [];
    this.mat = [];
  }
  vert(p, n) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c, m) {
    this.idx.push(a, b, c);
    this.mat.push(m);
  }
  quad(a, b, c, d, m) {
    this.tri(a, b, c, m);
    this.tri(a, c, d, m);
  }
  /** Add another mesh, moved by a 12-number matrix. */
  add(o, M) {
    const base = this.pos.length / 3;
    const flip = M && det(M) < 0;
    for (let i = 0; i < o.pos.length; i += 3) {
      const x = o.pos[i], y = o.pos[i + 1], z = o.pos[i + 2];
      const a = o.nor[i], b = o.nor[i + 1], c = o.nor[i + 2];
      if (M) {
        this.pos.push(M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]);
        const n = [M[0] * a + M[1] * b + M[2] * c, M[4] * a + M[5] * b + M[6] * c, M[8] * a + M[9] * b + M[10] * c];
        const l = Math.hypot(...n) || 1;
        this.nor.push(n[0] / l, n[1] / l, n[2] / l);
      } else {
        this.pos.push(x, y, z);
        this.nor.push(a, b, c);
      }
    }
    for (let i = 0; i < o.idx.length; i += 3) {
      if (flip) this.idx.push(base + o.idx[i], base + o.idx[i + 2], base + o.idx[i + 1]);
      else this.idx.push(base + o.idx[i], base + o.idx[i + 1], base + o.idx[i + 2]);
    }
    for (const m of o.mat) this.mat.push(m);
    return this;
  }
  done(extra = {}) {
    return { pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), idx: new Uint32Array(this.idx), mat: new Uint8Array(this.mat), ...extra };
  }
}
const det = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Box with cut corners. The far (+x) face can be narrower, which makes wedges and tapered plates. */
export function block(cx, cy, cz, sx, sy, sz, m, { cut = 0.12, taper = [1, 1], along = 'y' } = {}) {
  const c = new Clay();
  const h = [sx / 2, sy / 2, sz / 2], b = Math.min(sx, sy, sz) * cut;
  const ax = 'xyz'.indexOf(along), o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
  const at = (s, inset) => {
    const p = [0, 0, 0];
    for (let i = 0; i < 3; i++) p[i] = s[i] * (h[i] - (i === inset ? 0 : b));
    const k = (p[ax] / h[ax] + 1) / 2;
    p[o1] *= 1 + (taper[0] - 1) * k;
    p[o2] *= 1 + (taper[1] - 1) * k;
    return [p[0] + cx, p[1] + cy, p[2] + cz];
  };
  const face = (pts) => {
    let n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const mid = [0, 0, 0];
    for (const p of pts) for (let i = 0; i < 3; i++) mid[i] += p[i] / pts.length;
    if (n[0] * (mid[0] - cx) + n[1] * (mid[1] - cy) + n[2] * (mid[2] - cz) < 0) { pts.reverse(); n = [-n[0], -n[1], -n[2]]; }
    const v = pts.map((p) => c.vert(p, n));
    for (let i = 2; i < v.length; i++) c.tri(v[0], v[i - 1], v[i], m);
  };
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, w = (a + 2) % 3;
    for (const s of [-1, 1]) {
      const p = (i, j) => { const q = [0, 0, 0]; q[a] = s; q[u] = i; q[w] = j; return at(q, a); };
      face([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)]);
      for (const t of [-1, 1]) {
        const e = (k, inset) => { const q = [0, 0, 0]; q[a] = s; q[u] = t; q[w] = k; return at(q, inset); };
        face([e(-1, a), e(1, a), e(1, u), e(-1, u)]);
      }
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face([at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2)]);
  return c;
}

/** Turn an outline of [radius, height, material] around an axis. */
export function lathe(outline, { sides = 14, axis = 'z', at = [0, 0, 0], flat = false, soft = false } = {}) {
  const c = new Clay();
  const ax = 'xyz'.indexOf(axis), o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
  const put = (r, h, a) => { const p = [0, 0, 0]; p[ax] = h + at[ax]; p[o1] = Math.cos(a) * r + at[o1]; p[o2] = Math.sin(a) * r + at[o2]; return p; };
  // `soft` shares normals between neighbouring bands unless they meet at a real corner.
  const slope = (i) => { const a = outline[i], b = outline[i + 1]; if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l ? [(b[1] - a[1]) / l, (a[0] - b[0]) / l] : null; };
  const blend = (i, j) => { const p = slope(i), q = slope(j); return q && p[0] * q[0] + p[1] * q[1] > 0.6 ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p; };
  for (let i = 0; i + 1 < outline.length; i++) {
    const [r0, h0, m] = outline[i], [r1, h1] = outline[i + 1];
    const dr = r1 - r0, dh = h1 - h0;
    if (!dr && !dh) continue;
    const l = Math.hypot(dr, dh), nr = dh / l, nh = -dr / l, A = soft ? blend(i, i - 1) : [nr, nh], B = soft ? blend(i, i + 1) : A;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, b = ((k + 1) / sides) * Math.PI * 2, mid = (a + b) / 2;
      const nn = (t, q) => { const n = [0, 0, 0]; n[ax] = q[1]; n[o1] = Math.cos(t) * q[0]; n[o2] = Math.sin(t) * q[0]; return n; };
      const v = [c.vert(put(r0, h0, a), nn(flat ? mid : a, A)), c.vert(put(r0, h0, b), nn(flat ? mid : b, A)), c.vert(put(r1, h1, b), nn(flat ? mid : b, B)), c.vert(put(r1, h1, a), nn(flat ? mid : a, B))];
      if (r0 > 0) c.tri(v[0], v[1], v[2], m);
      if (r1 > 0) c.tri(v[0], v[2], v[3], m);
    }
  }
  return c;
}
/** Closed rod along an axis. */
export const rod = (at, r, len, m, axis = 'y', sides = 10, end = m) =>
  lathe([[0, -len / 2, end], [r * 0.82, -len / 2, end], [r, -len / 2 + r * 0.18, m], [r, len / 2 - r * 0.18, end], [r * 0.82, len / 2, end], [0, len / 2, end]], { sides, axis, at });
export const ball = (at, r, m, sides = 10) => {
  const o = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; o.push([Math.sin(a) * r, -Math.cos(a) * r, m]); }
  o[0][0] = o[6][0] = 0;
  return lathe(o, { sides, axis: 'y', at });
};
/** Round pipe that follows a list of points. */
export function pipe(points, r, m, sides = 7) {
  const c = new Clay();
  let last = null, side = null;
  for (let i = 0; i < points.length; i++) {
    const d = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]));
    if (!side) side = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const up = unit(cross(side, d));
    side = unit(cross(d, up));
    const ring = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, n = [0, 1, 2].map((j) => side[j] * Math.cos(a) + up[j] * Math.sin(a));
      ring.push(c.vert(points[i].map((v, j) => v + n[j] * r), n));
    }
    if (last) for (let k = 0; k < sides; k++) c.quad(last[k], ring[k], ring[(k + 1) % sides], last[(k + 1) % sides], m);
    for (const e of i === 0 ? [-1] : i === points.length - 1 ? [1] : []) {
      const n = d.map((v) => v * e), mid = c.vert(points[i], n), rim = ring.map((q) => c.vert(c.pos.slice(q * 3, q * 3 + 3), n));
      for (let k = 0; k < sides; k++) e < 0 ? c.tri(mid, rim[(k + 1) % sides], rim[k], m) : c.tri(mid, rim[k], rim[(k + 1) % sides], m);
    }
    last = ring;
  }
  return c;
}
/** Fix the winding so that every triangle agrees with its normals. */
export function tidy(c) {
  for (let i = 0; i < c.idx.length; i += 3) {
    const [a, b, d] = [c.idx[i], c.idx[i + 1], c.idx[i + 2]], P = (k) => [c.pos[k * 3], c.pos[k * 3 + 1], c.pos[k * 3 + 2]];
    const n = cross(sub(P(b), P(a)), sub(P(d), P(a)));
    const s = [0, 1, 2].reduce((t, j) => t + n[j] * (c.nor[a * 3 + j] + c.nor[b * 3 + j] + c.nor[d * 3 + j]), 0);
    if (s < 0) { c.idx[i + 1] = d; c.idx[i + 2] = b; }
  }
  return c;
}

// ---- Fields ---------------------------------------------------------------

/** Join two fields with a soft weld of width k. */
export function weld(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
export const carve = (a, b, k) => -weld(-a, b, k);

/**
 * Skin a field. One vertex sits in every cell the surface passes through and is
 * then slid along the slope of the field until it lies on the surface.
 */
export function skin(field, lo, hi, cell, mirror = false) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell - 1e-6) + 1);
  const [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  // A car is the same on both sides, so half of it need not be asked for.
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = mirror && k > (nz - 1) / 2 ? v[id(i, j, nz - 1 - k)] : field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const at = new Int32Array(v.length).fill(-1), pos = [], nor = [];
  const slope = (p) => {
    const e = cell * 0.35;
    return [
      (field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2])) / (2 * e),
      (field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2])) / (2 * e),
      (field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)) / (2 * e),
    ];
  };
  const half = mirror && nz % 2 === 1 && Math.abs(lo[2] + (nz - 1) * cell + lo[2]) < 1e-6;
  for (let k = 0; k < (half ? (nz - 1) / 2 : nz - 1); k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, c = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, w = (e >> 1) & 1, a = [0, 0, 0];
      a[(ax + 1) % 3] = u; a[(ax + 2) % 3] = w;
      const b = a.slice(); b[ax] = 1;
      const s = v[id(i + a[0], j + a[1], k + a[2])], t = v[id(i + b[0], j + b[1], k + b[2])];
      if (s < 0 === t < 0) continue;
      const f = s / (s - t);
      x += a[0] + (b[0] - a[0]) * f; y += a[1] + (b[1] - a[1]) * f; z += a[2] + (b[2] - a[2]) * f; c++;
    }
    if (!c) continue;
    const p = [lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell];
    const g = slope(p);
    for (let r = 0; r < 2; r++) {
      const l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1, d = Math.max(-cell, Math.min(cell, field(p[0], p[1], p[2]) / Math.sqrt(l))) / Math.sqrt(l);
      for (let q = 0; q < 3; q++) p[q] -= g[q] * d * 0.9;
    }
    at[id(i, j, k)] = pos.length / 3;
    const u = unit(slope(p));
    pos.push(...p); nor.push(...u);
    if (half) { at[id(i, j, nz - 2 - k)] = pos.length / 3; pos.push(p[0], p[1], -p[2]); nor.push(u[0], u[1], -u[2]); }
  }
  const idx = [];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    for (let ax = 0; ax < 3; ax++) {
      const d = [0, 0, 0]; d[ax] = 1;
      if (s === v[id(i + d[0], j + d[1], k + d[2])] < 0) continue;
      const u = [0, 0, 0], w = [0, 0, 0]; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1;
      const q = [at[id(i, j, k)], at[id(i - u[0], j - u[1], k - u[2])], at[id(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], at[id(i - w[0], j - w[1], k - w[2])]];
      if (q.includes(-1)) continue;
      if (s) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos, nor, idx };
}

/**
 * Cut one skin into panels. `cuts` is an ordered list of [name, region]; a region is a
 * field that is negative where the panel is. Edges are cut exactly, so neighbours share
 * the same seam and the closed car has no gaps. Each panel gets a back face and a rim.
 */
export function panels(surface, cuts, { thick = 0.05, paint = 255, back = 0, inlays = null, seam = null } = {}) {
  const pos = surface.pos.slice(), nor = surface.nor.slice();
  let left = [];
  for (let i = 0; i < surface.idx.length; i += 3) left.push([surface.idx[i], surface.idx[i + 1], surface.idx[i + 2]]);
  const out = {};
  for (const [name, region] of cuts) {
    const f = new Map(), val = (i) => { let v = f.get(i); if (v === undefined) { v = region ? region(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) : -1; if (Math.abs(v) < 1e-5) v = 1e-5; f.set(i, v); } return v; };
    const made = new Map();
    const between = (a, b) => {
      const key = a < b ? a * 1e6 + b : b * 1e6 + a;
      let m = made.get(key);
      if (m !== undefined) return m;
      const t = val(a) / (val(a) - val(b));
      m = pos.length / 3;
      const nn = unit([0, 1, 2].map((q) => nor[a * 3 + q] + (nor[b * 3 + q] - nor[a * 3 + q]) * t));
      for (let q = 0; q < 3; q++) pos.push(pos[a * 3 + q] + (pos[b * 3 + q] - pos[a * 3 + q]) * t);
      nor.push(...nn);
      made.set(key, m);
      return m;
    };
    const mine = [], rest = [];
    for (const t of left) {
      const s = t.map((i) => val(i) < 0), k = s.filter(Boolean).length;
      if (k === 3) mine.push(t);
      else if (k === 0) rest.push(t);
      else {
        const solo = k === 1 ? s.indexOf(true) : s.indexOf(false);
        const a = t[solo], b = t[(solo + 1) % 3], c = t[(solo + 2) % 3], ab = between(a, b), ca = between(c, a);
        (k === 1 ? mine : rest).push([a, ab, ca]);
        (k === 1 ? rest : mine).push([ab, b, c], [ab, c, ca]);
      }
    }
    left = rest;
    const inside = typeof back === 'function' ? back(name) : back;
    if (!inlays) { out[name] = shell(pos, nor, mine, thick, paint, inside); continue; }
    if (name === 'waste') continue;
    // Colours are cut into the skin along true curves: shut line first, then each inlay in turn.
    let bare = whole(mine);
    const done = [], lay = (value, m) => { const [a, b] = split(pos, nor, bare, value); for (const t of a) done.push([...t, m]); bare = b; };
    if (seam) lay(gap(cuts, cuts.findIndex((c) => c[0] === name && c[1] === region), pos, nor, seam.skip ?? /^(waste|floor)$/, seam.width), seam.m);
    for (const [where, f, m] of inlays) if (where.test(name)) lay((i) => f(pos[i * 3], pos[i * 3 + 1], Math.abs(pos[i * 3 + 2]), pos[i * 3 + 2]), m);
    for (const t of bare) done.push([...t, paint]);
    out[name] = shell(pos, nor, done, thick, paint, inside, seam?.clear);
  }
  return out;
}
/** Split triangles along the zero line of a function of the vertex number: [inside, outside]. */
function split(pos, nor, tris, value) {
  const f = new Map(), made = new Map(), ins = [], outs = [];
  const val = (i) => { let v = f.get(i); if (v === undefined) { v = value(i); if (Math.abs(v) < 2e-5) v = 2e-5; f.set(i, v); } return v; };
  const between = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a;
    let m = made.get(key);
    if (m !== undefined) return m;
    const t = val(a) / (val(a) - val(b)), n = [0, 0, 0];
    m = pos.length / 3;
    for (let q = 0; q < 3; q++) { pos.push(pos[a * 3 + q] + (pos[b * 3 + q] - pos[a * 3 + q]) * t); n[q] = nor[a * 3 + q] + (nor[b * 3 + q] - nor[a * 3 + q]) * t; }
    nor.push(...unit(n));
    made.set(key, m);
    return m;
  };
  for (const t of tris) {
    const a = val(t[0]) < 0, b = val(t[1]) < 0, c = val(t[2]) < 0, k = a + b + c;
    if (k === 3) ins.push(t);
    else if (k === 0) outs.push(t);
    else {
      const o = k === 1 ? (a ? 0 : b ? 1 : 2) : !a ? 0 : !b ? 1 : 2, p = t[o], q = t[(o + 1) % 3], r = t[(o + 2) % 3], pq = between(p, q), rp = between(r, p);
      (k === 1 ? ins : outs).push([p, pq, rp]);
      (k === 1 ? outs : ins).push([pq, q, r], [pq, r, rp]);
    }
  }
  return [ins, outs];
}
/** Distance along the skin to the nearest neighbour's edge, less the width of the shut line. */
function gap(cuts, me, pos, nor, skip, width) {
  const e = 0.004, far = (f, x, y, z, u, v, w) => {
    const d = Math.abs(f(x, y, z));
    if (d > 0.09) return d;
    const a = (f(x + e, y, z) - f(x - e, y, z)) / (2 * e), b = (f(x, y + e, z) - f(x, y - e, z)) / (2 * e), c = (f(x, y, z + e) - f(x, y, z - e)) / (2 * e), k = a * u + b * v + c * w;
    return d / Math.max(0.12, Math.hypot(a - k * u, b - k * v, c - k * w));
  };
  return (i) => {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let d = 1;
    for (let j = 0; j <= me; j++) {
      if (!cuts[j][1] || skip.test(cuts[j][0])) continue;
      if (Math.abs(Math.abs(cuts[j][1](x, y, z)) - Math.abs(z)) < 1e-6) continue; // halves that meet on the centre line show no gap
      const v = far(cuts[j][1], x, y, z, nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      if (v < d) d = v;
    }
    return d - width;
  };
}
/** Drop crumbs: loose bits of skin too small to be a real part. */
function whole(tris) {
  const up = new Map(), root = (a) => { while (up.get(a) !== a) a = up.get(a); return a; };
  for (const t of tris) { for (const i of t) if (!up.has(i)) up.set(i, i); const r = root(t[0]); up.set(root(t[1]), r); up.set(root(t[2]), r); }
  const size = new Map();
  for (const t of tris) { const r = root(t[0]); size.set(r, (size.get(r) ?? 0) + 1); }
  return tris.filter((t) => size.get(root(t[0])) > tris.length * 0.2);
}
function shell(pos, nor, tris, thick, paint, back, clear = -1) {
  if (tris[0]?.length !== 4) tris = whole(tris);
  const c = new Clay(), seen = new Map(), P = (i) => pos.slice(i * 3, i * 3 + 3), N = (i) => nor.slice(i * 3, i * 3 + 3);
  const put = (i) => {
    if (!seen.has(i)) {
      const p = P(i), n = N(i), o = c.vert(p, n);
      c.vert(p.map((v, q) => v - n[q] * thick), n.map((v) => -v));
      seen.set(i, o);
    }
    return seen.get(i);
  };
  const edges = new Map();
  for (const [a, b, d, m = paint] of tris) {
    if (a === b || b === d || a === d) continue;
    const [i, j, k] = [put(a), put(b), put(d)];
    c.tri(i, j, k, m);
    c.tri(i + 1, k + 1, j + 1, m === clear ? m : back);
    for (const [u, w] of [[a, b], [b, d], [d, a]]) {
      const r = w + '_' + u;
      if (edges.has(r)) edges.delete(r); else edges.set(u + '_' + w, [u, w]);
    }
  }
  for (const [u, w] of edges.values()) {
    const a = P(u), b = P(w), na = N(u), nb = N(w), n = unit(cross(sub(b, a), na));
    const v = [c.vert(a, n), c.vert(a.map((q, i) => q - na[i] * thick), n), c.vert(b.map((q, i) => q - nb[i] * thick), n), c.vert(b, n)];
    c.quad(v[0], v[1], v[2], v[3], back);
  }
  return c;
}

/** Many small leaves spread through a ball: foliage. */
export function leaves(at, r, count, size, m, seed) {
  const c = new Clay(), rnd = dice(seed);
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.283, h = rnd() * 2 - 1, q = Math.sqrt(1 - h * h), k = 0.55 + 0.45 * Math.cbrt(rnd());
    const n = [Math.cos(a) * q, h, Math.sin(a) * q], p = n.map((v, j) => at[j] + v * r[j] * k);
    const s = size * (0.6 + rnd() * 0.8), t = rnd() * 6.283, d = [Math.cos(t) * s, Math.sin(t) * s];
    const nn = unit([n[0] + (rnd() - 0.5) * 0.5, n[1] + 0.2 + (rnd() - 0.5) * 0.5, n[2] + (rnd() - 0.5) * 0.5]);
    // Leaves face the viewer, who never moves, but are lit by where they sit on the crown.
    const v = [c.vert([p[0] - d[0], p[1] - d[1], p[2]], nn), c.vert([p[0] + d[1] * 0.62, p[1] - d[0] * 0.62, p[2] + 0.01], nn), c.vert([p[0] + d[0], p[1] + d[1], p[2]], nn), c.vert([p[0] - d[1] * 0.62, p[1] + d[0] * 0.62, p[2] + 0.01], nn)];
    c.quad(v[0], v[1], v[2], v[3], Array.isArray(m) ? m[(rnd() * m.length) | 0] : m);
  }
  return c;
}
