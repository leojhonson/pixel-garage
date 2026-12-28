// CREMA: a small round coupe in warm cream. Short, tall and smooth like a pebble, engine in the tail.
import { mix, pose, ramp, turn } from '../engine/math.js';
import { MAT } from '../engine/palette.js';
import { ball, block, rod, tidy } from '../engine/solids.js';
import { bead, bigLamp, bucket, both, bud, cabin, capWheel, dashboard, even, handle, helm, hull, join, kit, local, lump, mirrored, moulding, moved, outline, plate, pleatSeat, reach, round, shelf, shiftBy, slope, sunny, trace, lip, unit, views, well, wing, wiper, wire } from './_fittings.js';

const wheels = { front: 1.06, rear: -0.93, y: 0.325, r: 0.325, arch: 0.372, track: 0.665, wide: 0.17 };
const lamps = { y: 0.675, z: 0.555, r: 0.122, tilt: 14, out: 5 };

// ---- Body -----------------------------------------------------------------
const lower = hull({
  p: 2.35,
  top: [[-1.74, 0.5], [-1.72, 0.58], [-1.66, 0.67], [-1.5, 0.79], [-1.25, 0.87], [-0.8, 0.9], [0.5, 0.9], [0.8, 0.855], [1.1, 0.775], [1.35, 0.68], [1.55, 0.585], [1.66, 0.515], [1.72, 0.46], [1.74, 0.41]],
  bottom: [[-1.74, 0.42], [-1.7, 0.35], [-1.6, 0.29], [-1.3, 0.22], [-0.8, 0.185], [0.9, 0.18], [1.35, 0.2], [1.6, 0.255], [1.7, 0.315], [1.74, 0.37]],
  half: [[-1.74, 0.3], [-1.71, 0.42], [-1.62, 0.56], [-1.45, 0.67], [-1.15, 0.755], [-0.8, 0.775], [-0.3, 0.755], [0.3, 0.755], [0.9, 0.775], [1.2, 0.755], [1.42, 0.69], [1.58, 0.575], [1.68, 0.44], [1.725, 0.3], [1.74, 0.18]],
});
const top = cabin({
  line: [[-1.72, 0.4], [-1.6, 0.68], [-1.4, 0.87], [-1.15, 1.055], [-0.85, 1.225], [-0.55, 1.33], [-0.25, 1.37], [-0.05, 1.35], [0.1, 1.26], [0.52, 0.86], [0.72, 0.6]],
  half: [[-1.72, 0.2], [-1.45, 0.4], [-1.1, 0.59], [-0.7, 0.68], [-0.3, 0.705], [0.1, 0.7], [0.45, 0.67], [0.72, 0.6]],
  lean: 0.17, tuck: 0.3, belt: 0.88, bow: [0.36, 0.2, -0.3], keel: 0.05, crown: 0.12, round: 0.3, base: 0.55,
});
const front = wing({ y: [[-0.5, 0.5], [0.6, 0.56], [1.1, 0.55], [1.62, 0.5]], z: [[-0.5, 0.4], [0.2, 0.5], [0.8, 0.545], [1.3, 0.555], [1.62, 0.53]], ry: [[-0.5, 0.1], [0.0, 0.24], [0.35, 0.3], [0.75, 0.315], [1.1, 0.305], [1.35, 0.27], [1.52, 0.2], [1.62, 0.08]], rz: [[-0.5, 0.05], [0.0, 0.18], [0.8, 0.235], [1.2, 0.225], [1.45, 0.17], [1.62, 0.05]] });
const back = wing({ y: [[-1.7, 0.52], [-1.0, 0.55], [0.5, 0.5]], z: [[-1.7, 0.46], [-1.3, 0.535], [-0.9, 0.565], [-0.1, 0.5], [0.5, 0.4]], ry: [[-1.7, 0.08], [-1.58, 0.18], [-1.3, 0.275], [-0.95, 0.32], [-0.5, 0.3], [0, 0.22], [0.5, 0.1]], rz: [[-1.7, 0.05], [-1.5, 0.17], [-1.2, 0.225], [-0.9, 0.235], [0, 0.18], [0.5, 0.05]] });
const la = (lamps.tilt * Math.PI) / 180, lx = 1.535; // lamp pods: short tubes that the wings grow into
const pod = (x, y, z) => { const a = (x - lx) * Math.cos(la) + (y - lamps.y) * Math.sin(la), r = Math.hypot((y - lamps.y) * Math.cos(la) - (x - lx) * Math.sin(la), z - lamps.z - (x - lx) * 0.03); return both(r - lamps.r * 1.18 + Math.max(0, -a) * 0.12, Math.max(a, -a - 0.4), 0.03); };
const solid = (x, y, z) => {
  let d = join(lower(x, y, z), top(x, y, z), 0.08 + 0.2 * ramp(-0.7, -1.3, x));
  d = join(d, front(x, y, z), 0.17);
  d = join(d, back(x, y, z), 0.2);
  if (x > 0.9) {
    d = join(d, pod(x, y, z), 0.09);
    // Nothing stands in front of the lamp glass.
    const a = (x - lx) * Math.cos(la) + (y - lamps.y) * Math.sin(la), r = Math.hypot((y - lamps.y) * Math.cos(la) - (x - lx) * Math.sin(la), z - lamps.z - (x - lx) * 0.03);
    d = both(d, -Math.max(r - lamps.r * 1.24 - Math.max(0, a) * 0.5, -a - 0.004), 0.03);
  }
  return d;
};
/** The hidden strips under the car between floor and flanks are left open. */
const belly = (x, y, z) => Math.max(y - 0.262, Math.abs(z) - 0.7, 0.52 - Math.abs(z), Math.abs(x) - 1.4, 0.66 - Math.abs(x - 0.06));
/** How far a point is from a lamp's axis, and how far in front of its glass. */
const aim = (x, y, z) => [(x - lx) * Math.cos(la) + (y - lamps.y) * Math.sin(la), Math.hypot((y - lamps.y) * Math.cos(la) - (x - lx) * Math.sin(la), Math.abs(z) - lamps.z - (x - lx) * 0.03)];
const holes = (x, y, z) => { const o = Math.min(opening(x, y, z), belly(x, y, z)); if (x < 1.3) return o; const [a, r] = aim(x, y, z); return Math.min(o, Math.max(r - lamps.r * 1.07, -a - 0.1)); };
const opening = (x, y, z) => Math.max(Math.min(Math.hypot(x - wheels.front, y - wheels.y), Math.hypot(x - wheels.rear, y - wheels.y)) - wheels.arch, 0.4 - Math.abs(z));

