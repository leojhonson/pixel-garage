// Coachbuilder's bench: outlines drawn like on a drawing board, mouldings that follow the body,
// and the bright parts (wheels, lamps, bumpers, seats, dashboard) for the two round-bodied cars.
import { clamp, curve, matrix, mix, pose, ramp, turn, undo } from '../engine/math.js';
import { MAT, PAINTED } from '../engine/palette.js';
import { Clay, ball, block, lathe, rod, tidy } from '../engine/solids.js';

const TAU = Math.PI * 2;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const shiftBy = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];

// ---- Outlines on the drawing board ----------------------------------------

/**
 * A closed outline from corner points [u, v, r]. A corner is eased over the length r, never past the
 * middle of a side, so many points with a generous r give one flowing curve.
 * `at(u, v)` is the distance to the line, negative inside.
 */
export function outline(corners, { mirror = false, step = 0.012 } = {}) {
  const c = mirror ? [...corners, ...corners.slice().reverse().filter((p) => p[1] > 1e-6).map(([u, v, r]) => [u, -v, r])] : corners;
  const pts = [], n = c.length;
  for (let i = 0; i < n; i++) {
    const p = c[(i + n - 1) % n], q = c[i], s = c[(i + 1) % n], r = q[2] ?? 0.05;
    const la = Math.hypot(p[0] - q[0], p[1] - q[1]), lb = Math.hypot(s[0] - q[0], s[1] - q[1]), a = Math.min(r, la / 2), b = Math.min(r, lb / 2);
    const A = [q[0] + ((p[0] - q[0]) * a) / la, q[1] + ((p[1] - q[1]) * a) / la], B = [q[0] + ((s[0] - q[0]) * b) / lb, q[1] + ((s[1] - q[1]) * b) / lb];
    const m = Math.max(2, Math.min(9, Math.ceil((a + b) / 0.018)));
    for (let k = 0; k <= m; k++) { const t = k / m, w = 1 - t; pts.push([w * w * A[0] + 2 * w * t * q[0] + t * t * B[0], w * w * A[1] + 2 * w * t * q[1] + t * t * B[1]]); }
  }
  const line = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  const lo = [9, 9], hi = [-9, -9];
  for (const p of line) for (let k = 0; k < 2; k++) { lo[k] = Math.min(lo[k], p[k] - 0.05); hi[k] = Math.max(hi[k], p[k] + 0.05); }
  const nu = Math.ceil((hi[0] - lo[0]) / step) + 1, nv = Math.ceil((hi[1] - lo[1]) / step) + 1, grid = new Float32Array(nu * nv), m = line.length;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = lo[0] + i * step, v = lo[1] + j * step;
    let best = 99, inside = false;
    for (let k = 0; k < m; k++) {
      const [ax, ay] = line[k], [bx, by] = line[k + 1 === m ? 0 : k + 1], dx = bx - ax, dy = by - ay;
      const t = clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)), ex = u - ax - dx * t, ey = v - ay - dy * t, d = ex * ex + ey * ey;
      if (d < best) best = d;
      if (ay > v !== by > v && u < ax + ((v - ay) / dy) * dx) inside = !inside;
    }
    grid[j * nu + i] = Math.sqrt(best) * (inside ? -1 : 1);
  }
  const at = (u, v) => {
    const a = clamp((u - lo[0]) / step, 0, nu - 1.001), b = clamp((v - lo[1]) / step, 0, nv - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, o = j * nu + i;
    const d = (grid[o] * (1 - f) + grid[o + 1] * f) * (1 - g) + (grid[o + nu] * (1 - f) + grid[o + nu + 1] * f) * g;
    return d + Math.hypot(u - lo[0] - a * step, v - lo[1] - b * step);
  };
  return { line, at };
}

