// Coachwork: turns a few curves into a car body, cuts it into real panels, and makes the loose
// parts (wheels, lamps, bumpers, seats, engine) that belong with it.
import { curve, matrix, pose, turn, undo } from './math.js';
import { BACKED, MAT, PAINTED } from './palette.js';
import { Clay, block, carve, lathe, panels, pipe, rod, ball, skin, tidy, weld } from './solids.js';

/** Closed cross-section with soft shoulders: 2 is an ellipse, higher is boxier. */
const soft = (a, b, p) => Math.pow(Math.pow(Math.abs(a), p) + Math.pow(Math.abs(b), p), 1 / p) - 1;

/**
 * spec.top / spec.bottom / spec.half : side line, underside and half width along the car
 * spec.roof  : { line, half, from, to, base } the cabin that sits on it
 * spec.lumps : wings and haunches, [x, y, z, rx, ry, rz, weld width]
 * spec.wheels: { front, rear, y, r, arch }
 * spec.body  : (x, y, |z|) => distance; a car that brings its own sculpted body skips all of the above
 */
export function bodyField(spec) {
  if (spec.body) return (x, y, z) => spec.body(x, y, Math.abs(z));
  const top = curve(spec.top), bottom = curve(spec.bottom), half = curve(spec.half);
  const roof = curve(spec.roof.line), cab = curve(spec.roof.half);
  const x0 = spec.top[0][0], x1 = spec.top[spec.top.length - 1][0], sq = spec.square ?? 2.8;
  const w = spec.wheels;
  return (x, y, z) => {
    z = Math.abs(z);
    const out = Math.max(x0 - x, x - x1, 0);
    const t = top(x), b = bottom(x), hh = Math.max(0.03, (t - b) / 2), hw = Math.max(0.03, half(x));
    let d = soft(z / hw, (y - (t + b) / 2) / hh, sq) * Math.min(hh, hw) + out;
    for (const [cx, cy, cz, rx, ry, rz, k] of spec.lumps) {
      const e = (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz);
      d = weld(d, e, k ?? 0.14);
    }
    const r0 = spec.roof.line[0][0], r1 = spec.roof.line[spec.roof.line.length - 1][0];
    if (x > r0 - 0.3 && x < r1 + 0.3 && y > spec.roof.base - 0.4) {
      const rh = Math.max(0.03, roof(x) - spec.roof.base), rw = Math.max(0.05, cab(x));
      const c = soft(z / rw, (y - spec.roof.base) / rh, spec.roof.square ?? 2.5) * Math.min(rh, rw) + Math.max(r0 - x, x - r1, 0);
      d = weld(d, c, spec.roof.weld ?? 0.07);
    }
    for (const cx of [w.front, w.rear]) d = carve(d, Math.max(Math.hypot(x - cx, y - w.y) - w.arch, 0.44 - z), 0.02);
    if (spec.shape) d = spec.shape(d, x, y, z);
    return d;
  };
}

/** Which panel owns a point, and a lazily painted 1 cm colour grid for the sharp details. */
function paintPlan(cuts, paint) {
  const s = 0.01, nx = 520, ny = 170, nz = 110, grid = new Uint8Array(nx * ny * nz);
  const owner = (x, y, z) => { for (let i = 0; i < cuts.length; i++) if (!cuts[i][1] || cuts[i][1](x, y, z) < 0) return i; return -1; };
  return (x, y, z) => {
    const i = ((x + 2.6) / s) | 0, j = (y / s) | 0, k = (Math.abs(z) / s) | 0, o = i + nx * (j + ny * k);
    if (o < 0 || o >= grid.length) return MAT.body;
    let m = grid[o];
    if (!m) {
      const X = (i + 0.5) * s - 2.6, Y = (j + 0.5) * s, Z = (k + 0.5) * s;
      const own = owner(X, Y, Z);
      m = paint(X, Y, Z, cuts[own]?.[0]) ?? MAT.body;
      if (m === MAT.body && Z > 0.02 && (owner(X + s, Y, Z) !== own || owner(X, Y + s, Z) !== own || owner(X, Y, Z + s) !== own)) m = MAT.seam;
      grid[o] = ++m;
    }
    return m - 1;
  };
}

