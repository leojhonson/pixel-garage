// VERDE: a dark green fastback with its engine in the tail. Broad, planted, sure of itself.
import { archWell, bucketSeat, dash, feeler, handle, headlamp, meet, mirror, oval, spokedWheel, strip, sweep, tailpipe, thinWheel, wiper } from '../engine/fittings.js';
import { curve, pose, smooth, turn } from '../engine/math.js';
import { MAT } from '../engine/palette.js';
import { Clay, block, pipe, rod, weld } from '../engine/solids.js';

const wheels = { front: 1.27, rear: -1.17, y: 0.36, r: 0.36, arch: 0.392 };

// ---- The lines --------------------------------------------------------------
// Everything the body is made of: the low lid between the wings, the wing crests, the plan, the roof.
const lid = curve([[-2.24, 0.7], [-2.0, 0.79], [-1.5, 0.87], [-0.8, 0.88], [0.6, 0.9], [0.95, 0.868], [1.3, 0.805], [1.6, 0.735], [1.85, 0.655], [2.02, 0.585], [2.24, 0.47]]);
const crest = curve([[-2.24, 0.7], [-2.05, 0.785], [-1.7, 0.885], [-1.25, 0.935], [-0.8, 0.915], [-0.3, 0.895], [0.5, 0.9], [1.0, 0.905], [1.35, 0.895], [1.6, 0.862], [1.8, 0.785], [1.98, 0.655], [2.24, 0.47]]);
const crestAt = curve([[-2.24, 0.6], [-1.2, 0.74], [-0.4, 0.74], [0.6, 0.69], [1.5, 0.645], [2.24, 0.6]]);
const plan = curve([[-2.24, 0.8], [-1.9, 0.875], [-1.5, 0.925], [-1.15, 0.93], [-0.7, 0.88], [-0.3, 0.85], [0.4, 0.845], [0.9, 0.868], [1.3, 0.885], [1.7, 0.86], [2.24, 0.78]]);
const roof = curve([[-2.24, 0.66], [-2.0, 0.795], [-1.7, 0.925], [-1.35, 1.06], [-1.0, 1.172], [-0.65, 1.25], [-0.3, 1.288], [-0.05, 1.285], [0.2, 1.24], [0.5, 1.15]]);
const cab = curve([[-2.24, 0.42], [-1.9, 0.5], [-1.5, 0.585], [-1.1, 0.66], [-0.6, 0.715], [-0.1, 0.735], [0.4, 0.725], [0.9, 0.69]]);
const RAKE = 1.6, LEAN = 0.44, BELT = 0.9;
const screenX = (y) => 0.66 - (y - BELT) * RAKE;

// The three faces of the glasshouse, each a distance from its own sheet.
const front = (x, y, z) => (x - screenX(y) + 0.24 * z * z) / 1.89;
const side = (x, y, z) => (z - cab(x) + LEAN * Math.max(-0.02, y - BELT)) / 1.09;
const over = (x, y, z) => y - roof(x) + 0.11 * z * z;
const house = (x, y, z) => meet(meet(meet(over(x, y, z), side(x, y, z), 0.13), front(x, y, z), 0.05), Math.max(-x - 2.08, 0.72 - y), 0.1);