/** Spread points evenly along a line. */
export function even(line, gap, closed = false) {
  const src = closed ? [...line, line[0]] : line, len = [0];
  for (let i = 1; i < src.length; i++) len.push(len[i - 1] + Math.hypot(...src[i].map((v, k) => v - src[i - 1][k])));
  const total = len[len.length - 1], n = Math.max(2, Math.round(total / gap)), out = [];
  for (let k = 0, i = 0; k < (closed ? n : n + 1); k++) {
    const s = (k / n) * total;
    while (i < src.length - 2 && len[i + 1] < s) i++;
    const t = (s - len[i]) / (len[i + 1] - len[i] || 1);
    out.push(src[i].map((v, q) => v + (src[i + 1][q] - v) * t));
  }
  return out;
}

// ---- Fields ---------------------------------------------------------------

export const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const both = (a, b, k) => -join(-a, -b, k);
/** A curve that also knows how steep it is. */
export function rail(points) {
  const f = curve(points), a = points[0][0], b = points[points.length - 1][0], e = 0.012, n = 300, t = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, s = (f(Math.min(b, x + e)) - f(Math.max(a, x - e))) / (Math.min(b, x + e) - Math.max(a, x - e)); t[i] = 1 / Math.hypot(1, s); }
  f.ease = (x) => t[Math.round(clamp((x - a) / (b - a)) * n)];
  return f;
}
/** Long hull: side line, underside and half width along the car, p sets how square the section is. */
export function hull({ top, bottom, half, p = 2.4 }) {
  const t = curve(top, 600), b = curve(bottom, 600), w = curve(half, 600), x0 = Math.max(top[0][0], half[0][0]), x1 = Math.min(top[top.length - 1][0], half[half.length - 1][0]);
  return (x, y, z) => {
    const hi = t(x), lo = b(x), hh = Math.max(0.012, (hi - lo) / 2), hw = Math.max(0.012, w(x));
    const q = Math.pow(Math.pow(Math.abs(z) / hw, p) + Math.pow(Math.abs(y - (hi + lo) / 2) / hh, p), 1 / p) - 1;
    return q * Math.min(hh, hw) + Math.max(x0 - x, x - x1, 0);
  };
}
/** A wing: an oval section led along a line. y and z are its centre, ry and rz its size. */
export function wing({ y, z, ry, rz }) {
  const cy = curve(y), cz = curve(z), a = curve(ry), b = curve(rz), x0 = ry[0][0], x1 = ry[ry.length - 1][0];
  return (x, py, pz) => { const h = Math.max(0.01, a(x)), w = Math.max(0.01, b(x)); return (Math.hypot((py - cy(x)) / h, (pz - cz(x)) / w) - 1) * Math.min(h, w) + Math.max(x0 - x, x - x1, 0); };
}
/** The cabin: a roof line seen from the side, leaned-in flanks, and round shoulders where they meet. */
export function cabin({ line, half, lean, belt, bow, keel = 0, tuck = 0, crown = 0.1, round = 0.3, base = 0.6 }) {
  const f = rail(line), w = rail(half), mid = bow[2], x0 = line[0][0], x1 = line[line.length - 1][0];
  return (x, y, z) => {
    const u = x + (x > mid ? (bow[0] * z * z + keel * z) * ramp(mid, mid + 0.35, x) : -bow[1] * z * z * ramp(mid, mid - 0.5, x));
    const up = (y - f(u) + crown * z * z) * f.ease(u), h = y - belt;
    const side = (z - w(x) + lean * h + (h > 0 ? tuck * h * h : 0)) * 0.96;
    return Math.max(both(up, side, round), base - y, x0 - u, u - x1);
  };
}
export const slope = (f, p, e = 0.012) => unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
/** Walk from a point until the body is met. */
export function reach(f, from, dir, far = 2.4, step = 0.02) {
  let a = 0, b = 0;
  while (b < far && f(from[0] + dir[0] * b, from[1] + dir[1] * b, from[2] + dir[2] * b) > 0) { a = b; b += step; }
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(from[0] + dir[0] * m, from[1] + dir[1] * m, from[2] + dir[2] * m) > 0) a = m; else b = m; }
  return shiftBy(from, dir, b);
}
/** The same in three views: from the side (x, y), from the front (z, y), from above (x, z). */
export const views = (f) => ({
  side: (x, y) => reach(f, [x, y, 1.0], [0, 0, -1]),
  front: (z, y) => reach(f, [2.4, y, z], [-1, 0, 0], 3),
  rear: (z, y) => reach(f, [-2.4, y, z], [1, 0, 0], 3),
  above: (x, z) => reach(f, [x, 1.6, z], [0, -1, 0]),
});