/**
 * Curves in, panels out. spec.cuts is an ordered list of [name, region]; a region is negative inside.
 * spec.plan(x, y, |z|, panel) paints the 1 cm grid. spec.lining(name) is the colour of a panel's inside.
 * spec.inlays, a list of [panel pattern, region(x, y, |z|, z), material], replaces the grid with exact curves.
 */
export function coachwork(spec, { cell = 0.04, thick = 0.032 } = {}) {
  const field = bodyField(spec);
  if (spec.inlays) return inlaid(spec, field, spec.cell ?? 0.03, spec.thick ?? 0.026);
  const hull = tidy(Object.assign(new Clay(), { ...skin(field, [-2.56, 0.04, -1.08], [2.56, 1.68, 1.08], cell, true), mat: [] }));
  const cut = panels(hull, spec.cuts, { thick, paint: PAINTED, back: BACKED });
  const plan = paintPlan(spec.cuts, spec.plan), out = {};
  for (const [name, clay] of Object.entries(cut)) if (clay.idx.length && name !== 'waste') out[name] = { ...clay.done(), plan, lining: spec.lining?.(name) ?? MAT.under };
  return { parts: out, field };
}

function inlaid(spec, field, c, thick) {
  const reach = [Math.ceil(2.5 / c) * c, Math.ceil(1.08 / c) * c];
  const hull = tidy(Object.assign(new Clay(), { ...skin(field, [-reach[0], 0.1, -reach[1]], [reach[0], 1.48, reach[1]], c, true), mat: [] }));
  const cut = panels(hull, spec.cuts, { thick, paint: MAT.body, back: (n) => spec.lining?.(n) ?? MAT.under, inlays: spec.inlays, seam: { width: spec.gap ?? 0.0065, m: MAT.seam, clear: MAT.glass } }), out = {};
  for (const [name, clay] of Object.entries(cut)) if (clay.idx.length) out[name] = clay.done();
  return { parts: out, field };
}

// ---- Loose parts ----------------------------------------------------------

/** Wheel with its bright face towards +z. The face is painted by angle and radius. */
export function wheel(r, wide, style) {
  const hole = r * (style === 'cap' ? 0.6 : 0.7), z = wide / 2;
  const c = lathe([[0, -z * 0.7, MAT.under], [hole, -z * 0.7, MAT.under], [hole, -z, MAT.rubber], [r * 0.93, -z, MAT.rubber], [r, -z * 0.6, MAT.rubber], [r, z * 0.6, MAT.rubber], [r * 0.93, z, MAT.rubber], [hole, z, MAT.chrome], [hole * 0.93, z * 0.72, PAINTED], [r * 0.2, z * (style === 'wire' ? 0.8 : 0.62), PAINTED], [r * 0.16, z * 1.05, MAT.chrome], [0, z * 1.12, MAT.chrome]], { sides: 18 });
  const n = { spoke: 10, wire: 18, disc: 8, cap: 0 }[style];
  const plan = (x, y) => {
    const q = Math.hypot(x, y) / hole, a = (Math.atan2(y, x) / Math.PI / 2 + 1) * n;
    if (style === 'cap') return q < 0.66 ? MAT.chrome : q < 0.74 ? MAT.under : MAT.steel;
    if (style === 'disc') return q < 0.52 ? MAT.body : q < 0.6 ? MAT.chrome : q > 0.7 && q < 0.86 && a % 1 < 0.45 ? MAT.under : MAT.chrome;
    if (style === 'wire') return q > 0.9 ? MAT.chrome : (a + q * 1.6) % 1 < 0.42 || (a - q * 1.6 + 9) % 1 < 0.3 ? MAT.chrome : MAT.under;
    return q > 0.88 || a % 1 < 0.42 - 0.1 * q ? MAT.steel : MAT.under;
  };
  return { ...tidy(c).done(), plan };
}