const flare = (x, y) => { let f = 0; for (const cx of [wheels.front, wheels.rear]) { const q = (Math.hypot(x - cx, y - wheels.y) - wheels.arch - 0.012) / 0.05; f += Math.exp(-q * q) * 0.02; } return f; };
function low(x, y, z) {
  const zc = crestAt(x), k = (z - zc) / (z < zc ? 0.21 : 0.3), swell = Math.exp(-k * k), t = lid(x);
  // Two faint creases run up the bonnet, drawing apart towards the screen.
  let fold = 0;
  if (x > 0.55 && x < 2) { const q = (z - 0.41 + 0.1 * (x - 0.6)) / (z < 0.41 - 0.1 * (x - 0.6) ? 0.11 : 0.035); fold = 0.012 * Math.exp(-q * q) * smooth(Math.min(1, (x - 0.55) / 0.3)) * smooth(Math.min(1, (2 - x) / 0.5)); }
  const top = (y - t - (crest(x) - t) * swell + 0.05 * z * z - fold) * 0.96;
  const u = y - 0.52, wall = z - plan(x) + (u > 0 ? 0.34 : 0.62) * u * u - flare(x, y);
  const nose = x - 2.2 + 0.34 * Math.pow(z / 0.86, 3) + 0.5 * (y - 0.44) * (y - 0.44);
  const tail = -x - 2.17 + 0.2 * Math.pow(z / 0.9, 4) + 0.42 * Math.max(0, y - 0.5) * (y - 0.5) + 0.5 * Math.max(0, 0.45 - y) * (0.45 - y);
  let d = meet(top, wall, 0.2);
  d = meet(d, nose, 0.2);
  d = meet(d, tail, 0.14);
  return meet(d, 0.17 - y, 0.12);
}
// The lamp tube: a barrel lying back in the wing.
const LAMP = { x: 1.8, y: 0.733, z: 0.66, r: 0.152, tilt: 42, out: 9 };
const lampDir = (() => { const p = (LAMP.tilt * Math.PI) / 180, o = (LAMP.out * Math.PI) / 180; return [Math.cos(p) * Math.cos(o), Math.sin(p), Math.cos(p) * Math.sin(o)]; })();
const tube = (x, y, z) => {
  const a = x - LAMP.x, b = y - LAMP.y, c = z - LAMP.z, h = a * lampDir[0] + b * lampDir[1] + c * lampDir[2];
  return meet(Math.sqrt(Math.max(0, a * a + b * b + c * c - h * h)) - LAMP.r - 0.022, meet(h - 0.002, -h - 0.34, 0.05), 0.035);
};
const inLamp = (x, y, z) => {
  const a = x - LAMP.x, b = y - LAMP.y, c = z - LAMP.z, h = a * lampDir[0] + b * lampDir[1] + c * lampDir[2];
  return Math.max(Math.sqrt(Math.max(0, a * a + b * b + c * c - h * h)) - LAMP.r - 0.012, -h - 0.1);
};
const body = (x, y, z) => {
  let d = low(x, y, z);
  if (x > 1.2) {
    d = weld(d, tube(x, y, z), 0.12);
  }
  if (y > 0.6) d = weld(d, house(x, y, z), 0.075);
  return d;
};

// ---- Cuts -------------------------------------------------------------------
const above = (x, y, z) => house(x, y, z) - low(x, y, z); // negative on the glasshouse
const pillar = (y) => screenX(y) - 0.115;
const doorBack = (y) => -0.47 - 0.05 * Math.max(0, y - 0.9) + 0.3 * Math.max(0, 0.62 - y) ** 1.6;
const inDoor = (x, y, z) => meet(meet(meet(meet(x - 0.7, front(x, y, z) - side(x, y, z) + 0.025, 0.1), doorBack(y) - x, 0.05), 0.285 - y, 0.1), meet(over(x, y, z) - side(x, y, z) + 0.035, 0.45 - z, 0.01), 0.04);
// Side glass: one long slim opening that runs out to a point behind.
const lightTop = curve([[-1.5, 0.9], [-1.25, 1.0], [-1.0, 1.075], [-0.7, 1.142], [-0.35, 1.183], [0.0, 1.182], [0.3, 1.14]]);
const light = (x, y) => meet(meet(0.945 + 0.012 * x - y, (y - lightTop(x)) * 0.93, 0.03), (x - pillar(y) + 0.045) / 1.6, 0.035);
const sideGlass = (x, y, z) => Math.max(light(x, y), 0.4 - z);
const screenGlass = (x, y, z) => meet(meet(side(x, y, z) - front(x, y, z) + 0.062, (over(x, y, z) - front(x, y, z)) * 1.8 + 0.066, 0.05), above(x, y, z) * 1.7 + 0.05, 0.05);
const backGlass = (x, y, z) => meet(meet(z - 0.47 - 0.1 * (x + 1.0), -1.43 - x, 0.09), x + 0.83 + 0.1 * z * z, 0.09);
const ARCH = (x, y) => Math.min(Math.hypot(x - wheels.front, y - wheels.y), Math.hypot(x - wheels.rear, y - wheels.y)) - wheels.arch;
const mouth = (x, y, z) => Math.max(meet(z - 0.33 - 0.16 * (y - 0.36), Math.abs(y - 0.36) - 0.062, 0.05), 1.7 - x);
const duct = (x, y, z) => Math.max(meet(Math.abs(z - 0.575) - 0.145, Math.abs(y - 0.385) - 0.075, 0.06), 1.6 - x);
const SEAM_Y = (x) => 0.565 - 0.1 * (x - 2.0);

