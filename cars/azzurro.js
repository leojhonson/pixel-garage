// AZZURRO: a silver-blue racing coupe whose doors open upwards. Long nose, small upright cabin, proud brows.
import { archWell, around, at, blade, bucketSeat, button, dash, feeler, handle, headlamp, lathe, meet, mirror, oval, overrider, pressedWheel, strip, sweep, tailButton, tailpipe, thinWheel, wiper } from '../engine/fittings.js';
import { curve, pose, smooth, turn } from '../engine/math.js';
import { MAT } from '../engine/palette.js';
import { Clay, block, pipe, rod, weld } from '../engine/solids.js';

const wheels = { front: 1.36, rear: -1.05, y: 0.35, r: 0.35, arch: 0.388 };

// ---- The lines --------------------------------------------------------------
const lid = curve([[-2.2, 0.46], [-2.05, 0.61], [-1.85, 0.735], [-1.55, 0.845], [-1.2, 0.9], [-0.4, 0.91], [0.4, 0.905], [0.9, 0.872], [1.4, 0.825], [1.75, 0.775], [1.95, 0.725], [2.2, 0.63]]);
const crest = curve([[-2.2, 0.46], [-2.05, 0.6], [-1.85, 0.72], [-1.55, 0.845], [-1.25, 0.91], [-1.0, 0.93], [-0.7, 0.91], [-0.2, 0.89], [0.4, 0.9], [0.9, 0.918], [1.3, 0.922], [1.6, 0.905], [1.85, 0.86], [2.0, 0.805], [2.2, 0.68]]);
const crestAt = curve([[-2.2, 0.5], [-1.2, 0.66], [-0.4, 0.7], [0.6, 0.69], [1.4, 0.665], [2.2, 0.65]]);
const plan = curve([[-2.2, 0.62], [-1.9, 0.74], [-1.5, 0.845], [-1.1, 0.88], [-0.6, 0.862], [0.0, 0.85], [0.6, 0.855], [1.1, 0.872], [1.6, 0.862], [2.2, 0.82]]);
const roof = curve([[-1.42, 0.78], [-1.28, 0.9], [-1.12, 1.025], [-0.92, 1.14], [-0.7, 1.222], [-0.45, 1.27], [-0.2, 1.282], [0.05, 1.262], [0.3, 1.2]]);
const cab = curve([[-1.4, 0.34], [-1.2, 0.47], [-0.95, 0.575], [-0.65, 0.64], [-0.25, 0.665], [0.15, 0.66], [0.45, 0.62]]);
const RAKE = 1.12, LEAN = 0.3, BELT = 0.9;
const screenX = (y) => 0.42 - (y - BELT) * RAKE;

const front = (x, y, z) => (x - screenX(y) + 0.3 * z * z) / 1.5;
const side = (x, y, z) => (z - cab(x) + LEAN * Math.max(-0.02, y - BELT)) / 1.044;
const over = (x, y, z) => (y - roof(x) + 0.13 * z * z) * 0.92;
const house = (x, y, z) => meet(meet(meet(over(x, y, z), side(x, y, z), 0.15), front(x, y, z), 0.05), Math.max(0.72 - y, -x - 1.38), 0.05);

const ridgeAt = (x) => 0.165 + 0.055 * (1.9 - x);
const flare = (x, y) => { let f = 0; for (const cx of [wheels.front, wheels.rear]) { const q = (Math.hypot(x - cx, y - wheels.y) - wheels.arch - 0.01) / 0.045; f += Math.exp(-q * q) * 0.014; } return f; };
function low(x, y, z) {
  const zc = crestAt(x), k = (z - zc) / (z < zc ? 0.2 : 0.3), t = lid(x);
  // Two long ridges on the bonnet: steep outside, easy inside.
  let ridge = 0;
  if (x > 0.44) { const q = z - ridgeAt(x), r = q / (q < 0 ? 0.075 : 0.032), fade = Math.min(1, Math.max(0, (1.9 - x) / 0.35)) * smooth(Math.min(1, Math.max(0, (x - 0.44) / 0.4))); ridge = 0.026 * Math.exp(-r * r) * fade; }
  const top = (y - t - (crest(x) - t) * Math.exp(-k * k) + 0.06 * z * z - ridge) * 0.95;
  const u = y - 0.55, wall = z - plan(x) + (u > 0 ? 0.36 : 0.7) * u * u - flare(x, y);
  const nose = x - 2.06 + 0.07 * (z / 0.6) ** 2 + (y > 0.45 ? 0.9 : 1.6) * (y - 0.45) ** 2;
  const tail = -x - 2.13 + 0.26 * (z / 0.8) ** 2 + 0.7 * (y - 0.45) ** 2;
  let d = meet(top, wall, 0.21);
  d = meet(d, nose, 0.17);
  d = meet(d, tail, 0.16);
  return meet(d, 0.18 - y, 0.12);
}
// Lamps stand upright at the very front of the wings, in round barrels.
const LAMP = { x: 2.02, y: 0.668, z: 0.655, r: 0.128, tilt: 7, out: 3 };
const inLamp = (x, y, z, fat) => { const h = x - LAMP.x + 0.12 * (y - LAMP.y) + 0.05 * (z - LAMP.z); return [Math.hypot(y - LAMP.y - h * 0.12, z - LAMP.z) - LAMP.r - fat, h]; };
const barrel = (x, y, z) => { const [q, h] = inLamp(x, y, z, 0.022); return meet(q, meet(h - 0.0, -h - 0.4, 0.05), 0.03); };
const body = (x, y, z) => {
  let d = low(x, y, z);
  if (x > 1.4) d = weld(d, barrel(x, y, z), 0.11);
  if (y > 0.6) d = weld(d, house(x, y, z), 0.05);
  return d;
};