// ---- Mouldings ------------------------------------------------------------

/** Profiles: closed outlines [across, out]. */
export const round = (r, n = 8) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]);
export const bead = (w, h, sink = 0.01, n = 6) => [...Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * w * 0.5, Math.sin((i / n) * Math.PI) * h]), [-w / 2, -sink], [w / 2, -sink]];

/**
 * Lead a profile along a path. `out` gives the outward direction at each point, `size` scales the
 * profile along the way. Profile points may carry a material as third number.
 */
export function moulding(path, out, profile, m, { closed = false, size = null, caps = true } = {}) {
  const c = new Clay(), n = path.length, k = profile.length, edge = [];
  let area = 0;
  for (let i = 0; i < k; i++) { const a = profile[i], b = profile[(i + 1) % k]; area += a[0] * b[1] - b[0] * a[1]; }
  for (let i = 0; i < k; i++) { const a = profile[i], b = profile[(i + 1) % k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = area > 0 ? 1 : -1; edge.push([((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s]); }
  const blend = (e, f) => { if (e[0] * f[0] + e[1] * f[1] < 0.6) return e; const v = [e[0] + f[0], e[1] + f[1]], l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
  let last = null;
  const frames = path.map((p, i) => {
    const a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), o = typeof out[0] === 'number' ? out : out[i], d = dot(o, t), u = unit([o[0] - t[0] * d, o[1] - t[1] * d, o[2] - t[2] * d]);
    return { p, t, u, s: cross(t, u), g: size ? size(n > 1 ? i / (n - 1) : 0) : 1 };
  });
  const ring = ({ p, u, s, g }) => profile.map((q, i) => {
    const A = blend(edge[i], edge[(i + k - 1) % k]), B = blend(edge[i], edge[(i + 1) % k]), r = profile[(i + 1) % k];
    const gw = Array.isArray(g) ? g[0] : g, gh = Array.isArray(g) ? g[1] : g;
    const spot = (v) => [0, 1, 2].map((j) => p[j] + s[j] * v[0] * gw + u[j] * v[1] * gh), dir = (v) => unit([0, 1, 2].map((j) => s[j] * v[0] + u[j] * v[1]));
    return [c.vert(spot(q), dir(A)), c.vert(spot(r), dir(B))];
  });
  const rings = frames.map(ring);
  for (let i = 0; i < (closed ? n : n - 1); i++) { last = rings[i]; const next = rings[(i + 1) % n]; for (let j = 0; j < k; j++) c.quad(last[j][0], next[j][0], next[j][1], last[j][1], profile[j][2] ?? m); }
  if (!closed && caps) for (const e of [0, n - 1]) {
    const f = frames[e], nn = e ? f.t : f.t.map((v) => -v), g = Array.isArray(f.g) ? f.g : [f.g, f.g], cx = profile.reduce((v, q) => v + q[0], 0) / k, cy = profile.reduce((v, q) => v + q[1], 0) / k;
    const v = (q) => c.vert([0, 1, 2].map((j) => f.p[j] + f.s[j] * q[0] * g[0] + f.u[j] * q[1] * g[1]), nn), o = v([cx, cy]), r = profile.map(v);
    for (let j = 0; j < k; j++) c.tri(o, r[j], r[(j + 1) % k], m);
  }
  return tidy(c);
}
/** Tip the shading of a thin bright strip towards the sky, so that it reads as one clean line. */
export function sunny(c, up = 0.55) {
  for (let i = 0; i < c.nor.length; i += 3) { const n = unit([c.nor[i], c.nor[i + 1] + up, c.nor[i + 2]]); for (let k = 0; k < 3; k++) c.nor[i + k] = n[k]; }
  return c;
}
/** A moulding that lies on the body along an outline given in one of the three views. */
export function trace(f, view, line, profile, m, { closed = true, gap = 0.035, lift = 0, size = null, up = 0 } = {}) {
  const path = even(line, gap, closed).map((q) => view(q[0], q[1])), out = path.map((p) => slope(f, p));
  const c = moulding(lift ? path.map((p, i) => shiftBy(p, out[i], lift)) : path, out, profile, m, { closed, size });
  return up ? sunny(c, up) : c;
}
/** A skin over an outline, for a lamp cover: rings from the rim to the middle. */
export function cover(view, line, f, m, { rings = 4, dome = 0.02, gap = 0.04 } = {}) {
  const c = new Clay(), rim = even(line, gap, true), n = rim.length, mid = [0, 1].map((k) => rim.reduce((t, p) => t + p[k], 0) / n), ids = [];
  for (let r = 0; r <= rings; r++) {
    const s = r / rings;
    ids.push((r ? rim : [rim[0]]).map((q) => { const p = view(mix(mid[0], q[0], s), mix(mid[1], q[1], s)), g = slope(f, p, 0.03); return c.vert(shiftBy(p, g, dome * (1 - s * s) + 0.004), g); }));
  }
  for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (r) c.quad(ids[r][i], ids[r + 1][i], ids[r + 1][j], ids[r][j], m); else c.tri(ids[0][0], ids[1][i], ids[1][j], m); }
  return tidy(c);
}
/** Give a thin sheet a second face, so that it can be seen from behind too. */
const twoFaced = (c) => { const o = new Clay().add(c); for (let i = 0; i < o.nor.length; i++) o.nor[i] *= -1; return tidy(c.add(o)); };
/** Dark liner of a wheel well: a round wall that stops just under the skin, and a flat back. */
export function well(f, cx, cy, r, inner, m = MAT.grille) {
  const c = new Clay(), n = 28, rows = [];
  for (let i = 0; i <= n; i++) {
    const a = (-0.12 + (1.24 * i) / n) * Math.PI, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, n2 = [-Math.cos(a), -Math.sin(a), 0];
    const hit = reach(f, [x, y, 1], [0, 0, -1], 1)[2];
    if (hit < inner + 0.1) continue;
    const z = hit - 0.012;
    rows.push([c.vert([x, y, inner], n2), c.vert([x, y, z], n2), c.vert([x, y, inner], [0, 0, 1])]);
  }
  const mid = c.vert([cx, cy, inner], [0, 0, 1]);
  for (let i = 0; i + 1 < rows.length; i++) { const a = rows[i], b = rows[i + 1]; c.quad(a[0], a[1], b[1], b[0], m); c.tri(mid, a[2], b[2], m); }
  return twoFaced(c);
}
/** A bucket sunk behind a hole in the skin: walls along `dir`, then a flat bottom. */
export function bucket(rim, dir, deep, wall, floor) {
  const c = new Clay(), n = rim.length, mid = [0, 1, 2].map((k) => rim.reduce((t, p) => t + p[k], 0) / n);
  const back = rim.map((p) => { const d = deep - dot([p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]], dir); return shiftBy(p, dir, d); }), end = shiftBy(mid, dir, deep), face = dir.map((v) => -v), o = c.vert(end, face);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = unit([mid[0] - rim[i][0], mid[1] - rim[i][1], mid[2] - rim[i][2]]), w = unit([mid[0] - rim[j][0], mid[1] - rim[j][1], mid[2] - rim[j][2]]);
    c.quad(c.vert(rim[i], q), c.vert(rim[j], w), c.vert(back[j], w), c.vert(back[i], q), wall); c.tri(o, c.vert(back[i], face), c.vert(back[j], face), floor);
  }
  return twoFaced(c);
}
/** Rolled lip round a wheel opening, as far down as the wing reaches. */
export function lip(f, cx, cy, r, profile, m, low) {
  const path = [];
  for (let i = 0; i <= 30; i++) { const a = (-0.12 + (1.24 * i) / 30) * Math.PI, y = cy + Math.sin(a) * r; if (y > low) path.push(reach(f, [cx + Math.cos(a) * r, y, 1], [0, 0, -1], 1)); }
  return moulding(path, path.map((p) => { const n = slope(f, p); return unit([n[0] * 0.5, n[1] * 0.5, 1]); }), profile, m);
}
/** Bent rod through points, thin and cheap. */
export function wire(points, r, m, sides = 6) { return moulding(points, points.map((_, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); return Math.abs(t[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]; }), round(r, sides), m); }
export const mirrored = (c) => new Clay().add(c, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]);
export const moved = (c, p) => new Clay().add(c, matrix(p));
/** Car-space clay seen from a part's own place. */
export const local = (c, home) => tidy(new Clay().add(c, matrix(undo(home)))).done();
export const lump = (...list) => list.reduce((c, o) => c.add(o), new Clay());