/** Round lamp facing +x. */
export function lamp(r, deep = 0.12, ring = MAT.chrome) {
  return tidy(lathe([[0, -deep, MAT.under], [r * 0.9, -deep, ring], [r * 1.12, 0, ring], [r * 1.12, 0.03, ring], [r * 0.86, 0.045, MAT.lamp], [r * 0.5, 0.075, MAT.lamp], [0, 0.085, MAT.lamp]], { sides: 14, axis: 'x' })).done();
}

/** Chrome bumper that wraps round the nose, centred on its own middle. */
export function bumper(wideHalf, wrap, r = 0.055, guards = 0.42) {
  const pts = [];
  for (let i = -6; i <= 6; i++) { const t = i / 6; pts.push([-wrap * Math.pow(Math.abs(t), 2.6), 0, wideHalf * Math.sin((t * Math.PI) / 2)]); }
  const c = pipe(pts, r, MAT.chrome, 6);
  if (guards) for (const s of [-1, 1]) c.add(block(0.05, 0.05, s * guards, 0.1, 0.26, 0.09, MAT.chrome, { cut: 0.3 }));
  return tidy(c).done();
}

export function seat(m) {
  const c = new Clay();
  c.add(block(0.08, 0.1, 0, 0.5, 0.16, 0.44, m, { cut: 0.3 }));
  c.add(block(0, 0, 0, 0.15, 0.62, 0.42, m, { cut: 0.35 }), matrix(pose([-0.2, 0.42, 0], turn(14))));
  for (const z of [-0.1, 0, 0.1]) c.add(block(0, 0, 0, 0.03, 0.5, 0.03, MAT.cocoa), matrix(pose([-0.115, 0.44, z], turn(14))));
  return tidy(c).done();
}

export function steering(m = MAT.wood) {
  const pts = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; pts.push([0, Math.cos(a) * 0.2, Math.sin(a) * 0.2]); }
  const c = pipe(pts, 0.028, m, 6);
  for (let i = 0; i < 3; i++) c.add(block(0, 0.1, 0, 0.03, 0.18, 0.04, MAT.chrome), matrix(pose([0, 0, 0], turn(0, i * 120 + 60))));
  c.add(ball([0.02, 0, 0], 0.055, MAT.chrome, 8));
  return tidy(c).done();
}

/** Engine about 0.8 long. 'six' is a tall row of cylinders, 'flat' lies low with a round fan. */
export function engine(kind) {
  const c = new Clay();
  if (kind === 'six') {
    c.add(block(0, -0.06, 0, 0.8, 0.34, 0.3, MAT.steel));
    c.add(block(0, 0.17, 0, 0.78, 0.14, 0.24, MAT.chrome, { cut: 0.3 }));
    for (let i = 0; i < 6; i++) {
      const x = -0.31 + i * 0.125;
      c.add(rod([x, 0.255, 0], 0.03, 0.06, MAT.brass, 'y', 7));
      c.add(pipe([[x, 0.06, 0.13], [x, 0.05, 0.22], [x * 0.7, -0.12, 0.25]], 0.026, i % 2 ? MAT.steel : MAT.brass, 5));
    }
  } else {
    c.add(block(0, -0.05, 0, 0.5, 0.24, 0.8, MAT.under));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.add(block(0, -0.05, s * (0.16 + i * 0.075), 0.56 - i * 0.02, 0.28, 0.035, MAT.steel));
    c.add(rod([-0.2, 0.16, 0], 0.2, 0.12, MAT.under, 'x', 14, MAT.steel));
    c.add(rod([-0.27, 0.16, 0], 0.07, 0.06, MAT.brass, 'x', 9));
    for (const s of [-1, 1]) { c.add(rod([0.05, 0.2, s * 0.26], 0.075, 0.12, MAT.chrome, 'y', 9)); c.add(rod([0.05, 0.09, s * 0.26], 0.045, 0.12, MAT.brass, 'y', 7)); }
  }
  c.add(rod([kind === 'six' ? 0.45 : 0, -0.03, 0], 0.16, 0.03, MAT.grille, 'x', 12, MAT.steel));
  return tidy(c).done();
}
export function radiator() {
  const c = block(0, 0, 0, 0.1, 0.42, 0.6, MAT.grille, { cut: 0.1 });
  c.add(block(0, 0.22, 0, 0.13, 0.06, 0.62, MAT.steel));
  c.add(rod([-0.07, 0, 0], 0.17, 0.02, MAT.steel, 'x', 12));
  for (let i = 0; i < 5; i++) c.add(block(0.055, 0, -0.24 + i * 0.12, 0.02, 0.36, 0.03, MAT.steel));
  return tidy(c).done();
}
/** Silencer and tail pipes along x. */
export function exhaust(twin = true) {
  const c = rod([0, 0, 0], 0.085, 0.46, MAT.steel, 'x', 10, MAT.under);
  for (const z of twin ? [-0.045, 0.045] : [0]) c.add(pipe([[-0.2, 0, z], [-0.34, -0.02, z], [-0.5, -0.02, z]], 0.034, MAT.chrome, 6));
  c.add(pipe([[0.2, 0, 0], [0.42, 0.02, 0.03], [0.56, 0.06, 0.05]], 0.034, MAT.brass, 6));
  return tidy(c).done();
}

