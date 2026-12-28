// Small maths kit. Transforms are 12-number arrays: three rows of (x, y, z, translation).
// Axes: +x is the car's nose, +y is up, +z is the side that faces away in the films. Its parts end in L.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const span = (a, b, v) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const ramp = (a, b, v) => smooth(span(a, b, v));
export const DEG = Math.PI / 180;

/** Repeatable random numbers. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Repeatable value noise in two dimensions, 0..1. */
export function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const h = (a, b) => {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return mix(mix(h(ix, iy), h(ix + 1, iy), fx), mix(h(ix, iy + 1), h(ix + 1, iy + 1), fx), fy);
}

// Quaternions, stored x y z w.
export function quat(ax, ay, az, angle) {
  const l = Math.hypot(ax, ay, az) || 1, s = Math.sin(angle / 2) / l;
  return [ax * s, ay * s, az * s, Math.cos(angle / 2)];
}
export function qmul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
/** Turn about z (pitch), then x (lean), then y (heading). Degrees. */
export function turn(pitch = 0, lean = 0, heading = 0) {
  return qmul(quat(0, 1, 0, heading * DEG), qmul(quat(1, 0, 0, lean * DEG), quat(0, 0, 1, pitch * DEG)));
}
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const f = d < 0 ? -1 : 1;
  d *= f;
  let p = 1 - t, q = t;
  if (d < 0.9995) {
    const w = Math.acos(d), s = Math.sin(w);
    p = Math.sin(p * w) / s;
    q = Math.sin(q * w) / s;
  }
  q *= f;
  const r = [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q];
  const l = Math.hypot(r[0], r[1], r[2], r[3]);
  return [r[0] / l, r[1] / l, r[2] / l, r[3] / l];
}

/** A pose is a place, a turn and one size. Poses are what the choreography blends. */
export const pose = (p = [0, 0, 0], q = [0, 0, 0, 1], s = 1) => ({ p, q, s });
export function qrot(q, v) {
  const [x, y, z, w] = q, [a, b, c] = v;
  const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a);
  return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx];
}
export function chain(a, b) {
  const v = qrot(a.q, b.p);
  return { p: [a.p[0] + v[0] * a.s, a.p[1] + v[1] * a.s, a.p[2] + v[2] * a.s], q: qmul(a.q, b.q), s: a.s * b.s };
}
export function undo(a) {
  const q = [-a.q[0], -a.q[1], -a.q[2], a.q[3]], s = 1 / a.s;
  const v = qrot(q, a.p);
  return { p: [-v[0] * s, -v[1] * s, -v[2] * s], q, s };
}
export function matrix(a) {
  const [x, y, z, w] = a.q, s = a.s, p = a.p;
  return [
    s * (1 - 2 * (y * y + z * z)), s * 2 * (x * y - z * w), s * 2 * (x * z + y * w), p[0],
    s * 2 * (x * y + z * w), s * (1 - 2 * (x * x + z * z)), s * 2 * (y * z - x * w), p[1],
    s * 2 * (x * z - y * w), s * 2 * (y * z + x * w), s * (1 - 2 * (x * x + y * y)), p[2],
  ];
}

/** Smooth curve through [x, y] points, sampled into a table so that it is cheap to read. */
export function curve(points, n = 400) {
  const a = points[0][0], b = points[points.length - 1][0];
  const m = points.length, d = [], t = new Array(m);
  for (let i = 0; i < m - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  t[0] = d[0];
  t[m - 1] = d[m - 2];
  // Slopes that never overshoot: a flat bonnet stays flat.
  for (let i = 1; i < m - 1; i++) t[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  const table = new Float64Array(n + 1);
  for (let k = 0, i = 0; k <= n; k++) {
    const x = a + ((b - a) * k) / n;
    while (i < m - 2 && x > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0], u = (x - points[i][0]) / h, u2 = u * u, u3 = u2 * u;
    table[k] = (2 * u3 - 3 * u2 + 1) * points[i][1] + (u3 - 2 * u2 + u) * h * t[i] + (3 * u2 - 2 * u3) * points[i + 1][1] + (u3 - u2) * h * t[i + 1];
  }
  const k = n / (b - a);
  return (x) => {
    const u = clamp((x - a) * k, 0, n), i = Math.min(n - 1, u | 0);
    return table[i] + (table[i + 1] - table[i]) * (u - i);
  };
}

/**
 * Move from pose a to pose b the way a hinge or a lead screw would: turn about one fixed axis while
 * sliding along it. Where no sensible axis exists (hardly any turn, or an axis far away) it slides.
 */
export function screw(a, b, t) {
  const s = mix(a.s, b.s, t), lin = [0, 1, 2].map((i) => mix(a.p[i], b.p[i], t));
  let d = qmul(b.q, [-a.q[0], -a.q[1], -a.q[2], a.q[3]]);
  if (d[3] < 0) d = d.map((v) => -v);
  const m = Math.hypot(d[0], d[1], d[2]), angle = 2 * Math.atan2(m, d[3]), q = slerp(a.q, b.q, t);
  if (angle < 0.3) return { p: lin, q, s };
  const u = [d[0] / m, d[1] / m, d[2] / m], v = [0, 1, 2].map((i) => b.p[i] - a.p[i]), along = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
  const f = v.map((c, i) => c - u[i] * along), k = 1 / (2 * Math.tan(angle / 2));
  const c = [f[0] / 2 + (u[1] * f[2] - u[2] * f[1]) * k, f[1] / 2 + (u[2] * f[0] - u[0] * f[2]) * k, f[2] / 2 + (u[0] * f[1] - u[1] * f[0]) * k];
  const w = ramp(0.3, 0.7, angle) * (1 - ramp(0.9, 1.7, Math.hypot(...c)));
  if (w <= 0) return { p: lin, q, s };
  const r = qrot(quat(...u, angle * t), c.map((x) => -x));
  return { p: lin.map((x, i) => mix(x, a.p[i] + c[i] + r[i] + u[i] * along * t, w)), q, s };
}