/** Collects small pieces per panel, left with its right-hand twin, and fits them all at the end. */
export function kit(graft) {
  const box = {};
  const add = (name, clay) => { (box[name] ??= new Clay()).add(clay); };
  return { add, pair(name, clay) { add(name + 'L', clay); add(name + 'R', mirrored(clay)); }, two(name, clay) { add(name, clay); add(name, mirrored(clay)); }, fit() { for (const [n, c] of Object.entries(box)) { try { graft(n, c); } catch (e) { throw new Error("no panel " + n); } } } };
}

// ---- Wheels, face towards +z ----------------------------------------------

function tyre(r, w, bead_, sides) {
  const z = w / 2, R = MAT.rubber, h = r - bead_;
  return lathe([[bead_, -z * 0.7, R], [bead_ + h * 0.35, -z, R], [r - h * 0.2, -z * 0.92, R], [r - h * 0.05, -z * 0.74, R], [r, -z * 0.52, R], [r, -z * 0.1, R], [r - 0.008, -z * 0.06, MAT.grille], [r - 0.008, z * 0.06, MAT.grille], [r, z * 0.1, R], [r, z * 0.52, R], [r - h * 0.05, z * 0.74, R], [r - h * 0.2, z * 0.92, R], [bead_ + h * 0.42, z, R], [bead_ + h * 0.36, z * 0.96, MAT.grille], [bead_ + h * 0.3, z * 0.98, R], [bead_ + h * 0.08, z * 0.86, R], [bead_, z * 0.7, R]], { sides });
}
/** Pressed steel rim with a ring of slots and a big domed cap. */
export function capWheel(r, w, { bead: b = r * 0.67, slots = 10 } = {}) {
  const z = w / 2, C = MAT.chrome, S = MAT.steel, t = tyre(r, w, b, 40), c = new Clay(), dome = b * 0.6;
  c.add(lathe([[0, -z * 0.5, MAT.under], [b, -z * 0.7, MAT.under]], { sides: 24 }));
  c.add(lathe([[b * 1.0, z * 0.62, C], [b * 1.03, z * 0.84, C], [b * 0.97, z * 0.9, C], [b * 0.92, z * 0.78, C], [b * 0.9, z * 0.42, S], [b * 0.84, z * 0.3, C], [b * 0.8, z * 0.34, PAINTED], [dome * 0.98, z * 0.5, PAINTED]], { sides: 40 }));
  const cap = [[dome * 1.04, z * 0.42, C], [dome * 1.04, z * 0.56, C]];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI * 0.5; cap.push([dome * Math.cos(a) * 0.99, z * (0.58 + 0.42 * Math.sin(a)), C]); }
  cap[cap.length - 1][0] = 0;
  c.add(lathe(cap, { sides: 32 })).add(lathe([[dome * 0.26, z * 0.9, MAT.steel], [dome * 0.2, z * 1.05, C], [0, z * 1.1, C]], { sides: 14 }));
  const plan = (x, y) => { const q = Math.hypot(x, y) / b, a = (Math.atan2(y, x) / TAU + 1) * slots, f = Math.abs((a % 1) - 0.5) * (TAU / slots) * 0.71; return Math.hypot(Math.max(0, f - 0.09) * 1.0, q - 0.71) < 0.055 ? MAT.under : S; };
  return { ...tidy(t.add(sunny(tidy(c), 0.3))).done(), plan };
}
/** Wire wheel: two crossing fans of spokes from the hub to a deep bright rim, held by a winged nut. */
export function wireWheel(r, w, { bead: b = r * 0.67, spokes = 20, thin = 0.0055 } = {}) {
  const z = w / 2, C = MAT.chrome, t = tyre(r, w, b, 40), c = new Clay();
  c.add(lathe([[0, -z * 0.55, MAT.under], [b, -z * 0.7, MAT.under]], { sides: 24 }));
  c.add(lathe([[b * 1.0, z * 0.6, C], [b * 1.03, z * 0.84, C], [b * 0.98, z * 0.92, C], [b * 0.935, z * 0.8, C], [b * 0.92, z * 0.3, MAT.steel], [b * 0.86, z * 0.12, C], [b * 0.84, -z * 0.3, MAT.under]], { sides: 40 }));
  const h = 0.05;
  c.add(lathe([[h * 1.25, -z * 0.3, MAT.steel], [h * 1.25, z * 0.1, C], [h, z * 0.3, C], [h * 1.02, z * 0.62, C], [h * 1.1, z * 0.7, C], [h * 0.95, z * 0.82, C], [h * 0.6, z * 1.0, C], [h * 0.5, z * 1.12, C], [0, z * 1.18, C]], { sides: 18 }));
  const at = (q, a, d) => [Math.cos(a) * q, Math.sin(a) * q, d];
  const spoke = (a, turnBy, z0, z1, r0, m) => {
    const p = at(r0, a, z0), q = at(b * 0.9, a + turnBy, z1), t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), s = unit(cross(t, [0, 0, 1])), u = cross(s, t), k = c.pos.length / 3;
    const ring = [[1, 0], [0, 1], [-1, 0]];
    for (const e of [p, q]) for (const [i, j] of ring) c.vert([0, 1, 2].map((v) => e[v] + (s[v] * i + u[v] * j) * thin), unit([0, 1, 2].map((v) => s[v] * i * 0.7 + u[v] * (j + 0.35))));
    c.quad(k, k + 1, k + 4, k + 3, m); c.quad(k + 1, k + 2, k + 5, k + 4, m);
  };
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU, e = i & 1 ? 1 : -1;
    spoke(a, e * 0.62, z * 0.62, z * 0.2, h, C);
    spoke(a + TAU / spokes / 2, e * 0.5, z * 0.05, z * 0.3, h * 1.2, MAT.steel);
  }
  for (const s of [0, Math.PI]) c.add(block(0, 0, 0, 0.062, 0.03, 0.016, C, { cut: 0.3, taper: [0.55, 1], along: 'x' }), matrix(pose([Math.cos(s + 0.5) * 0.045, Math.sin(s + 0.5) * 0.045, z * 1.08], turn((s + 0.5) * 57.296))));
  return tidy(t.add(sunny(tidy(c), 0.3))).done();
}

