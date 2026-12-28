// ROSSO: a maroon grand tourer that is mostly bonnet. Long, low and light on its feet.
import { mix, pose, ramp, turn } from '../engine/math.js';
import { MAT } from '../engine/palette.js';
import { block, lathe, rod } from '../engine/solids.js';
import { bead, bucket, cabin, cover, dashboard, even, handle, helm, hull, join, kit, lip, local, lump, mirrored, moulding, moved, outline, plate, pleatSeat, reach, round, shelf, shiftBy, slope, trace, unit, views, well, wing, wiper, wire, wireWheel } from './_fittings.js';

const wheels = { front: 1.3, rear: -1.17, y: 0.33, r: 0.33, arch: 0.365, track: 0.68, wide: 0.15 };

// ---- Body -----------------------------------------------------------------
const lower = hull({
  p: 2.25,
  top: [[-2.2, 0.575], [-2.17, 0.625], [-2.05, 0.69], [-1.8, 0.75], [-1.4, 0.79], [-0.9, 0.81], [0.1, 0.825], [0.5, 0.805], [0.9, 0.755], [1.3, 0.685], [1.65, 0.615], [1.95, 0.555], [2.12, 0.518], [2.21, 0.48], [2.25, 0.44]],
  bottom: [[-2.2, 0.5], [-2.17, 0.45], [-2.05, 0.385], [-1.85, 0.32], [-1.55, 0.25], [-1.2, 0.2], [-0.6, 0.175], [1.2, 0.175], [1.7, 0.2], [2.0, 0.245], [2.15, 0.282], [2.22, 0.315], [2.25, 0.35]],
  half: [[-2.2, 0.2], [-2.17, 0.33], [-2.05, 0.46], [-1.8, 0.58], [-1.45, 0.69], [-1.1, 0.745], [-0.6, 0.74], [0.1, 0.745], [0.8, 0.77], [1.3, 0.775], [1.6, 0.725], [1.85, 0.635], [2.02, 0.54], [2.14, 0.43], [2.21, 0.32], [2.25, 0.2]],
});
const top = cabin({
  line: [[-2.15, 0.45], [-2.0, 0.64], [-1.75, 0.8], [-1.45, 0.965], [-1.1, 1.122], [-0.75, 1.214], [-0.45, 1.237], [-0.29, 1.217], [-0.16, 1.138], [0.24, 0.8], [0.46, 0.62]],
  half: [[-2.15, 0.12], [-1.8, 0.33], [-1.4, 0.49], [-0.9, 0.595], [-0.4, 0.625], [0.0, 0.625], [0.46, 0.58]],
  lean: 0.24, tuck: 0.5, belt: 0.82, bow: [0.5, 0.15, -0.5], keel: 0.02, crown: 0.12, round: 0.2, base: 0.5,
});
const front = wing({ y: [[-0.7, 0.5], [0.3, 0.53], [1.2, 0.53], [2.12, 0.42]], z: [[-0.7, 0.4], [0.2, 0.5], [1.0, 0.545], [1.5, 0.54], [2.12, 0.42]], ry: [[-0.7, 0.08], [0.0, 0.24], [0.6, 0.275], [1.1, 0.275], [1.45, 0.25], [1.75, 0.19], [2.0, 0.11], [2.12, 0.04]], rz: [[-0.7, 0.05], [0.0, 0.18], [0.8, 0.225], [1.3, 0.235], [1.7, 0.18], [2.0, 0.1], [2.12, 0.04]] });
const back = wing({ y: [[-2.12, 0.53], [-1.6, 0.52], [-1.1, 0.51], [0.4, 0.48]], z: [[-2.12, 0.33], [-1.7, 0.45], [-1.2, 0.54], [-0.5, 0.5], [0.4, 0.4]], ry: [[-2.12, 0.03], [-1.95, 0.11], [-1.6, 0.225], [-1.2, 0.31], [-0.8, 0.3], [-0.2, 0.22], [0.4, 0.08]], rz: [[-2.12, 0.03], [-1.8, 0.13], [-1.5, 0.19], [-1.15, 0.235], [-0.6, 0.2], [0.4, 0.05]] });
/** Power bulge: a long low ridge that narrows towards the mouth. */
const ridge = wing({ y: [[0.05, 0.75], [0.6, 0.755], [1.2, 0.68], [2.05, 0.44]], z: [[0.05, 0], [2.05, 0]], ry: [[0.05, 0.03], [0.3, 0.09], [0.8, 0.105], [1.4, 0.095], [2.05, 0.03]], rz: [[0.05, 0.16], [0.4, 0.23], [1.0, 0.2], [1.6, 0.13], [2.05, 0.06]] });
const solid = (x, y, z) => {
  let d = join(lower(x, y, z), top(x, y, z), 0.05 + 0.16 * ramp(-0.8, -1.5, x));
  d = join(d, front(x, y, z), 0.14);
  d = join(d, back(x, y, z), 0.17);
  if (x > 0) d = join(d, ridge(x, y, z), 0.035);
  return d;
};