export default {
  id: 'verde', engine: 'flat', name: 'Verde', about: 'A dark green fastback with its engine in the tail. Broad, planted, sure of itself.', paint: 'green', trim: 'brass', seat: MAT.tan, rim: 'spoke',
  wheels, body, thick: 0.016, gap: 0.0082, bumpers: null,
  lamps: { y: LAMP.y, z: LAMP.z, r: LAMP.r, tilt: LAMP.tilt, out: LAMP.out },
  lining: (n) => (/door|roof|screen|hatch/.test(n) ? MAT.cocoa : MAT.under),
  cuts: [
    ['waste', (x, y, z) => Math.max(ARCH(x, y), 0.5 - Math.abs(z))],
    ['waste', (x, y, z) => Math.min(mouth(x, y, Math.abs(z)), duct(x, y, Math.abs(z)))],
    ['waste', (x, y, z) => inLamp(x, y, Math.abs(z))],
    ['floor', (x, y, z) => Math.max(y - 0.215, Math.abs(x) - 0.74, Math.abs(z) - 0.7)],
    ['waste', (x, y, z) => Math.min(y - 0.205, Math.max(y - 0.27, Math.abs(z) - 0.68, Math.abs(x) - 1.55))],
    ['doorL', (x, y, z) => inDoor(x, y, z)],
    ['doorR', (x, y, z) => inDoor(x, y, -z)],
    ['screen', (x, y, z) => { z = Math.abs(z); return Math.max(above(x, y, z) - 0.004, over(x, y, z) - front(x, y, z) + 0.012, -x - 0.15); }],
    ['hatch', (x, y, z) => { z = Math.abs(z); return meet(meet(x + 0.76 - 0.29 * Math.min(1, (z / 0.62) ** 4), -1.5 - x, 0.05), above(x, y, z) - 0.002, 0.02); }],
    ['roof', (x, y, z) => Math.max(above(x, y, Math.abs(z)) - 0.002, x - 1.0, -0.9 - x)],
    ['bumperF', (x, y) => Math.max(1.6 - x, y - 0.265)],
    ['nose', (x, y) => Math.max(1.5 - x, y - SEAM_Y(x))],
    ['bonnet', (x, y, z) => meet(Math.abs(z) - 0.455 - (1.95 - x) * 0.05, 0.6 - x, 0.12)],
    ['lid', (x, y, z) => meet(meet(x + 1.4, Math.abs(z) - 0.5 - 0.1 * (x + 1.5), 0.06), 0.655 - y, 0.05)],
    ['bumperR', (x, y) => Math.max(x + 1.6, y - 0.5)],
    ['tailL', (x, y, z) => Math.max(x + 1.95 - 0.1 * (0.6 - y), -z)],
    ['tailR', (x, y) => x + 1.95 - 0.1 * (0.6 - y)],
    ['sillL', (x, y, z) => Math.max(Math.abs(x - 0.05) - 0.78, y - 0.3, -z)],
    ['sillR', (x, y) => Math.max(Math.abs(x - 0.05) - 0.78, y - 0.3)],
    ['wingFL', (x, y, z) => Math.max(0.25 - x, -z)],
    ['wingFR', (x) => 0.25 - x],
    ['wingRL', (x, y, z) => -z],
    ['wingRR', null],
  ],
  inlays: [
    [/^screen/, screenGlass, MAT.glass],
    [/^screen/, (x, y, z) => screenGlass(x, y, z) - 0.01, MAT.black],
    [/^screen/, (x, y, z) => screenGlass(x, y, z) - 0.024, MAT.chrome],
    [/^door/, (x, y, z) => Math.max(sideGlass(x, y, z), -0.425 - x), MAT.glass],
    [/^hatch/, (x, y, z) => Math.max(sideGlass(x, y, z), x + 0.545), MAT.glass],
    [/^(door|hatch)/, (x, y, z) => sideGlass(x, y, z), MAT.black],
    [/^(door|hatch|roof|screen)/, (x, y, z) => sideGlass(x, y, z) - 0.018, MAT.chrome],
    [/^hatch/, backGlass, MAT.glass],
    [/^hatch/, (x, y, z) => backGlass(x, y, z) - 0.014, MAT.black],
    [/^hatch/, (x, y, z) => backGlass(x, y, z) - 0.028, MAT.chrome],
    [/^(tail|lid)/, (x, y) => Math.max(Math.abs(y - 0.6) - 0.04, x + 1.7), MAT.black],
    [/^bumperR/, (x, y) => y - 0.37, MAT.black],
    [/^(bumperF|sill)/, () => -1, MAT.black],
  ],
  finish({ list, field, graft, swap, sides }) {
    const f = feeler(field), w = wheels;
    const twin = (name, make) => { for (const [k, e] of sides) graft(name + k, make(), e > 0 ? undefined : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]); };
    // Wheels, deep in their arches; dark wells behind them.
    const wheel = spokedWheel({ r: w.r, wide: 0.25, rim: 0.272, n: 10 });
    for (const [n, x, t] of [['wheelF', w.front, 0.725], ['wheelR', w.rear, 0.765]]) for (const [k, e] of sides) swap(n + k, wheel, pose([x, w.y, e * t], turn(0, 0, e > 0 ? 0 : 180)));
    const well = (cx) => archWell(f, cx, w.y, w.arch + 0.01);
    twin('wingF', () => well(w.front)); twin('wingR', () => well(w.rear));
    // Lamps in the wing tops.
    const lamp = headlamp({ r: LAMP.r, tall: 1.1, fat: 0.02, dome: 0.03, deep: 0.13, bowl: 0.1, bulb: 0.34, mid: MAT.white }).done();
    for (const [k, e] of sides) swap('lamp' + k, lamp, pose([LAMP.x + lampDir[0] * 0.004, LAMP.y + lampDir[1] * 0.004, e * (LAMP.z + lampDir[2] * 0.004)], turn(LAMP.tilt, 0, -e * LAMP.out)));
    // Intakes: dark boxes with slim bars.
    const grid = new Clay();
    grid.add(sweep(Array.from({ length: 25 }, (_, i) => { const p = f.front(0.35, -0.78 + i * 0.065); return [p[0] - 0.075, 0.345, p[2]]; }), [[0, -0.115], [0, 0.105], [-0.05, 0.105], [-0.05, -0.115]], MAT.grille, { outs: Array(25).fill([1, 0, 0]), flat: true }));
    for (let i = 0; i < 2; i++) grid.add(pipe([-0.36, -0.18, 0, 0.18, 0.36].map((z) => [2.12 - 0.34 * Math.pow(Math.abs(z) / 0.86, 3), 0.34 + i * 0.045, z]), 0.007, MAT.gunmetal, 5));
    for (const e of [-1, 1]) {
      for (let i = 0; i < 3; i++) grid.add(pipe([0.42, 0.5, 0.58, 0.66, 0.73].map((z) => { const p = f.front(0.3, z); return [p[0] - 0.035, 0.345 + i * 0.038, e * z]; }), 0.0075, i === 2 ? MAT.lens : MAT.gunmetal, 5));
    }
    graft('nose', grid);
    // Screen: dash, wipers.
    const s = dash({ x: 0.2, y: 0.885, half: 0.64, top: MAT.under, board: MAT.under, dials: [[-0.36, 0.05], [-0.25, 0.04], [-0.47, 0.04], [-0.15, 0.03], [-0.565, 0.03]], deep: 0.24, high: 0.17, curve: 0.13 });
    s.add(wiper(f, f.along([1.2, 0.95, 0.12], [-1, -0.12, 0]), f.along([1.2, 0.965, 0.5], [-1, 0, 0]), f.along([1.2, 1.0, 0.0], [-1, 0, 0])));
    s.add(wiper(f, f.along([1.2, 0.95, -0.36], [-1, -0.12, 0]), f.along([1.2, 0.965, -0.02], [-1, 0, 0]), f.along([1.2, 1.0, -0.48], [-1, 0, 0])));
    s.add(block(-0.0, 1.205, 0, 0.02, 0.045, 0.16, MAT.under, { cut: 0.3 }));
    graft('screen', s);
    // Doors: handle, mirror, rub strip.
    twin('door', () => { const c = handle(f, -0.33, 0.765, 0.15); const p = f.side(0.5, 0.885); c.add(mirror(p, { shell: MAT.body, r: 0.058, out: 0.055, up: 0.05, oval: 1.45 })); return c; });
    // Sill tread: a slim bright line between the wheels.
    twin('sill', () => strip(f, Array.from({ length: 9 }, (_, i) => f.side(0.78 - i * 0.183, 0.292)), 0.02, 0.012, MAT.chrome));
    // Engine lid: slats over a dark slot.
    const slats = new Clay();
    for (let i = 0; i < 7; i++) { const x = -1.56 - i * 0.042, pts = [-0.34, -0.17, 0, 0.17, 0.34].map((z) => f.over(x, z)); slats.add(strip(f, pts, 0.03, 0.002, MAT.grille)); slats.add(sweep(pts.map((p) => [p[0] + 0.02, p[1] + 0.006, p[2]]), oval(0.011, 0.009, 6), MAT.body)); }
    graft('lid', slats);
    // Lamp bar: one round-backed red glass, cut in the middle where the two tail halves meet.
    twin('tail', () => { const pts = Array.from({ length: 12 }, (_, i) => f.back(0.6, 0.002 + i * 0.0705)); return strip(f, pts, 0.052, 0.02, MAT.red); });
    // Tail: bright line over the lamp bar, exhausts below.
    const pipes = new Clay();
    for (const z of [-0.3, 0.3]) for (const d of [-0.042, 0.042]) pipes.add(tailpipe([-2.12, 0.27, z + d], 0.036, 0.2));
    pipes.add(block(-2.175, 0.43, 0, 0.03, 0.095, 0.36, MAT.ivory, { cut: 0.1 }));
    pipes.add(strip(f, Array.from({ length: 21 }, (_, i) => f.back(0.375, -0.8 + i * 0.08)), 0.018, 0.014, MAT.chrome));
    graft('bumperR', pipes);
    // Inside.
    const seat = bucketSeat({ hide: MAT.tan, dark: MAT.cocoa, wide: 0.47, tall: 0.56, head: true });
    for (const [k, e] of sides) swap('seat' + k, seat, pose([-0.12, 0.32, e * 0.33], turn(), 0.95));
    swap('steering', thinWheel({ rim: MAT.wood, r: 0.19 }), pose([0.2, 0.83, -0.34], turn(-22), 0.95));
    const tub = new Clay();
    tub.add(block(-0.05, 0.235, 0, 1.5, 0.03, 1.36, MAT.under)).add(block(0.05, 0.31, 0, 1.3, 0.14, 0.17, MAT.under, { cut: 0.3 }));
    tub.add(block(-0.74, 0.6, 0, 0.05, 0.6, 1.3, MAT.cocoa)).add(block(-1.05, 0.88, 0, 0.62, 0.03, 1.16, MAT.cocoa)).add(block(0.74, 0.55, 0, 0.04, 0.6, 1.3, MAT.under));
    for (const z of [-0.3, 0.3]) { tub.add(block(-0.62, 0.48, z, 0.26, 0.1, 0.42, MAT.cocoa, { cut: 0.4 })); tub.add(block(-0.7, 0.72, z, 0.08, 0.38, 0.42, MAT.cocoa, { cut: 0.4 })); }
    tub.add(rod([0.12, 0.45, 0], 0.008, 0.2, MAT.chrome, 'y', 6)).add(rod([0.12, 0.56, 0], 0.022, 0.035, MAT.under, 'y', 8));
    graft('floor', tub);
  },
  setting: { paving: 'slab', seed: 5, petals: ['#8ea574', '#d9dab4'], props: [['olive', [-1.78, -1.36], 2.35, 11], ['rock', [2.05, 0.75], 0.17, 6], ['urn', [1.62, 1.34], 0.62, 'ivory', 3], ['tuft', [-2.1, 0.9], 18, 9]] },
};