// ---- Cabin fittings -------------------------------------------------------

/** Bucket seat facing +x with rolled edges and pleats. Its foot stands at y = 0. */
export function pleatSeat(m, dark, { wide = 0.44, tall = 0.52, pleats = 6 } = {}) {
  const c = new Clay(), w = wide / 2;
  const slab = (len, thick, place) => {
    const g = new Clay(), sec = [];
    for (let i = 0; i <= pleats * 4; i++) { const t = i / (pleats * 4), z = mix(-w, w, t), e = Math.pow(Math.abs(t * 2 - 1), 5); sec.push([z, thick * (0.5 - 0.32 * e) + Math.abs(Math.sin(t * Math.PI * pleats)) * 0.012 * (1 - e)]); }
    sec.push([w, -thick * 0.5], [-w, -thick * 0.5]);
    const path = [], sz = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; path.push([mix(0, len, t), 0, 0]); sz.push(Math.pow(1 - Math.pow(Math.abs(t * 2 - 1), 6), 0.35) * 0.35 + 0.65); }
    g.add(moulding(path, [0, 1, 0], sec, m, { size: (t) => [0.9 + 0.1 * sz[Math.round(t * 8)], sz[Math.round(t * 8)]] }));
    for (let i = 1; i < pleats; i++) g.add(block(len / 2, thick * 0.5 - 0.003, mix(-w, w, i / pleats), len * 0.8, 0.006, 0.007, dark));
    c.add(g, matrix(place));
  };
  slab(0.46, 0.13, pose([-0.18, 0.14, 0], turn(6)));
  slab(tall, 0.11, pose([-0.17, 0.17, 0], turn(106)));
  c.add(block(0.04, 0.03, 0, 0.36, 0.06, wide * 0.8, MAT.under));
  return tidy(c).done();
}
/** Sloping shelf behind the seats, led from a front edge to a back edge, with bright or stitched strips. */
export function shelf([x0, y0], [x1, y1], w0, w1, m, strips, line) {
  const c = new Clay(), up = unit([-(y1 - y0) / (x1 - x0), 1, 0]);
  const v = [[x0, y0, w0], [x1, y1, w1], [x1, y1, -w1], [x0, y0, -w0]].map((p) => c.vert(p, up)); c.quad(...v, m);
  const u = [[x0, y0, w0], [x1, y1, w1], [x1, y1, -w1], [x0, y0, -w0]].map((p) => c.vert(shiftBy(p, up, -0.015), up.map((q) => -q))); c.quad(...u, MAT.under);
  for (let i = 0; i < strips; i++) { const t = (i + 0.5) / strips * 2 - 1; c.add(moulding([[x0, y0, w0 * t], [x1, y1, w1 * t]], up, bead(0.012, 0.007, 0.002, 3), line)); }
  return tidy(c);
}
/** Steering wheel in the plane x = 0, facing back, thin rim and three drilled spokes. */
export function helm(r, rim, m = MAT.wood) {
  const pts = Array.from({ length: 28 }, (_, i) => [0, Math.cos((i / 28) * TAU) * r, Math.sin((i / 28) * TAU) * r]);
  const c = moulding(pts, pts.map((p) => unit(p)), round(rim, 7), m, { closed: true });
  for (const a of [0.25, 0.5, 0.75]) { const t = a * TAU, d = [0, Math.cos(t), Math.sin(t)]; c.add(moulding([shiftBy([0.02, 0, 0], d, 0.02), shiftBy([0, 0, 0], d, r)], [-1, 0, 0], [[-0.01, -0.004], [0.01, -0.004], [0.01, 0.004], [-0.01, 0.004]], MAT.steel, {})); }
  c.add(rod([0.01, 0, 0], 0.036, 0.04, MAT.under, 'x', 14, MAT.steel)).add(rod([0.22, 0, 0], 0.016, 0.42, MAT.under, 'x', 7));
  return c;
}
/** Dashboard across the car with a rolled top and round dials, its face towards -x. */
export function dashboard(half, { face, pad, dials, cz = 0.32, bend = 0.09 }) {
  const c = new Clay(), path = [];
  for (let i = 0; i <= 10; i++) { const z = mix(-half, half, i / 10); path.push([-bend * (z / half) ** 2, 0, z]); }
  c.add(moulding(path, [0, 1, 0], [[0.0, -0.2], [0.03, 0.0], [0.045, 0.025, pad], [0.02, 0.05, pad], [-0.2, 0.045, pad], [-0.26, 0.0, pad], [-0.26, -0.2]].map(([a, b, q]) => [a, b, q ?? face]), face));
  for (const [dz, dy, r] of dials) for (const e of [1]) {
    const x = -0.035 - bend * ((cz + dz) / half) ** 2;
    c.add(lathe([[r * 1.18, 0, MAT.chrome], [r * 1.15, -0.014, MAT.chrome], [r * 0.95, -0.012, MAT.black], [0, -0.008, MAT.black]], { sides: 14, axis: 'x', at: [x, dy, (cz + dz) * e] }));
    c.add(block(x - 0.013, dy + r * 0.25, (cz + dz) * e, 0.004, r * 0.8, 0.008, MAT.ivory));
  }
  return c;
}