// ---- Drawing board: outlines from the side (x, y) and from above (x, z) ----
const door = outline([[0.52, 0.285, 0.05], [0.515, 0.6, 0.3], [0.5, 0.855, 0.05], [0.35, 0.872, 0.05], [0.185, 1.055, 0.2], [0.02, 1.235, 0.12], [-0.17, 1.275, 0.2], [-0.395, 1.262, 0.04], [-0.4, 0.86, 0.3], [-0.415, 0.5, 0.3], [-0.39, 0.285, 0.08]]);
const pane = outline([[0.3, 0.9, 0.03], [0.148, 1.055, 0.2], [0.0, 1.205, 0.1], [-0.17, 1.243, 0.2], [-0.365, 1.233, 0.03], [-0.368, 0.9, 0.02]]);
const quarter = outline([[-0.44, 0.9, 0.02], [-0.44, 1.23, 0.03], [-0.6, 1.2, 0.2], [-0.8, 1.095, 0.2], [-0.965, 0.955, 0.06], [-0.955, 0.9, 0.03]]);
const screen = outline([[0, 0.905, 0.2], [0.25, 0.905, 0.25], [0.43, 0.91, 0.2], [0.535, 0.93, 0.06], [0.49, 1.09, 0.25], [0.42, 1.235, 0.1], [0.25, 1.283, 0.25], [0, 1.29, 0.2]].map(([z, y, r]) => [y, z, r]), { mirror: true });
const rear = outline([[-0.64, 0, 0.2], [-0.645, 0.22, 0.2], [-0.67, 0.375, 0.08], [-0.86, 0.4, 0.2], [-1.0, 0.36, 0.09], [-1.035, 0.2, 0.2], [-1.04, 0, 0.2]], { mirror: true });
const bonnet = outline([[0.56, 0, 0.2], [0.555, 0.25, 0.2], [0.52, 0.485, 0.07], [0.85, 0.475, 0.3], [1.15, 0.41, 0.3], [1.42, 0.3, 0.25], [1.565, 0.17, 0.15], [1.6, 0, 0.2]], { mirror: true });
const lid = outline([[-1.12, 0, 0.2], [-1.13, 0.3, 0.1], [-1.3, 0.345, 0.2], [-1.5, 0.31, 0.2], [-1.625, 0.2, 0.12], [-1.645, 0, 0.2]], { mirror: true });
const vent = outline([[-1.17, 0, 0.1], [-1.17, 0.155, 0.03], [-1.42, 0.125, 0.04], [-1.42, 0, 0.1]], { mirror: true });