// ---- Drawing board --------------------------------------------------------
const door = outline([[0.09, 0.275, 0.06], [0.1, 0.55, 0.3], [0.08, 0.812, 0.05], [0.0, 0.822, 0.04], [-0.15, 0.975, 0.1], [-0.31, 1.118, 0.06], [-0.5, 1.152, 0.2], [-0.735, 1.142, 0.03], [-0.755, 0.822, 0.2], [-0.8, 0.55, 0.3], [-0.77, 0.275, 0.1]]);
const pane = outline([[-0.045, 0.845, 0.02], [-0.17, 0.968, 0.1], [-0.315, 1.092, 0.05], [-0.5, 1.125, 0.2], [-0.708, 1.116, 0.02], [-0.725, 0.845, 0.02]]);
const quarter = outline([[-0.775, 0.845, 0.02], [-0.758, 1.113, 0.02], [-1.0, 1.072, 0.2], [-1.23, 0.978, 0.2], [-1.42, 0.86, 0.03], [-1.38, 0.838, 0.03]]);
const screen = outline([[0, 0.862, 0.2], [0.25, 0.862, 0.25], [0.43, 0.866, 0.2], [0.555, 0.876, 0.04], [0.505, 1.01, 0.2], [0.445, 1.128, 0.07], [0.25, 1.162, 0.25], [0, 1.167, 0.2]].map(([z, y, r]) => [y, z, r]), { mirror: true });
const rear = outline([[-0.93, 0, 0.2], [-0.94, 0.25, 0.2], [-0.965, 0.375, 0.06], [-1.25, 0.36, 0.2], [-1.5, 0.27, 0.09], [-1.55, 0.12, 0.2], [-1.555, 0, 0.2]], { mirror: true });
const bonnet = outline([[0.24, 0, 0.2], [0.23, 0.25, 0.2], [0.16, 0.5, 0.05], [0.8, 0.475, 0.4], [1.3, 0.42, 0.4], [1.75, 0.355, 0.3], [2.02, 0.28, 0.12], [2.085, 0.12, 0.15], [2.095, 0, 0.15]], { mirror: true });
const lid = outline([[-1.6, 0, 0.2], [-1.6, 0.2, 0.1], [-1.72, 0.29, 0.1], [-1.95, 0.26, 0.1], [-2.07, 0.16, 0.08], [-2.09, 0, 0.1]], { mirror: true });
const mouth = outline([[0.402, 0.35, 0.07], [0.462, 0.23, 0.2], [0.474, 0, 0.2], [0.462, -0.23, 0.2], [0.402, -0.35, 0.07], [0.34, -0.23, 0.2], [0.33, 0, 0.2], [0.34, 0.23, 0.2]]);
const eye = outline([[1.99, 0.47, 0.1], [1.985, 0.575, 0.12], [1.83, 0.66, 0.2], [1.6, 0.655, 0.16], [1.55, 0.58, 0.12], [1.62, 0.475, 0.2], [1.85, 0.435, 0.2]]);
const slats = outline([[0.5, 0.245, 0.03], [0.5, 0.4, 0.03], [0.86, 0.375, 0.03], [0.86, 0.235, 0.03]]);