// ---- Bright bits ----------------------------------------------------------

/** Door handle: a bar held off the skin by two feet. Built along x at the origin, out is +z. */
export function handle(len = 0.13) {
  const c = moulding(even([[-len / 2, 0, 0], [-len / 2 + 0.02, 0, 0.022], [0, 0, 0.027], [len / 2 - 0.02, 0, 0.022], [len / 2, 0, 0]], 0.02), [0, 1, 0], bead(0.018, 0.016, 0.006), MAT.chrome, { size: (t) => 1.15 - 0.35 * Math.abs(t * 2 - 1) });
  return c.add(ball([len / 2, 0, 0.006], 0.014, MAT.chrome, 8));
}
/** Wiper parked along the foot of the glass: spindle, bent arm, blade. Points lie on the glass. */
export function wiper(foot, hold, blade, out) {
  const lift = (p, d) => shiftBy(p, out, d);
  return lump(ball(foot, 0.015, MAT.chrome, 8), wire([foot, lift(foot, 0.02), lift(hold, 0.026)], 0.0055, MAT.chrome, 5), moulding(blade.map((p) => lift(p, 0.014)), out, bead(0.011, 0.01, 0.005, 3), MAT.steel));
}
/** Little round lamp on a chrome foot, facing +x. */
export function bud(r, deep, glass, sides = 16) {
  return lathe([[0, -deep, MAT.under], [r * 1.0, -deep, MAT.chrome], [r * 1.18, -deep * 0.2, MAT.chrome], [r * 1.12, 0.006, MAT.chrome], [r * 0.96, 0.004, glass], [r * 0.8, r * 0.42, glass], [r * 0.42, r * 0.68, glass], [0, r * 0.76, glass]], { sides, axis: 'x' });
}
/** Upright round headlamp: bright ring, clear dome, and a lit bowl behind it. Faces +x. */
export function bigLamp(r, { deep = 0.1, ring = 0.13 } = {}) {
  const C = MAT.chrome, R = r * (1 + ring);
  const c = lathe([[0, -deep, MAT.under], [r * 0.95, -deep, MAT.steel], [R, -0.02, C], [R * 1.01, 0.004, C], [R * 0.98, 0.024, C], [r * 1.06, 0.034, C], [r, 0.024, C], [r * 0.97, 0.014, C]], { sides: 36, axis: 'x' });
  c.add(lathe([[r * 0.98, 0.014, MAT.lens], [r * 0.84, 0.026, MAT.lens], [r * 0.66, 0.034, MAT.lamp], [r * 0.34, 0.041, MAT.lamp], [0, 0.043, MAT.lamp]], { sides: 32, axis: 'x' }));
  return c;
}
/** A blank plate with a raised edge, facing +x. */
export function plate(w, h) {
  const c = block(0, 0, 0, 0.014, h, w, MAT.black, { cut: 0.1 });
  return c.add(block(0.006, 0, 0, 0.01, h - 0.02, w - 0.02, MAT.ivory, { cut: 0.1 }));
}
export { TAU, unit, cross, clamp, ramp, mix };