const belt = (x) => 0.872 + 0.05 * ramp(-0.8, -1.15, x);
const pillarFront = (y) => 0.43 - (y - 0.87) * 0.98 ;
const pillarRear = (y) => -0.385 - 0.18 * ramp(1.24, 1.36, y);
const SEAM = 0.013;

function plan(x, y, z, own) {
  if (own === 'screen') { if (x < 0.62 && y > 0.88) { if (screen.at(y, z) < -0.021 * ramp(0.3, 0.42, z)) return MAT.glass; } }
  else if (own === 'hatch') { if (z > 0.3 && y < 1.26 && quarter.at(x, y) < 0) return MAT.glass; if (z < 0.42 && rear.at(x, z) < 0) return MAT.glass; }
  else if (own?.startsWith('door')) { if (y > 0.88 && pane.at(x, y) < 0) return MAT.glass; if (door.at(x, y) > -SEAM) return MAT.seam; }
  else if (own === 'bonnet') { if (bonnet.at(x, z) > -SEAM * 1.35) return MAT.seam; }
  else if (own === 'lid') { if (lid.at(x, z) > -SEAM * 1.35) return MAT.seam; if (vent.at(x, z) < 0) return MAT.grille; }
  else if (own?.startsWith('wing')) {
    if (x > 1.3 && Math.hypot(Math.max(0, Math.abs(z - 0.415) - 0.055), y - 0.505) < 0.026) return MAT.grille;
  } else if (own?.startsWith('sill')) { if (y < 0.235) return MAT.under; }
  else if (own === 'floor') return MAT.under;
  return MAT.body;
}