/** The whole car as a list of parts: { name, mesh, home, off, roll, inside }. Home is where it sits on the car. */
export function assemble(spec) {
  const { parts, field } = coachwork(spec), list = [], w = spec.wheels, sides = [['L', 1], ['R', -1]];
  const put = (name, mesh, home, extra) => list.push({ name, mesh, home, ...extra });
  const nose = (y, z) => { let x = 2.5; while (field(x, y, z) > 0 && x > 0) x -= 0.005; return x; };
  for (const [name, mesh] of Object.entries(parts)) { const c = middle(mesh); put(name, mesh, pose(c), { off: c }); }
  const face = wheel(w.r, w.wide ?? 0.24, spec.rim);
  for (const [n, x] of [['wheelF', w.front], ['wheelR', w.rear]]) for (const [k, e] of sides) put(n + k, face, pose([x, w.y, e * (w.track ?? 0.73)], turn(0, 0, e > 0 ? 0 : 180)), { roll: e });
  const l = spec.lamps, lx = nose(l.y, l.z) - 0.02, lampMesh = lamp(l.r);
  for (const [k, e] of sides) put('lamp' + k, lampMesh, pose([lx, l.y, e * l.z], turn(l.tilt, 0, -e * l.out)));
  const b = spec.bumpers;
  if (b) { const m = bumper(b.half, b.wrap); put('bumperF', m, pose([b.front, b.y, 0])); put('bumperR', m, pose([b.rear, b.y, 0], turn(0, 0, 180))); }
  const st = seat(spec.seat);
  for (const [k, e] of sides) put('seat' + k, st, pose([-0.32, 0.34, e * 0.32], turn(), 0.9), { inside: true });
  put('steering', steering(), pose([0.3, 0.76, 0.32], turn(-24), 0.75), { inside: true });
  // Each car may fit its own pieces: merge clay into a panel with graft(), replace a loose part, or add one.
  const graft = (name, clay, M) => { const q = list.find((v) => v.name === name), o = q.off ? null : undo(q.home); const all = new Clay(); all.add(q.mesh).add(o ? new Clay().add(clay, M).add(new Clay()) : clay, o ? matrix(o) : M); q.mesh = { ...tidy(all).done(), plan: q.mesh.plan, lining: q.mesh.lining }; };
  const swap = (name, mesh, home) => { const q = list.find((v) => v.name === name); q.mesh = mesh; if (home) q.home = home; };
  spec.finish?.({ list, field, nose, put, graft, swap, sides });
  return list;
}
const middle = (m) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < m.pos.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], m.pos[i]); hi[k] = Math.max(hi[k], m.pos[i]); } return lo.map((v, k) => (v + hi[k]) / 2); };
