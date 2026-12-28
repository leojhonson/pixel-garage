// Fittings: the bright and useful bits a coachbuilder bolts on. All sizes in metres.
import { matrix, pose, turn } from './math.js';
import { MAT } from './palette.js';
import { Clay, ball, block, lathe as turned, pipe, rod, tidy, weld } from './solids.js';

const TAU = Math.PI * 2;
export const lathe = (outline, o) => turned(outline, { soft: true, ...o });
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const at = (p, q = turn(), s = 1) => matrix(pose(p, q, s));
/** Soft maximum: two surfaces meet in an edge rounded over about k. */
export const meet = (a, b, k) => -weld(-a, -b, k);

/** Feel for the skin of a body field. Each call returns a point on the skin. */
export function feeler(field) {
  const along = (p, d, reach = 2.4) => {
    let t = 0, s = 0.02;
    const f = (u) => field(p[0] + d[0] * u, p[1] + d[1] * u, p[2] + d[2] * u);
    while (t < reach && f(t) > 0) t += s;
    let a = t - s, b = t;
    for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
    return [p[0] + d[0] * b, p[1] + d[1] * b, p[2] + d[2] * b];
  };
  return {
    along,
    side: (x, y) => along([x, y, 1.3], [0, 0, -1]),
    over: (x, z) => along([x, 1.7, z], [0, -1, 0]),
    front: (y, z) => along([2.6, y, z], [-1, 0, 0]),
    back: (y, z) => along([-2.6, y, z], [1, 0, 0]),
    normal: (p) => { const e = 0.008; return unit([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]); },
  };
}

/**
 * Draw a flat outline [out, across] along a path. `outs` says which way "out" is at each point
 * (default: level, to the right of travel). `size` may swell or thin the section on the way.
 */
export function sweep(path, section, m, { outs, size, closed = false, flat = false } = {}) {
  const c = new Clay(), n = path.length, k = section.length, rings = [];
  for (let i = 0; i < n; i++) {
    const a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    let o = outs ? outs[i] : unit(cross(d, [0, 1, 0]));
    const u = unit(cross(o, d));
    o = unit(cross(d, u));
    const s = size ? size(i / (n - 1)) : 1;
    rings.push(section.map(([p, q]) => [0, 1, 2].map((j) => path[i][j] + (o[j] * p + u[j] * q) * s)).concat([o, u]));
  }
  const area = section.reduce((t, p, i) => { const q = section[(i + 1) % k]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  const face = (j) => { const p = section[j], q = section[(j + 1) % k], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [((q[1] - p[1]) / l) * area, (-(q[0] - p[0]) / l) * area]; };
  const nn = (r, f) => unit([0, 1, 2].map((j) => r[k][j] * f[0] + r[k + 1][j] * f[1]));
  for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) for (let j = 0; j < k; j++) {
    const A = rings[i], B = rings[(i + 1) % n], f = face(j), g = face((j + k - 1) % k), h = face((j + 1) % k), J = (j + 1) % k;
    const fa = flat ? f : [f[0] + g[0], f[1] + g[1]], fb = flat ? f : [f[0] + h[0], f[1] + h[1]];
    const mm = Array.isArray(m) ? m[j] : m;
    c.quad(c.vert(A[j], nn(A, fa)), c.vert(B[j], nn(B, fa)), c.vert(B[J], nn(B, fb)), c.vert(A[J], nn(A, fb)), mm);
  }
  if (!closed) for (const [r, e] of [[rings[0], rings[1]], [rings[n - 1], rings[n - 2]]]) {
    const w = unit([0, 1, 2].map((j) => r[0][j] - e[0][j])), v = r.slice(0, k).map((p) => c.vert(p, w));
    for (let j = 2; j < k; j++) c.tri(v[0], v[j - 1], v[j], Array.isArray(m) ? m[0] : m);
  }
  return tidy(c);
}
export const oval = (a, b, n = 8) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * a, Math.sin((i / n) * TAU) * b]);
/** A bright strip lying on the skin through the given points. */
export function strip(feel, points, wide, proud, m, opt = {}) {
  return sweep(points, [[-0.012, -wide / 2], [proud * 0.5, -wide / 2], [proud, -wide / 6], [proud, wide / 6], [proud * 0.5, wide / 2], [-0.012, wide / 2]], m, { outs: points.map(feel.normal), ...opt });
}
/** Straight bar between two points that may thin towards its end. `face` is roughly where it looks. */
export function bar(a, b, w0, w1, t, m, face = [0, 0, 1]) {
  const c = new Clay(), d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = unit(cross(face, d)), o = unit(cross(d, u));
  const ring = (p, w) => [[-t / 2, -w / 2], [t * 0.2, -w / 2], [t / 2, -w * 0.25], [t / 2, w * 0.25], [t * 0.2, w / 2], [-t / 2, w / 2]].map(([x, y]) => [0, 1, 2].map((j) => p[j] + o[j] * x + u[j] * y));
  const A = ring(a, w0), B = ring(b, w1);
  for (let j = 0; j < 6; j++) {
    const J = (j + 1) % 6, n = unit(cross([0, 1, 2].map((q) => B[j][q] - A[j][q]), [0, 1, 2].map((q) => A[J][q] - A[j][q]))), mid = [0, 1, 2].map((q) => (A[j][q] + A[J][q]) / 2 - a[q]);
    const s = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0 ? -1 : 1, N = n.map((v) => v * s);
    c.quad(c.vert(A[j], N), c.vert(B[j], N), c.vert(B[J], N), c.vert(A[J], N), m);
  }
  return tidy(c);
}