// ---- Bright work ----------------------------------------------------------
function finish({ list, field, graft, swap }) {
  const v = views(solid), k = kit(graft), C = MAT.chrome, B = MAT.body;
  for (const p of list) p.mesh.plan = (x, y, z) => plan(x, y, Math.abs(z), p.name);

  // Window frames and rubber
  const frame = bead(0.026, 0.013, 0.012);
  k.pair('door', trace(solid, v.side, pane.line, frame, C, { up: 0.55 }));
  k.pair('door', sunny(moulding(even([[0.085, 0.9], [0.075, 1.13]], 0.05).map((q) => v.side(...q)), [0, 0, 1], bead(0.016, 0.012), C)));
  k.two('hatch', trace(solid, v.side, quarter.line, frame, C, { up: 0.55 }));
  k.add('hatch', trace(solid, v.above, rear.line, bead(0.026, 0.008, 0.012), C, { up: 0.55 }));
  k.add('screen', trace(solid, (y, z) => v.front(z, y), screen.line, bead(0.034, 0.016, 0.014), C, { up: 0.55 }));
  for (const s of [1, -1]) {
    const g = (z, y) => v.front(z, y), at = s > 0 ? 0.36 : -0.06;
    const f = g(at, 0.915);
    k.add('screen', wiper(v.above(f[0] + 0.03, at), g(at - 0.14, 0.94), even([[at - 0.29, 0.944], [at + 0.01, 0.936]], 0.06).map((q) => g(...q)), slope(solid, g(at - 0.14, 0.95))));
  }
  // Mirror inside the glass, and one on the driver's wing
  k.add('screen', lump(moved(block(0, 0, 0, 0.02, 0.05, 0.16, C, { cut: 0.4 }), pose([-0.0, 1.2, 0], turn(-8)))));
  { const p = v.side(0.62, 0.83); k.add('wingFR', mirrored(lump(wire([shiftBy(p, [0, 0, 1], -0.02), [p[0], p[1] + 0.05, p[2] + 0.02]], 0.008, C), moved(rod([0, 0, 0], 0.045, 0.03, C, 'x', 16), pose([p[0], p[1] + 0.09, p[2] + 0.03], turn(0, 0, 0)))))); }

  // Doors
  { const p = v.side(-0.3, 0.735), o = slope(solid, p); k.pair('door', moved(handle(0.14), pose(shiftBy(p, o, 0.002), turn(0, -8)))); }
  // Bonnet handle strip, widening towards the nose
  { const path = even([[0.98, 0], [1.46, 0]], 0.03).map((q) => v.above(...q)); k.add('bonnet', moulding(path, path.map((p) => slope(solid, p)), bead(0.05, 0.022, 0.01), C, { size: (t) => [0.35 + 0.65 * t * t, 0.45 + 0.75 * t] })); const e = v.above(1.465, 0); k.add('bonnet', moved(ball([0, 0, 0], 0.024, C, 12), pose(shiftBy(e, slope(solid, e), 0.006)))); }
  // Engine lid grille
  for (let i = -4; i <= 4; i++) { const z = i * 0.03, path = even([[-1.18, z], [-1.41, z * 0.86]], 0.04).map((q) => v.above(...q)); k.add('lid', moulding(path, path.map((p) => slope(solid, p)), bead(0.013, 0.014, 0.004, 3), C)); }
  k.add('lid', trace(solid, v.above, vent.line, bead(0.018, 0.012), C));
  // Sill strips
  { const path = even([[-0.52, 0.262], [0.64, 0.262]], 0.05).map((q) => v.side(...q)); k.pair('sill', moulding(path, path.map((p) => slope(solid, p)), bead(0.034, 0.02), C, { size: (t) => Math.min(1, 0.4 + 8 * Math.min(t, 1 - t)) })); }
  // Wheel wells and their rolled lips
  for (const [n, c] of [['wingF', wheels.front], ['wingR', wheels.rear]]) k.pair(n, lump(well(solid, c, wheels.y, wheels.arch + 0.004, 0.42), lip(solid, c, wheels.y, wheels.arch + 0.004, bead(0.022, 0.011, 0.012), B, 0.24)));
  // Horn grilles
  for (let i = 0; i < 3; i++) { const y = 0.489 + i * 0.016, path = even([[0.35, y], [0.48, y]], 0.03).map((q) => v.front(...q)); k.pair('wingF', moulding(path, path.map((p) => slope(solid, p)), bead(0.009, 0.012, 0.004, 3), C)); }
  // Little amber lamps
  { const p = v.front(0.565, 0.503), o = slope(solid, p); k.pair('wingF', moved(bud(0.034, 0.04, MAT.amber), pose(shiftBy(p, o, 0.006), turn(0, 0, (-Math.atan2(o[2], o[0]) * 180) / Math.PI * 0.6)))); }
  // Lamp buckets behind the rings
  { const rim = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2, u = Math.cos(t) * lamps.r * 1.08, w = Math.sin(t) * lamps.r * 1.08; return [lx - 0.006 - u * Math.sin(la), lamps.y + u * Math.cos(la), lamps.z + w]; });
    k.pair('wingF', bucket(rim, [-Math.cos(la), -Math.sin(la), 0], 0.11, MAT.grille, MAT.gunmetal)); }
  // Tail lamps and plate
  for (const [y, z, r] of [[0.6, 0.53, 0.04]]) { const p = v.rear(z, y), o = slope(solid, p); k.pair('tail', moved(bud(r, 0.05, MAT.red), pose(shiftBy(p, o, 0.008), turn(0, 0, 180 + (Math.atan2(o[2], -o[0]) * 180) / Math.PI * 0.6)))); }
  { const p = v.rear(0, 0.56); k.add('tailL', moved(plate(0.26, 0.07), pose([p[0] - 0.02, 0.56, 0], turn(0, 0, 180)))); }
  k.pair('tail', wire([[-1.45, 0.25, 0.3], [-1.6, 0.262, 0.3], [-1.79, 0.262, 0.3]], 0.026, C, 10)); k.pair('tail', moved(rod([0, 0, 0], 0.019, 0.01, MAT.grille, 'x', 10), pose([-1.79, 0.262, 0.3])));
  k.add('hatch', shelf([-0.46, 0.66], [-1.0, 0.9], 0.58, 0.5, MAT.copper, 9, MAT.leather));
  k.fit();

  // Loose parts
  const face = capWheel(wheels.r, wheels.wide);
  for (const n of ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR']) swap(n, face);
  const lamp = tidy(bigLamp(lamps.r)).done();
  for (const [n, e] of [['lampL', 1], ['lampR', -1]]) swap(n, lamp, pose([lx + 0.012, lamps.y + 0.004, e * lamps.z], turn(lamps.tilt, 0, -e * lamps.out)));
  // Bumpers: a body-coloured blade with a bright strip and two overriders
  const blade = (y, from, sign, spread, gap, guard, h) => {
    const path = [], out = [], N = 30;
    for (let i = 0; i <= N; i++) { const a = mix(-spread, spread, i / N), d = [Math.cos(a) * sign, 0, Math.sin(a)], p = reach(solid, [from * sign + d[0] * 1.2, y, d[2] * 1.2], [-d[0], 0, -d[2]], 1.2, 0.01), n = slope(solid, p), o = unit([n[0], 0, n[2]]); path.push(shiftBy(p, o, gap * (1 - 0.7 * Math.pow(Math.abs(i / N * 2 - 1), 4)))); out.push(o); }
    const size = (t) => { const e = Math.abs(t * 2 - 1); return [1 - 0.6 * Math.pow(e, 9), 1 - 0.45 * Math.pow(e, 9)]; };
    const c = moulding(path, out, [[-h, -0.045], [-h, 0.0], [-h * 0.7, 0.026], [0, 0.036], [h * 0.7, 0.026], [h, 0.0], [h, -0.045]], B, { size });
    c.add(moulding(path.map((p, i) => shiftBy(p, out[i], 0.03)), out, bead(0.032, 0.016, 0.01), C, { size }));
    for (const s of [-1, 1]) {
      let q = 0; path.forEach((p, i) => { if (Math.abs(p[2] - s * guard) < Math.abs(path[q][2] - s * guard)) q = i; });
      const p = path[q], o = out[q], horn = [[-0.1, 0.018], [-0.07, 0.046], [0, 0.064], [0.07, 0.06], [0.125, 0.032], [0.148, 0.0]].map(([dy, dx]) => [p[0] + o[0] * dx, y + dy, p[2] + o[2] * dx]);
      c.add(moulding(horn, [o[0], 0, o[2]], [[-0.032, -0.05], [-0.035, 0], [-0.02, 0.022], [0.02, 0.022], [0.035, 0], [0.032, -0.05]], C, { size: (t) => [0.75 + 0.45 * Math.sin(Math.PI * (0.15 + 0.7 * t)), 1] }));
    }
    return c;
  };
  const bf = pose([1.76, 0.395, 0]), br = pose([-1.77, 0.43, 0], turn(0, 0, 180));
  swap('bumperF', local(blade(0.395, 0.9, 1, 1.0, 0.05, 0.285, 0.06), bf), bf);
  const rearBar = blade(0.43, 0.9, -1, 1.02, 0.045, 0.36, 0.052);
  swap('bumperR', local(rearBar, br), br);

  // Inside: tan seats, painted dash, wooden wheel
  const seat = pleatSeat(MAT.copper, MAT.leather);
  for (const [n, e] of [['seatL', 1], ['seatR', -1]]) swap(n, seat, pose([-0.12, 0.3, e * 0.3], turn()));
  const wheelAt = pose([0.19, 0.84, -0.3], turn(-24)), dash = moved(dashboard(0.5, { bend: 0.15, face: B, pad: MAT.under, dials: [[-0.1, -0.045, 0.034], [0, -0.04, 0.042], [0.1, -0.045, 0.034]], cz: -0.3 }), pose([0.4, 0.79, 0]));
  dash.add(moved(helm(0.165, 0.011), wheelAt));
  swap('steering', local(dash, wheelAt), wheelAt);
}