/** Holes: wheel arches, the mouth, and the two lamp wells. */
const holes = (x, y, z) => {
  z = Math.abs(z);
  if (x > 1.95 && z < 0.4) return mouth.at(y, z);
  const o = Math.min(opening(x, y, z), Math.max(y - 0.25, z - 0.6, 0.5 - z, Math.abs(x) - 1.6, 0.84 - Math.abs(x + 0.02))); // and open strips under the car, beside the floor
  return x > 1.45 && z > 0.38 ? Math.min(o, Math.max(eye.at(x, z) + 0.006, 0.45 - y)) : o;
};
const opening = (x, y, z) => Math.max(Math.min(Math.hypot(x - wheels.front, y - wheels.y), Math.hypot(x - wheels.rear, y - wheels.y)) - wheels.arch, 0.42 - Math.abs(z));
const SEAM = 0.012;

function plan(x, y, z, own) {
  if (own === 'screen') { if (x < 0.4 && y > 0.84 && screen.at(y, z) < -0.012 * ramp(0.3, 0.42, z)) return MAT.glass; }
  else if (own === 'hatch') { if (z > 0.3 && y < 1.14 && quarter.at(x, y) < 0) return MAT.glass; if (z < 0.4 && rear.at(x, z) < 0) return MAT.glass; }
  else if (own?.startsWith('door')) { if (y > 0.83 && pane.at(x, y) < 0) return MAT.glass; if (door.at(x, y) > -SEAM) return MAT.seam; }
  else if (own === 'bonnet') { if (bonnet.at(x, z) > -SEAM * 1.35) return MAT.seam; if (x < 0.9 && slats.at(x, z) < 0) return MAT.grille; }
  else if (own === 'lid') { if (lid.at(x, z) > -SEAM * 1.35) return MAT.seam; }
  else if (own === 'floor') return MAT.under;
  else if (own?.startsWith('sill')) return y < 0.225 ? MAT.under : MAT.body;
  return MAT.body;
}