// ---- Wheels: axle along z, bright face towards +z --------------------------
/** Tyre with a rounded shoulder, a flat tread with grooves and an open middle. */
export function tyre(r, wide, rim, sides = 30) {
  const z = wide / 2, h = r - rim, T = MAT.rubber, G = MAT.grille;
  return lathe([
    [rim * 0.96, -z * 0.86, T], [rim + h * 0.2, -z * 0.98, T], [rim + h * 0.55, -z, T], [rim + h * 0.85, -z * 0.92, T], [r - h * 0.03, -z * 0.72, T], [r, -z * 0.5, T],
    [r, -z * 0.2, G], [r - 0.006, -z * 0.16, G], [r, -z * 0.12, T], [r, z * 0.12, G], [r - 0.006, z * 0.16, G], [r, z * 0.2, T],
    [r, z * 0.5, T], [r - h * 0.03, z * 0.72, T], [rim + h * 0.85, z * 0.92, T], [rim + h * 0.55, z, T], [rim + h * 0.2, z * 0.98, T], [rim * 0.98, z * 0.86, T]], { sides });
}
/** What the back of a wheel shows once it hangs free: drum, ribs and axle stub. */
function drum(r, z) {
  const c = lathe([[0, -z - 0.05, MAT.steel], [0.035, -z - 0.05, MAT.steel], [0.04, -z, MAT.steel], [r * 0.4, -z - 0.012, MAT.gunmetal], [r * 0.78, -z, MAT.gunmetal], [r * 0.8, -z + 0.05, MAT.under]].reverse().map(([a, b], i, o) => [a, b, i < 2 ? MAT.gunmetal : MAT.steel]), { sides: 18 });
  for (let i = 0; i < c.nor.length; i++) c.nor[i] = -c.nor[i];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.add(rod([Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, -z - 0.012], 0.014, 0.024, MAT.steel, 'z', 6)); }
  return tidy(c);
}
/** Thin branching spokes over a brake disc with a coloured caliper. */
export function spokedWheel({ r = 0.36, wide = 0.25, rim = 0.268, n = 10, spoke = MAT.steel, lip = MAT.chrome, caliper = MAT.red } = {}) {
  const z = wide / 2, c = tyre(r, wide, rim);
  // Rim: bright lip, then a barrel that falls away into the dark.
  c.add(lathe([[0, -z * 0.7, MAT.grille], [rim, -z * 0.7, MAT.grille], [rim * 1.02, -z * 0.8, MAT.gunmetal], [rim * 1.02, z * 0.8, lip], [rim * 1.03, z * 0.93, lip], [rim * 0.99, z * 0.96, lip], [rim * 0.945, z * 0.86, MAT.gunmetal], [rim * 0.9, -z * 0.2, MAT.under], [rim * 0.88, -z * 0.55, MAT.grille], [0, -z * 0.55, MAT.grille]], { sides: 30 }));
  c.add(lathe([[0, -z * 0.3, MAT.gunmetal], [rim * 0.74, -z * 0.3, MAT.gunmetal], [rim * 0.74, z * 0.02, MAT.gunmetal], [rim * 0.4, z * 0.02, MAT.under], [rim * 0.36, z * 0.14, MAT.under], [0, z * 0.14, MAT.under]], { sides: 24 }));
  for (let i = 0; i < 5; i++) { const a = -0.62 + i * 0.25, q = rim * 0.68; c.add(block(0, 0, 0, 0.062, 0.062, 0.08, caliper, { cut: 0.2 }), at([Math.cos(a + Math.PI) * q, Math.sin(a + Math.PI) * -q, z * 0.16], turn((-a + Math.PI) * 57.3 * -1))); }
  c.add(drum(rim, z * 0.72));
  const hub = z * 0.66, edge = z * 0.84;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = TAU / n / 4, P = (q, t, h) => [Math.cos(t) * q, Math.sin(t) * q, h];
    c.add(bar(P(0.03, a, hub), P(rim * 0.48, a, hub * 1.06), 0.024, 0.021, 0.03, spoke));
    for (const s of [-1, 1]) c.add(bar(P(rim * 0.44, a, hub * 1.06), P(rim * 0.965, a + s * b, edge), 0.018, 0.015, 0.026, spoke));
  }
  c.add(lathe([[0.056, hub * 0.8, spoke], [0.054, hub * 1.1, spoke], [0.04, hub * 1.24, MAT.gunmetal], [0.03, hub * 1.24, MAT.chrome], [0.018, hub * 1.38, MAT.chrome], [0, hub * 1.42, MAT.chrome]], { sides: 12 }));
  return tidy(c).done();
}
/** Pressed steel wheel in body colour: slots round the edge, bright rim ring, domed hub cap. */
export function pressedWheel({ r = 0.35, wide = 0.2, rim = 0.235, paint = MAT.body } = {}) {
  const z = wide / 2, c = tyre(r, wide, rim, 30);
  c.add(lathe([[0, -z * 0.7, MAT.grille], [rim, -z * 0.7, MAT.grille], [rim * 1.02, z * 0.8, MAT.chrome], [rim * 1.045, z * 0.92, MAT.chrome], [rim * 1.0, z * 1.02, MAT.chrome], [rim * 0.93, z * 0.96, MAT.chrome], [rim * 0.88, z * 0.7, MAT.steel], [rim * 0.855, z * 0.36, MAT.under], [rim * 0.84, z * 0.3, paint],
    [rim * 0.8, z * 0.5, paint], [rim * 0.7, z * 0.66, paint], [rim * 0.6, z * 0.66, paint], [rim * 0.56, z * 0.6, MAT.under], [rim * 0.545, z * 0.6, MAT.chrome],
    [rim * 0.53, z * 0.82, MAT.chrome], [rim * 0.47, z * 0.98, MAT.chrome], [rim * 0.38, z * 1.06, MAT.chrome], [rim * 0.33, z * 1.07, paint], [rim * 0.2, z * 1.11, paint], [rim * 0.13, z * 1.13, MAT.chrome], [rim * 0.08, z * 1.2, MAT.chrome], [0, z * 1.22, MAT.chrome]], { sides: 30 }));
  c.add(drum(rim, z * 0.72));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 360;
    c.add(sweep([[rim * 0.715, -0.028, z * 0.67], [rim * 0.735, 0, z * 0.655], [rim * 0.715, 0.028, z * 0.67]], [[-0.004, -0.017], [0.006, -0.012], [0.006, 0.012], [-0.004, 0.017]], MAT.grille, { outs: [[0, 0, 1], [0, 0, 1], [0, 0, 1]] }), at([0, 0, 0], turn(a)));
  }
  return tidy(c).done();
}