export default {
  id: 'crema', name: 'Crema', about: 'A small round coupe in warm cream. All curves, big eyes, soft heart.', paint: 'cream', trim: 'maroon', seat: MAT.tan, rim: 'cap', engine: 'flat',
  floor: 0.24, plan, bumpers: { y: 0.4, front: 1.76, rear: -1.77, half: 0.74, wrap: 0.42 }, wheels, lamps,
  // The curves above make the whole body; these few only mark out the space it needs.
  top: [[-1.8, 0.6], [1.8, 0.6]], bottom: [[-1.8, 0.4], [1.8, 0.4]], half: [[-1.8, 0.3], [1.8, 0.3]], roof: { base: 0.5, line: [[-0.5, 0.6], [0.2, 0.6]], half: [[-0.5, 0.2], [0.2, 0.2]] }, lumps: [],
  shape: (d, x, y, z) => solid(x, y, z),
  lining: (n) => (/door|hatch/.test(n) ? MAT.copper : /roof|screen/.test(n) ? MAT.cocoa : MAT.under),
  cuts: [
    ['waste', holes],
    ['floor', (x, y, z) => Math.max(y - 0.28, Math.abs(z) - 0.52, Math.abs(x) - 1.4)],
    ['doorL', (x, y, z) => Math.max(door.at(x, y), 0.3 - z)],
    ['doorR', (x, y, z) => Math.max(door.at(x, y), 0.3 + z)],
    ['bonnet', (x, y, z) => Math.max(bonnet.at(x, z), 0.42 - y)],
    ['lid', (x, y, z) => Math.max(lid.at(x, z), 0.42 - y)],
    ['screen', (x, y, z) => Math.max((0.035 - x - 0.36 * z * z - 0.05 * Math.abs(z)) * 0.7, x - 0.6, Math.min(screen.at(y, Math.abs(z)) - 0.028, Math.max(0.858 - y, y - 0.95, Math.abs(z) - 0.66, 0.2 - x)))],
    ['hatch', (x, y, z) => Math.max(belt(x) - y, x - pillarRear(y), -1.085 - x)],
    ['roof', (x, y) => Math.max(0.9 - y, -0.8 - x, x - 0.6)],
    ['nose', (x, y, z) => Math.max(1.3 - x, Math.abs(z) - 0.33)],
    ['tailL', (x, y, z) => Math.max(x + 1.34, -z)],
    ['tailR', (x) => x + 1.34],
    ['sillL', (x, y, z) => Math.max(Math.abs(x - 0.06) - 0.6, y - 0.288, -z)],
    ['sillR', (x, y) => Math.max(Math.abs(x - 0.06) - 0.6, y - 0.288)],
    ['wingFL', (x, y, z) => Math.max(0.2 - x, -z)],
    ['wingFR', (x) => 0.2 - x],
    ['wingRL', (x, y, z) => -z],
    ['wingRR', null],
  ],
  finish,
  setting: { paving: 'gravel', seed: 8, petals: ['#d65a83', '#fdd8d2'], props: [['olive', [-1.74, -1.38], 1.9, 21], ['lavender', [1.85, 0.98], 30, 4], ['lavender', [1.3, 1.5], 18, 14], ['rock', [-2.25, 0.35], 0.16, 7], ['urn', [-0.95, -1.62], 0.7, 'rose', 9]] },
};