// ---- Cuts -------------------------------------------------------------------
const above = (x, y, z) => house(x, y, z) - low(x, y, z);
const pillar = (y) => screenX(y) - 0.12;
const BACK = -0.62;
const doorShape = (x, y) => meet(meet(x - 0.3, BACK - x, 0.05), 0.585 - y, 0.17);
const inDoor = (x, y, z) => meet(Math.max(doorShape(x, y), 0.2 - z), front(x, y, z) - meet(side(x, y, z), over(x, y, z), 0.12) + 0.03, 0.08);
const lightTop = curve([[-1.3, 0.9], [-1.1, 0.985], [-0.9, 1.075], [-0.7, 1.138], [-0.4, 1.178], [-0.1, 1.182], [0.2, 1.15]]);
const light = (x, y) => meet(meet(0.95 - y, (y - lightTop(x)) * 0.92, 0.05), (x - pillar(y) + 0.045) / 1.4, 0.05);
const doorGlass = (x, y, z) => Math.max(meet(light(x, y), -0.525 - x, 0.05), 0.35 - z);
const quarterGlass = (x, y, z) => Math.max(meet(light(x, y), meet(x + 0.7, -1.03 - x, 0.03), 0.05), 0.35 - z);
const screenGlass = (x, y, z) => meet(meet(side(x, y, z) - front(x, y, z) + 0.06, (over(x, y, z) - front(x, y, z)) * 1.4 + 0.06, 0.07), above(x, y, z) * 1.4 + 0.045, 0.05);
const backGlass = (x, y, z) => meet(meet(x + 0.83 - 0.1 * z * z, above(x, y, z) + 0.05, 0.06), z - 0.4 - 0.12 * (x + 1.05), 0.08);
const ARCH = (x, y) => Math.min(Math.hypot(x - wheels.front, y - wheels.y), Math.hypot(x - wheels.rear, y - wheels.y)) - wheels.arch;
// The sill climbs behind the vents to meet the door's lower edge.
const inSill = (x, y) => meet(Math.max(-0.63 - x, x - 0.93), y - 0.375 - 0.25 / (1 + Math.exp((x - 0.17) * 60)), 0.02);
const GRILLE = { y: 0.55, w: 0.415, h: 0.108 };
const mouthShape = (y, z) => (Math.pow(Math.pow(Math.abs(z) / GRILLE.w, 3) + Math.pow(Math.abs(y - GRILLE.y + 0.05 * z * z) / GRILLE.h, 2.4), 1 / 2.6) - 1) * GRILLE.h;
const vent = (x, y, z) => Math.max(meet(Math.abs(x - 0.67 + 0.12 * (y - 0.6)) - 0.15, Math.abs(y - 0.597) - 0.107, 0.04), 0.5 - z);