// ---- Lamps, facing +x -------------------------------------------------------
/** Headlamp: bright rim, a silvered bowl with a bulb in it, clear glass with a fine edge. */
export function headlamp({ r = 0.15, deep = 0.16, ring = MAT.chrome, dome = 0.035, tall = 1, fat = 0.018, bowl = 0.075, bulb = 0.3, mid = MAT.chrome } = {}) {
  const h = r + fat, c = lathe([[0, -deep, MAT.under], [r * 0.8, -deep, MAT.under], [h * 0.98, -deep * 0.4, ring], [h * 1.02, -0.012, ring], [h * 1.02, 0.004, ring], [h * 0.98, 0.016, ring], [r + fat * 0.2, 0.021, ring], [r * 0.985, 0.014, ring], [r * 0.95, 0.0, MAT.under],
    [r * 0.87, -bowl * 0.24, MAT.lens], [r * 0.72, -bowl * 0.62, mid], [r * 0.5, -bowl * 0.9, MAT.lens], [r * bulb * 1.12, -bowl, MAT.lamp], [r * bulb, -bowl * 0.55, MAT.lamp], [r * bulb * 0.6, -bowl * 0.4, MAT.lamp], [0, -bowl * 0.34, MAT.lamp]], { sides: 26, axis: 'x' });
  c.add(lathe([[r * 0.98, 0.012, MAT.glass], [r * 0.86, dome * 0.62, MAT.glass], [r * 0.6, dome * 0.88, MAT.glass], [r * 0.3, dome, MAT.glass], [0, dome * 1.03, MAT.glass]], { sides: 26, axis: 'x' }));
  if (tall !== 1) for (let i = 0; i < c.pos.length; i += 3) { c.pos[i + 1] *= tall; c.nor[i + 1] /= tall; const l = Math.hypot(c.nor[i], c.nor[i + 1], c.nor[i + 2]); for (let j = 0; j < 3; j++) c.nor[i + j] /= l; }
  return tidy(c);
}
/** Little round lamp on a bright foot. */
export const button = (r, m, ring = MAT.chrome) => lathe([[0, -0.05, MAT.under], [r * 1.1, -0.05, ring], [r * 1.28, 0.0, ring], [r * 1.2, 0.014, ring], [r * 0.95, 0.018, m], [r * 0.7, 0.034, m], [0, 0.044, m]], { sides: 14, axis: 'x' });
/** Round tail lamp facing -x. */
export const tailButton = (r, m = MAT.red) => { const c = new Clay(); c.add(button(r, m), at([0, 0, 0], turn(0, 0, 180))); return c; };