// ---- Bright work ----------------------------------------------------------
function finish({ list, graft, swap }) {
  const v = views(solid), k = kit(graft), C = MAT.chrome, B = MAT.body;
  for (const p of list) p.mesh.plan = (x, y, z) => plan(x, y, Math.abs(z), p.name);

  const frame = bead(0.022, 0.012, 0.012);
  k.pair('door', trace(solid, v.side, pane.line, frame, C, { up: 0.55 }));
  k.two('hatch', trace(solid, v.side, quarter.line, frame, C, { up: 0.55 }));
  k.add('hatch', trace(solid, v.above, rear.line, bead(0.022, 0.007, 0.012), C, { up: 0.55 }));
  k.add('screen', trace(solid, (y, z) => v.front(z, y), screen.line, bead(0.028, 0.014, 0.014), C, { up: 0.55 }));
  for (const at of [0.44, 0.13, -0.18]) {
    const g = (z, y) => v.front(z, y);
    const f = g(at, 0.865);
    k.add('screen', wiper(v.above(f[0] + 0.03, at), g(at - 0.13, 0.89), even([[at - 0.26, 0.892], [at + 0.02, 0.888]], 0.06).map((q) => g(...q)), slope(solid, g(at - 0.13, 0.9))));
  }
  k.add('screen', moved(block(0, 0, 0, 0.02, 0.045, 0.16, C, { cut: 0.4 }), pose([-0.21, 1.1, 0], turn(-8))));

  { const p = v.side(-0.66, 0.715), o = slope(solid, p); k.pair('door', moved(handle(0.13), pose(shiftBy(p, o, 0.002), turn(0, -8)))); }
  // Bonnet louvres: raised slats that open backwards
  for (let i = 0; i < 9; i++) { const x = 0.52 + i * 0.04, path = even([[x, 0.25], [x - 0.002, 0.392 - i * 0.0025]], 0.03).map((q) => v.above(...q)); k.two('bonnet', moulding(path, path.map((p) => slope(solid, p)), [[-0.012, -0.004], [0.012, -0.004], [0.012, 0.004], [-0.012, 0.015]], B)); }
  for (const [n, c] of [['wingF', wheels.front], ['wingR', wheels.rear]]) k.pair(n, lump(well(solid, c, wheels.y, wheels.arch + 0.004, 0.44), lip(solid, c, wheels.y, wheels.arch + 0.004, bead(0.016, 0.008, 0.012), B, 0.24)));

  // Amber lamps on a chrome plinth, under the covers
  { const path = even([[0.485, 0.452], [0.6, 0.462]], 0.02).map((q) => v.front(...q)), out = path.map((p) => slope(solid, p)), size = (t) => 0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3)));
    k.pair('wingF', lump(moulding(path, out, bead(0.06, 0.012), C, { size }), moulding(path.map((p, i) => shiftBy(p, out[i], 0.006)), out, bead(0.046, 0.022), MAT.amber, { size }))); }
  // Slim red lamps wrapped round the tail corners
  { const path = even([[0.2, 0.592], [0.36, 0.586]], 0.02).map((q) => v.rear(...q)), out = path.map((p) => slope(solid, p)), size = (t) => 0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3)));
    k.pair('tail', lump(moulding(path, out, bead(0.05, 0.012), C, { size }), moulding(path.map((p, i) => shiftBy(p, out[i], 0.006)), out, bead(0.036, 0.022), MAT.red, { size }))); }
  { const p = v.rear(0, 0.45); k.add('tailL', moved(plate(0.3, 0.075), pose([p[0] - 0.015, 0.45, 0], turn(-18, 0, 180)))); }
  // Lamp wells, and the mouth with its dark mesh behind a rolled lip
  k.pair('wingF', bucket(even(eye.line, 0.03, true).map((q) => v.above(...q)), unit([-0.62, -0.72, -0.12]), 0.05, MAT.gunmetal, MAT.steel));
  { const rim = even(mouth.line, 0.03, true).map(([y, z]) => v.front(z, y));
    k.add('nose', bucket(rim, [-1, 0, 0], 0.15, MAT.grille, MAT.grille));
    k.add('nose', moulding(rim, rim.map((p) => slope(solid, p)), bead(0.026, 0.008, 0.02), B, { closed: true }));
    for (let i = -7; i <= 7; i++) { const z = i * 0.04, h = 0.062 * Math.sqrt(1 - (z / 0.34) ** 2); k.add('nose', wire([[2.1, 0.402 - h, z], [2.1, 0.402 + h, z]], 0.004, MAT.gunmetal, 4)); } }
  k.pair('tail', lump(moulding([[-1.7, 0.255, 0.05], [-2.0, 0.3, 0.05], [-2.19, 0.345, 0.05]], [0, 1, 0], round(0.026, 10), C), moved(rod([0, 0, 0], 0.019, 0.01, MAT.grille, 'x', 10), pose([-2.19, 0.345, 0.05], turn(-13)))));
  k.add('hatch', shelf([-0.8, 0.74], [-1.52, 0.79], 0.52, 0.34, MAT.tan, 6, C));
  k.fit();

  const face = wireWheel(wheels.r, wheels.wide);
  for (const n of ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']) swap(n, face);

  // Covered lamp: bright rim, clear sloping glass, and the round lamp down in its well
  const mid = v.above(1.77, 0.555), up = slope(solid, mid, 0.05), pitch = (Math.asin(up[1]) * 180) / Math.PI, yaw = (Math.atan2(up[2], up[0]) * 180) / Math.PI;
  const at = pose(mid, turn(pitch, 0, -yaw)), bulb = pose([1.77, 0.525, 0.55], turn(24, 0, -8), 1.15);
  const inner = lathe([[0, -0.07, MAT.under], [0.08, -0.06, MAT.steel], [0.098, 0.0, C], [0.098, 0.016, C], [0.086, 0.018, C], [0.08, 0.012, MAT.lens], [0.062, 0.03, MAT.lamp], [0.03, 0.04, MAT.lamp], [0, 0.043, MAT.lamp]], { sides: 28, axis: 'x' });
  const glazed = lump(trace(solid, v.above, eye.line, bead(0.034, 0.016, 0.02), C, { gap: 0.025 }), cover(v.above, eye.line, solid, MAT.glass), moved(inner, bulb));
  swap('lampL', local(glazed, at), at);
  const twin = pose([mid[0], mid[1], -mid[2]], turn(pitch, 0, yaw));
  swap('lampR', local(mirrored(glazed), twin), twin);

  // Quarter bumpers: slim blades that start at an overrider by the mouth and run back along the wing
  const blade = (points, view, y, gap, width, tip) => {
    const path = even(points, 0.03).map((q) => view(...q)), out = path.map((p) => { const n = slope(solid, p); return unit([n[0], n[1] * 0.25, n[2]]); });
    return moulding(path.map((p, i) => shiftBy(p, out[i], gap)), out, [[-width, -0.02], [-width, 0.004], [-width * 0.55, 0.02], [0, 0.026], [width * 0.55, 0.02], [width, 0.004], [width, -0.02]], C, { size: (t) => { const e = Math.max(0, (t - (1 - tip)) / tip); return [1 - 0.7 * e * e, 1 - 0.5 * e * e]; } });
  };
  const guard = (p, o, h, s = 1) => moulding([[-0.5, -0.004], [-0.38, 0.026], [-0.1, 0.044], [0.2, 0.044], [0.42, 0.026], [0.5, -0.004]].map(([dy, dx]) => [p[0] + o[0] * dx, p[1] + dy * h, p[2] + o[2] * dx]), [o[0], 0, o[2]], [[-0.024, -0.045], [-0.027, 0], [-0.015, 0.016], [0.015, 0.016], [0.027, 0], [0.024, -0.045]], C, { size: (t) => [s * (0.7 + 0.4 * Math.sin(Math.PI * (0.1 + 0.8 * t))), 1] });
  const bf = pose([2.16, 0.4, 0]), br = pose([-2.13, 0.52, 0], turn(0, 0, 180)), arc = (a, b, n, y, sign) => Array.from({ length: n + 1 }, (_, i) => [mix(a, b, i / n), y]);
  const around = (sign) => (a, y) => reach(solid, [sign * (1.6 + Math.cos(a) * 1.2), y, Math.sin(a) * 1.2], [-sign * Math.cos(a), 0, -Math.sin(a)], 1.2, 0.01);
  const F = lump(), R = lump();
  const half = blade(arc(0.5, 1.45, 14, 0.4), around(1), 0.4, 0.028, 0.026, 0.35), p0 = around(1)(0.5, 0.4), o0 = unit([1, 0, 0.35]);
  half.add(guard([p0[0] + 0.03, 0.4, p0[2] + 0.0], o0, 0.2));
  F.add(half).add(mirrored(half));
  F.add(moulding(even([[2.2, 0.402, -p0[2]], [2.215, 0.402, 0], [2.2, 0.402, p0[2]]], 0.05), [0, 1, 0], round(0.011, 8), C)).add(moved(rod([0, 0, 0], 0.02, 0.022, C, 'x', 14), pose([2.222, 0.402, 0])));
  swap('bumperF', local(F, bf), bf);
  const tail = blade(arc(0.42, 1.3, 14, 0.525), around(-1), 0.525, 0.024, 0.024, 0.4), p1 = around(-1)(0.42, 0.525);
  tail.add(guard([p1[0] - 0.03, 0.52, p1[2]], unit([-1, 0, 0.35]), 0.15, 0.9));
  R.add(tail).add(mirrored(tail));
  R.add(wire([[p1[0] + 0.03, 0.52, -p1[2]], [-1.98, 0.52, -0.3], [-1.98, 0.52, 0.3], [p1[0] + 0.03, 0.52, p1[2]]], 0.02, MAT.under));
  swap('bumperR', local(R, br), br);

  // Inside: black pleated seats, black dash with a wooden wheel
  const seat = pleatSeat(MAT.tan, MAT.leather, { wide: 0.42, tall: 0.46 });
  for (const [n, e] of [['seatL', 1], ['seatR', -1]]) swap(n, seat, pose([-0.52, 0.26, e * 0.29], turn()));
  const wheelAt = pose([-0.17, 0.79, -0.28], turn(-22)), dash = moved(dashboard(0.43, { bend: 0.13, face: MAT.wood, pad: MAT.under, dials: [[-0.09, -0.04, 0.034], [0.05, -0.04, 0.034], [0.18, -0.045, 0.022], [0.25, -0.045, 0.022], [0.32, -0.045, 0.022]], cz: -0.28 }), pose([0.1, 0.72, 0]));
  dash.add(moved(helm(0.165, 0.011), wheelAt));
  swap('steering', local(dash, wheelAt), wheelAt);
}