export default {
  id: 'azzurro', engine: 'six', name: 'Azzurro', about: 'A silver-blue coupe with doors that open upwards. Long in the nose, upright in the cabin, a little proud.', paint: 'silver', trim: 'tan', seat: MAT.tan, rim: 'disc',
  wheels, body, thick: 0.016, gap: 0.0082, bumpers: { y: 0.36, front: 2.12, rear: -2.1, half: 0.8, wrap: 0.36 },
  lamps: { y: LAMP.y, z: LAMP.z, r: LAMP.r, tilt: LAMP.tilt, out: LAMP.out },
  lining: (n) => (/door|roof|screen|hatch/.test(n) ? MAT.tan : MAT.under),
  cuts: [
    ['waste', (x, y, z) => Math.max(ARCH(x, y), 0.48 - Math.abs(z))],
    ['waste', (x, y, z) => Math.max(mouthShape(y, z), 1.7 - x)],
    ['waste', (x, y, z) => vent(x, y, Math.abs(z))],
    ['waste', (x, y, z) => { const [q, h] = inLamp(x, y, Math.abs(z), 0.01); return Math.max(q, -h - 0.12); }],
    ['floor', (x, y, z) => Math.max(y - 0.225, Math.abs(x) - 0.62, Math.abs(z) - 0.66)],
    ['waste', (x, y, z) => Math.min(y - 0.215, Math.max(y - 0.3, Math.abs(z) - 0.68, Math.abs(x) - 0.95))],
    ['roof', (x, y, z) => { z = Math.abs(z); return Math.max(above(x, y, z) - 0.003, z - 0.235, BACK - x, front(x, y, z) - over(x, y, z) + 0.03); }],
    ['doorL', (x, y, z) => inDoor(x, y, z)],
    ['doorR', (x, y, z) => inDoor(x, y, -z)],
    ['screen', (x, y, z) => { z = Math.abs(z); return Math.max(above(x, y, z) - 0.004, -0.3 - x); }],
    ['hatch', (x, y, z) => Math.max(above(x, y, Math.abs(z)) - 0.003, x + 0.4)],
    ['bonnet', (x, y, z) => Math.max(meet(Math.abs(z) - 0.36 - 0.05 * (1.9 - x), x - 1.87, 0.16), 0.2 - x)],
    ['nose', (x, y, z) => Math.max(1.7 - x, Math.abs(z) - 0.475 + 0.125 / (1 + Math.exp((0.725 - y) * 55)))],
    ['lid', (x, y, z) => meet(meet(Math.abs(z) - 0.43 - 0.1 * (x + 1.4), x + 1.27, 0.14), 0.545 - y, 0.12)],
    ['tailL', (x, y, z) => Math.max(x + 1.82, -z)],
    ['tailR', (x) => x + 1.82],
    ['sillL', (x, y, z) => Math.max(inSill(x, y), -z)],
    ['sillR', inSill],
    ['wingFL', (x, y, z) => Math.max(-0.1 - x, -z)],
    ['wingFR', (x) => -0.1 - x],
    ['wingRL', (x, y, z) => -z],
    ['wingRR', null],
  ],
  inlays: [
    [/^screen/, screenGlass, MAT.glass],
    [/^screen/, (x, y, z) => screenGlass(x, y, z) - 0.016, MAT.chrome],
    [/^door/, doorGlass, MAT.glass],
    [/^door/, (x, y, z) => doorGlass(x, y, z) - 0.018, MAT.chrome],
    [/^hatch/, quarterGlass, MAT.glass],
    [/^hatch/, (x, y, z) => quarterGlass(x, y, z) - 0.018, MAT.chrome],
    [/^hatch/, backGlass, MAT.glass],
    [/^hatch/, (x, y, z) => backGlass(x, y, z) - 0.022, MAT.chrome],
  ],
  finish({ field, graft, swap, sides }) {
    const f = feeler(field), w = wheels;
    const twin = (name, make) => { for (const [k, e] of sides) graft(name + k, make(), e > 0 ? undefined : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]); };
    const wheel = pressedWheel({ r: w.r, wide: 0.2 });
    for (const [n, x, t] of [['wheelF', w.front, 0.745], ['wheelR', w.rear, 0.75]]) for (const [k, e] of sides) swap(n + k, wheel, pose([x, w.y, e * t], turn(0, 0, e > 0 ? 0 : 180)));
    const lamp = headlamp({ r: LAMP.r, fat: 0.026, dome: 0.045, deep: 0.13, bowl: 0.055, bulb: 0.42, mid: MAT.white }).done();
    for (const [k, e] of sides) swap('lamp' + k, lamp, pose([LAMP.x + 0.006, LAMP.y, e * LAMP.z], turn(LAMP.tilt, 0, -e * LAMP.out)));
    // Brow blades over the arches, each a wing section that thins to nothing at both ends.
    const brow = (cx, line) => { const top = curve(line), n = 22, a = line[0][0], b = line[line.length - 1][0], pts = [], outs = []; for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, p = f.side(cx + x, top(x)); pts.push(p); outs.push(f.normal(p)); }
      return sweep(pts, [[-0.03, -0.02], [0.03, -0.014], [0.052, -0.004], [0.053, 0.006], [0.042, 0.026], [0.02, 0.055], [-0.004, 0.09], [-0.03, 0.09]], MAT.body, { outs, size: (t) => 0.12 + 0.88 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.92)), 0.6) }); };
    twin('wingF', () => {
      const c = archWell(f, w.front, w.y, w.arch + 0.01, { inner: 0.48 });
      c.add(brow(w.front, [[-0.72, 0.772], [-0.4, 0.795], [0.0, 0.79], [0.25, 0.745], [0.46, 0.66]]));
      // Vent: a dark box, upright ribs, bright fins that stand proud.
      c.add(block(0.67, 0.597, 0.78, 0.36, 0.26, 0.05, MAT.grille));
      for (let i = 0; i < 3; i++) { const x = 0.595 + i * 0.075; c.add(pipe([0.49, 0.6, 0.71].map((y) => { const p = f.side(x - 0.12 * (y - 0.6), y); return [p[0], p[1], p[2] - 0.02]; }), 0.009, MAT.body, 6)); }
      for (let i = 0; i < 4; i++) { const y = 0.525 + i * 0.048; c.add(strip(f, Array.from({ length: 7 }, (_, j) => f.side(0.5 + j * 0.057 - 0.12 * (y - 0.6), y)), 0.02, 0.022, MAT.chrome)); }
      c.add(button(0.036, MAT.lens), at(f.front(0.475, 0.665), turn(0, 0, -14)));
      return c;
    });
    twin('wingR', () => archWell(f, w.rear, w.y, w.arch + 0.01, { inner: 0.48 }).add(brow(w.rear, [[-0.56, 0.7], [-0.3, 0.775], [0.05, 0.795], [0.3, 0.76], [0.45, 0.7]])));
    // Grille: deep dark mouth, bright lip, one level bar and a plain round disc.
    const g = new Clay(), lip = [];
    g.add(block(1.88, 0.47, 0, 0.12, 0.34, 0.94, MAT.grille));
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let k = 0.05; while (mouthShape(GRILLE.y + s * k, c * k) < 0 && k < 0.6) k += 0.002; lip.push(f.front(GRILLE.y + s * k, c * (k + 0.004))); }
    g.add(sweep(lip, oval(0.014, 0.012, 6), MAT.chrome, { closed: true, outs: lip.map(() => [1, 0, 0]) }));
    for (let i = -7; i <= 7; i++) if (i) g.add(rod([1.965, 0.545, i * 0.052], 0.004, 0.22, MAT.gunmetal, 'y', 5));
    const level = Array.from({ length: 13 }, (_, i) => { const z = -0.41 + i * 0.0683; return [2.052 - 0.07 * (z / 0.6) ** 2, 0.55, z]; });
    g.add(sweep(level, oval(0.012, 0.015, 8), MAT.chrome));
    const disc = new Clay(); disc.add(lathe([[0, -0.03, MAT.steel], [0.09, -0.03, MAT.chrome], [0.094, 0.0, MAT.chrome], [0.088, 0.014, MAT.chrome], [0.076, 0.014, MAT.body], [0.04, 0.02, MAT.body], [0, 0.022, MAT.body]], { sides: 26, axis: 'x' })); g.add(disc, at([2.062, 0.55, 0]));
    graft('nose', g);
    // Bumpers: a deep rolled blade carried round to the wheels, with horns.
    const bump = (line, horn, tall) => {
      const path = line.map(([x, y, z]) => [x - 2.1, y, z]);
      const c = blade(path, { high: 0.098, deep: 0.052, size: (t) => 0.72 + 0.28 * Math.sin(Math.PI * t) ** 0.35 });
      for (const e of [-1, 1]) { const p = path.reduce((q, v) => (Math.abs(v[2] - e * horn) < Math.abs(q[2] - e * horn) ? v : q)); c.add(overrider({ high: tall }), at([p[0] + 0.045, 0.02, e * horn])); c.add(rod([p[0] - 0.07, 0, e * horn], 0.02, 0.18, MAT.steel, 'x', 6)); }
      return c.done();
    };
    const tailPath = around(f, -1.45, 0.4, 0.045, 1.42, -1).map(([x, y, z]) => [-x, y, -z]).reverse();
    swap('bumperF', bump(around(f, 1.35, 0.375, 0.05, 1.13), 0.4, 0.25), pose([2.1, 0.375, 0]));
    swap('bumperR', bump(tailPath, 0.36, 0.2), pose([-2.1, 0.4, 0], turn(0, 0, 180)));
    // Screen: wood and tan dash, cowl slots, wipers.
    const s = dash({ x: -0.01, y: 0.88, half: 0.55, top: MAT.tan, board: MAT.body, dials: [[-0.24, 0.05], [-0.37, 0.05], [-0.12, 0.03], [-0.48, 0.03], [0.0, 0.03]], deep: 0.17, high: 0.17, curve: 0.13 });
    s.add(wiper(f, f.along([1, 0.94, 0.2], [-1, -0.12, 0]), f.along([1, 0.955, 0.46], [-1, 0, 0]), f.along([1, 0.985, 0.06], [-1, 0, 0])));
    s.add(wiper(f, f.along([1, 0.94, -0.24], [-1, -0.12, 0]), f.along([1, 0.955, 0.0], [-1, 0, 0]), f.along([1, 0.985, -0.4], [-1, 0, 0])));
    s.add(block(-0.1, 1.19, 0, 0.02, 0.045, 0.15, MAT.chrome, { cut: 0.3 }));
    graft('screen', s);
    const slots = new Clay();
    for (let i = -6; i <= 6; i++) slots.add(strip(f, [0.5, 0.53, 0.56].map((x) => f.over(x - 0.3 * (i * 0.028) ** 2, i * 0.028)), 0.012, 0.003, MAT.grille));
    slots.add(strip(f, [1.83, 1.8, 1.77].map((x) => f.over(x, 0)), 0.03, 0.01, MAT.chrome));
    graft('bonnet', slots);
    twin('door', () => { const c = handle(f, -0.36, 0.68, 0.13, MAT.chrome, 0.011); // and the slim post of the front quarter light
      return c.add(strip(f, [0.955, 1.03, 1.1, 1.16].map((y) => f.side(0.1 - (y - 0.95) * 0.32, y)), 0.017, 0.006, MAT.chrome)); });
    for (const [k, e] of sides) { const p = f.over(0.5, 0.72); graft('wingF' + k, mirror(p, { r: 0.048, out: 0.05, up: 0.1, oval: 1.15 }), e > 0 ? undefined : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]); }
    twin('sill', () => strip(f, Array.from({ length: 12 }, (_, i) => f.side(-0.56 + i * 0.133, 0.362)), 0.024, 0.016, MAT.chrome));
    twin('tail', () => { const p = f.back(0.6, 0.6); const c = new Clay(); c.add(tailButton(0.05), at(p, turn(-12, 0, 26))); return c; });
    const boot = new Clay(); boot.add(sweep([-0.07, 0, 0.07].map((z) => { const p = f.back(0.6, z); return [p[0] - 0.012, p[1], p[2]]; }), oval(0.014, 0.012, 6), MAT.chrome));
    graft('lid', boot);
    graft('tailL', tailpipe([-2.0, 0.25, 0.44], 0.032, 0.3));
    graft('bumperR', block(0, 0, 0, 0.016, 0.09, 0.36, MAT.ivory, { cut: 0.1 }), at([f.back(0.49, 0)[0] - 0.02, 0.488, 0], turn(-6)));
    // Inside.
    const seat = bucketSeat({ hide: MAT.tan, dark: MAT.cocoa, wide: 0.45, tall: 0.5 });
    for (const [k, e] of sides) swap('seat' + k, seat, pose([-0.3, 0.36, e * 0.29], turn(), 0.92));
    swap('steering', thinWheel({ rim: MAT.ivory, r: 0.19 }), pose([0.0, 0.88, -0.29], turn(-20), 0.95));
    const tub = new Clay();
    tub.add(block(-0.1, 0.25, 0, 1.3, 0.03, 1.28, MAT.cocoa)).add(block(0.0, 0.34, 0, 1.2, 0.18, 0.18, MAT.cocoa, { cut: 0.3 }));
    tub.add(block(-0.74, 0.6, 0, 0.05, 0.62, 0.92, MAT.tan)).add(block(-0.94, 0.88, 0, 0.36, 0.03, 0.8, MAT.tan)).add(block(0.5, 0.56, 0, 0.04, 0.62, 1.2, MAT.under));
    for (const z of [-1, 1]) tub.add(block(-0.08, 0.42, z * 0.6, 0.98, 0.32, 0.14, MAT.tan, { cut: 0.2 }));
    tub.add(rod([0.02, 0.5, 0], 0.008, 0.22, MAT.chrome, 'y', 6)).add(rod([0.02, 0.62, 0], 0.022, 0.035, MAT.ivory, 'y', 8));
    graft('floor', tub);
  },
  setting: { paving: 'tile', seed: 14, petals: ['#947cb6', '#eadff0'], props: [['cypress', [-1.95, -1.1], 2.3, 41], ['cypress', [-1.25, -1.62], 1.8, 47], ['urn', [1.85, 1.0], 0.8, 'lilac', 23], ['lavender', [1.2, 1.55], 16, 24]] },
};