// ---- Cabin -----------------------------------------------------------------
/** Leather bucket: real pleats across cushion and back, framed by a rolled edge. */
export function bucketSeat({ hide = MAT.tan, dark = MAT.leather, tall = 0.62, wide = 0.46, head = false } = {}) {
  const c = new Clay(), w = wide / 2, n = 5, inner = w - 0.055, s = (inner * 2) / n, R = s * 0.56;
  const lean = 0.27, up = (h, f = 0) => [-0.2 - h * lean + f, 0.1 + h, 0]; // a point on the backrest
  c.add(block(0.06, 0.0, 0, 0.46, 0.13, wide * 0.96, hide, { cut: 0.3 }));
  for (let i = 0; i < n; i++) {
    const z = -inner + s * (i + 0.5), e = 1 - Math.pow(Math.abs(z) / w, 2) * 0.12;
    c.add(pipe([[-0.17, 0.06, z], [0.05, 0.068, z], [0.24, 0.075, z], [0.292, 0.05, z], [0.305, 0, z]], R, hide, 8));
    c.add(pipe([up(0.02, 0.03), up(tall * 0.3, 0.035), up(tall * 0.7 * e, 0.035), up(tall * 0.92 * e, 0.02)].map((p) => [p[0], p[1], z]), R, hide, 8));
  }
  for (const e of [-1, 1]) c.add(pipe([[-0.18, 0.07, e * w * 0.9], [0.1, 0.095, e * w * 0.94], [0.26, 0.085, e * w * 0.88], [0.3, 0.02, e * w * 0.84]], 0.042, hide, 8));
  const arc = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, y = Math.pow(Math.sin(a), 0.5), p = up(tall * y, 0.03); arc.push([p[0], p[1], Math.cos(a) * w * 0.96 * (1 - 0.12 * y)]); }
  c.add(pipe(arc, 0.043, hide, 8));
  c.add(block(0, 0, 0, 0.09, tall * 0.94, wide * 0.9, dark, { cut: 0.3 }), at(up(tall * 0.48, -0.04), turn(Math.atan(lean) * 57.3)));
  if (head) c.add(block(0, 0, 0, 0.08, 0.14, 0.24, hide, { cut: 0.35 }), at(up(tall + 0.06, 0.0), turn(14)));
  return tidy(c).done();
}
/** Thin-rimmed steering wheel facing back along -x, with its column. */
export function thinWheel({ r = 0.19, rim = MAT.wood, spokes = 3, tube = 0.0135, column = 0.34 } = {}) {
  const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; pts.push([0, Math.cos(a) * r, Math.sin(a) * r]); }
  const c = pipe(pts, tube, rim, 7);
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU + (spokes === 3 ? Math.PI : Math.PI / 2); c.add(bar([0.02, 0, 0], [0, Math.cos(a) * r, Math.sin(a) * r], 0.026, 0.018, 0.012, MAT.chrome, [-1, 0, 0])); }
  c.add(rod([0.02, 0, 0], 0.036, 0.05, MAT.chrome, 'x', 12));
  c.add(rod([column / 2 + 0.03, 0, 0], 0.02, column, MAT.under, 'x', 8));
  return tidy(c).done();
}
/** Dashboard across the car: padded top, face board, a row of round dials looking back. */
export function dash({ x, y, half, top = MAT.under, board = MAT.wood, dials = [], deep = 0.2, high = 0.17, curve = 0.1 }) {
  const c = new Clay(), pts = [];
  for (let i = -8; i <= 8; i++) { const z = (i / 8) * half; pts.push([x + curve * (1 - (z / half) ** 2), y, z]); }
  const sec = [[0, -high], [0.012, -high * 0.2], [0, 0], [-0.03, 0.025], [-deep, 0.03], [-deep, -high]];
  c.add(sweep(pts, sec, [board, board, top, top, top, MAT.under], { outs: pts.map(() => [-1, 0, 0]) }));
  for (const [z, r, dy = 0] of dials) {
    const px = x + curve * (1 - (z / half) ** 2) - 0.012;
    c.add(lathe([[r * 1.2, -0.02, MAT.chrome], [r * 1.18, 0.012, MAT.chrome], [r, 0.014, MAT.black], [r * 0.3, 0.008, MAT.black], [0, 0.008, MAT.ivory]], { sides: 14, axis: 'x' }), at([px, y - high * 0.45 + dy, z], turn(0, 0, 180)));
    c.add(bar([px - 0.016, y - high * 0.45 + dy, z], [px - 0.016, y - high * 0.45 + dy + r * 0.8, z + r * 0.3], 0.012, 0.006, 0.006, MAT.ivory, [-1, 0, 0]));
  }
  return c;
}