export default {
  id: 'rosso', name: 'Rosso', about: 'A maroon tourer that is mostly bonnet. Long, low and light on its feet.', paint: 'maroon', trim: 'ivory', seat: MAT.under, rim: 'wire', engine: 'six',
  floor: 0.22, plan, bumpers: { y: 0.4, front: 2.16, rear: -2.13, half: 0.6, wrap: 0.4 }, wheels, lamps: { y: 0.6, z: 0.55, r: 0.12, tilt: 50, out: 10 },
  // The curves above make the solid body; these few only mark out the space it needs.
  top: [[-2.3, 0.6], [2.3, 0.6]], bottom: [[-2.3, 0.4], [2.3, 0.4]], half: [[-2.3, 0.3], [2.3, 0.3]], roof: { base: 0.5, line: [[-0.5, 0.6], [0.2, 0.6]], half: [[-0.5, 0.2], [0.2, 0.2]] }, lumps: [],
  shape: (d, x, y, z) => solid(x, y, z),
  lining: (n) => (/roof|screen|door|hatch/.test(n) ? MAT.cocoa : MAT.under),
  cuts: [
    ['waste', holes],
    ['floor', (x, y, z) => Math.max(y - 0.27, Math.abs(z) - 0.5, Math.abs(x) - 1.5)],
    ['doorL', (x, y, z) => Math.max(door.at(x, y), 0.3 - z)],
    ['doorR', (x, y, z) => Math.max(door.at(x, y), 0.3 + z)],
    ['bonnet', (x, y, z) => Math.max(bonnet.at(x, z), 0.475 - y)],
    ['lid', (x, y, z) => Math.max(lid.at(x, z), 0.5 - y)],
    ['screen', (x, y, z) => Math.max((-0.24 - x - 0.5 * z * z) * 0.7, x - 0.32, Math.min(screen.at(y, Math.abs(z)) - 0.022, Math.max(0.812 - y, y - 0.9, Math.abs(z) - 0.6, -0.02 - x)))],
    ['hatch', (x, y) => Math.max(0.822 - 0.04 * ramp(-1.2, -1.6, x) - y, x + 0.725 + 0.14 * ramp(1.12, 1.23, y), -1.585 - x)],
    ['roof', (x, y) => Math.max(0.84 - y, -1.1 - x, x - 0.4)],
    ['nose', (x, y, z) => Math.max(1.72 - x, Math.abs(z) - 0.4)],
    ['tailL', (x, y, z) => Math.max(x + 1.62, -z)],
    ['tailR', (x) => x + 1.62],
    ['sillL', (x, y, z) => Math.max(Math.abs(x + 0.02) - 0.82, y - 0.278, -z)],
    ['sillR', (x, y) => Math.max(Math.abs(x + 0.02) - 0.82, y - 0.278)],
    ['wingFL', (x, y, z) => Math.max(-0.2 - x, -z)],
    ['wingFR', (x) => -0.2 - x],
    ['wingRL', (x, y, z) => -z],
    ['wingRR', null],
  ],
  finish,
  setting: { paving: 'cobble', seed: 11, petals: ['#b33b6e', '#f6adb5'], props: [['pillar', [-1.8, -1.32], 1.55, 5], ['cypress', [-0.98, -1.72], 2.35, 31], ['urn', [2.12, 1.12], 0.8, 'rose', 13], ['tuft', [-2.2, 0.7], 16, 19]] },
};