/** Dark wheel well: a barrel from the skin inwards and a wall behind it. Drawn for the left side. */
export function archWell(feel, cx, cy, R, { inner = 0.5, floor = 0.215, shy = 0.012 } = {}) {
  const c = new Clay(), dip = Math.asin((cy - floor) / R), n = 20, arc = [];
  for (let i = 0; i <= n; i++) { const a = -dip + (i / n) * (Math.PI + 2 * dip), x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; arc.push([x, y, Math.max(inner + 0.08, feel.side(x, Math.max(floor, y))[2] - shy), [-Math.cos(a), -Math.sin(a), 0]]); }
  const mid = c.vert([cx, cy, inner], [0, 0, 1]);
  for (let i = 0; i < n; i++) {
    const p = arc[i], q = arc[i + 1], V = (v, z) => c.vert([v[0], v[1], z], v[3]);
    c.quad(V(p, inner), V(q, inner), V(q, q[2]), V(p, p[2]), MAT.grille);
    c.tri(mid, c.vert([p[0], p[1], inner], [0, 0, 1]), c.vert([q[0], q[1], inner], [0, 0, 1]), MAT.grille);
  }
  return tidy(c);
}

// ---- Outside ----------------------------------------------------------------
/** Wiper lying on the screen from a to b with its arm bent back to the spindle. */
export function wiper(feel, spindle, a, b) {
  const c = new Clay(), lift = (p, h) => { const n = feel.normal(p); return p.map((v, i) => v + n[i] * h); };
  const mid = a.map((v, i) => (v + b[i]) / 2);
  c.add(pipe([lift(a, 0.016), lift(feel.along([mid[0] + 0.5, mid[1] + 0.35, mid[2]], unit([-0.82, -0.57, 0])), 0.018), lift(b, 0.016)], 0.0085, MAT.under, 5));
  c.add(pipe([lift(spindle, 0.012), lift(mid, 0.032)], 0.009, MAT.chrome, 5));
  c.add(ball(lift(spindle, 0.01), 0.02, MAT.chrome, 8));
  return c;
}
/** Round door mirror on a slim foot. `p` is where the foot stands, on the car's left. */
export function mirror(p, { shell = MAT.chrome, r = 0.062, out = 0.1, up = 0.09, oval: o = 1.25 } = {}) {
  const c = new Clay(), q = [p[0] + 0.0, p[1] + up, p[2] + out];
  c.add(rod([p[0], p[1] + 0.006, p[2]], 0.026, 0.014, MAT.chrome, 'y', 10));
  c.add(pipe([p, [p[0], p[1] + up * 0.55, p[2] + out * 0.35], [q[0] + 0.01, q[1] - r * 0.6, q[2]]], 0.0105, MAT.chrome, 6));
  const head = lathe([[0, -0.012, MAT.mirrorglass], [r * 0.9, -0.012, MAT.chrome], [r, -0.004, shell], ...Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.4) / 8) * 1.5; return [r * Math.cos(a), 0.082 * Math.sin(a), shell]; }), [0, 0.082, shell]], { sides: 16, axis: 'x' });
  c.add(head, [1, 0, 0, q[0], 0, 1, 0, q[1], 0, 0, o, q[2]]);
  return c;
}
/** Lever handle on the skin at x, y: a bar on two feet. */
export function handle(feel, x, y, len = 0.15, m = MAT.chrome, fat = 0.013) {
  const pts = [], outs = [];
  for (let i = 0; i <= 6; i++) { const p = feel.side(x - len / 2 + (len * i) / 6, y), n = feel.normal(p), h = 0.026 * Math.min(1, Math.sin((i / 6) * Math.PI) * 1.8) - 0.004; pts.push(p.map((v, j) => v + n[j] * h)); outs.push(n); }
  return sweep(pts, oval(fat * 0.75, fat, 6), m, { outs });
}
/** Bent chrome bumper: a deep rolled blade along the given path, open at the back. */
export function blade(path, { high = 0.1, deep = 0.05, m = MAT.chrome, size } = {}) {
  const h = high / 2, d = deep;
  return sweep(path, [[-d * 0.5, -h * 0.7], [0, -h], [d * 0.7, -h * 0.62], [d, 0], [d * 0.7, h * 0.62], [0, h], [-d * 0.5, h * 0.7]], m, { size });
}
/** Level path round an end of the body at height y, a finger off the skin: for bumpers. `cx` is the point it bends round. */
export function around(feel, cx, y, stand, spread, dir = 1, n = 28) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n * 2 - 1, a = t * spread, d = [Math.cos(a) * dir, 0, Math.sin(a)], p = feel.along([cx + d[0] * 1.7, y, d[2] * 1.7], [-d[0], 0, -d[2]]);
    const q = feel.normal(p), l = Math.hypot(q[0], q[2]);
    return [p[0] + (q[0] / l) * stand, 0, p[2] + (q[2] / l) * stand];
  });
}
/** Upright bumper horn standing on the blade, leaning back at the top, facing +x. */
export function overrider({ high = 0.24, wide = 0.062, deep = 0.075, m = MAT.chrome } = {}) {
  const pts = [], n = 10;
  for (let i = 0; i <= n; i++) { const t = i / n, a = t * 2 - 1; pts.push([0.028 * (1 - a * a) - (t > 0.6 ? (t - 0.6) ** 2 * 0.22 : 0), (t - 0.42) * high, 0]); }
  return sweep(pts, oval(deep / 2, wide / 2, 10), m, { outs: pts.map(() => [1, 0, 0]), size: (t) => 0.52 + 0.48 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.06 + t * 0.92)), 0.45) });
}
export const tailpipe = (p, r = 0.03, len = 0.16, m = MAT.chrome) => lathe([[r * 0.7, len * 0.5, m], [r, len * 0.5, m], [r, -len * 0.5, m], [r * 0.78, -len * 0.52, MAT.grille], [r * 0.74, len * 0.1, MAT.grille], [0, len * 0.1, MAT.grille]], { sides: 12, axis: 'x', at: p });
