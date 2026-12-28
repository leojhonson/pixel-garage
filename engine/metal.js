// The working metal: cast frames, armour plates, joints, pistons and hands, built for one robot at a time.
// Everything is made for the left side; the right side is the same piece in a mirror.
import { HEADS } from './faces.js';
import { MIRROR, at, bellows, bend, dial, facing, finned, gear, hull, lathe, loft, pin, slab, stud, tube, unit } from './forge.js';
import { MAT } from './palette.js';
import { Clay, rod, tidy } from './solids.js';

const U = MAT.under, G = MAT.grille, GM = MAT.gunmetal, S = MAT.steel, C = MAT.chrome, B = MAT.body, BR = MAT.brass, BZ = MAT.bronze, CU = MAT.copper, HO = MAT.hose, T = MAT.trim, W = MAT.white, IV = MAT.ivory;

// ---- Builds ------------------------------------------------------------------

const BUILDS = {
  heavy: { thigh: [0.15, 0.17, 0.125], shin: [0.125, 0.195, 0.15, 0.2], foot: [0.2, 0.46, 0.3], fore: [0.1, 0.155, 0.18, 0.185], chest: [0.36, 0.5], waist: [0.21, 0.31], knee: 0.13, plate: B, second: S, collar: B, line: BR, glove: B, hand: S },
  round: { thigh: [0.155, 0.18, 0.14], shin: [0.13, 0.172, 0.172, 0.215], foot: [0.21, 0.45, 0.27], fore: [0.1, 0.15, 0.155, 0.13], chest: [0.36, 0.46], waist: [0.23, 0.3], knee: 0.13, plate: B, second: GM, collar: T, line: T, glove: T, hand: GM },
  slim: { thigh: [0.1, 0.125, 0.085], shin: [0.09, 0.135, 0.08, 0.125], foot: [0.135, 0.47, 0.28], fore: [0.075, 0.115, 0.095, 0.08], chest: [0.24, 0.42], waist: [0.16, 0.2], knee: 0.1, plate: B, second: GM, collar: C, line: IV, glove: B, hand: S },
  officer: { thigh: [0.13, 0.138, 0.115], shin: [0.13, 0.15, 0.125, 0.15], foot: [0.165, 0.45, 0.28], fore: [0.095, 0.115, 0.115, 0.115], chest: [0.32, 0.48], waist: [0.18, 0.25], knee: 0.115, plate: B, second: GM, collar: B, line: BR, glove: W, hand: W },
};

/** All the metal of one robot: { name: { bone, mesh, eye? } }. */
export function skeleton(f, look) {
  const out = {}, D = { ...BUILDS[look.build ?? 'officer'], ...look.parts }, kind = look.build;
  const put = (name, bone, clay, extra) => (out[name] = { bone, mesh: tidy(clay).done(), ...extra });
  const both = (name, bone, clay, twin) => { tidy(clay); put(name + 'L', bone + 'L', clay); put(name + 'R', bone + 'R', new Clay().add(clay, MIRROR)); };
  const c = (list) => list.reduce((a, [m, M]) => a.add(m, M), new Clay());
  const pair = (clay, make) => { const half = new Clay(); make(half); clay.add(half).add(half, MIRROR); };

  hips(); waist(); chest(); arm(); forearm(); hand(); thigh(); shin(); foot(); rams();
  for (const [n, clay] of Object.entries(HEADS[look.head]())) put(n, n === 'aerial' ? n : 'head', clay, { eye: n.startsWith('eye') });
  return out;

  // ---- Trunk ----
  function hips() {
    const h = f.hip, k = new Clay(), w = D.thigh[0];
    k.add(hull([[-0.2, -0.13, 0.12, -h + w * 0.7, h - w * 0.7], [-0.04, -0.17, 0.16, -h + w * 0.5, h - w * 0.5], [0.12, -0.17, 0.17, -h * 0.95, h * 0.95], [0.18, -0.14, 0.14, -h * 0.8, h * 0.8]], U));
    // Keel: a tapering prow with a bright centre line.
    k.add(hull([[-0.36, 0.0, 0.12, -0.045, 0.045], [-0.2, 0.0, 0.2, -0.075, 0.075], [0.06, 0.02, 0.25, -0.115, 0.115], [0.14, 0.02, 0.22, -0.1, 0.1]], D.plate));
    k.add(hull([[-0.24, 0.1, 0.205, -0.016, 0.016], [0.04, 0.1, 0.265, -0.024, 0.024]], D.line, { bev: 0.006 }));
    // Belt casting with bolt heads.
    k.add(hull([[-h * 1.02, -0.14, 0.13, 0.04, 0.13], [-h * 0.6, -0.17, 0.2, 0.03, 0.15], [h * 0.6, -0.17, 0.2, 0.03, 0.15], [h * 1.02, -0.14, 0.13, 0.04, 0.13]], S, { axis: 'z', cut: 0.3 }));
    pair(k, (q) => {
      q.add(stud(0.02), at([0.19, 0.09, h * 0.62]));
      q.add(gear(w * 1.12, 12, 0.05, GM, BR), facing([0, -0.1, h - w * 0.62], [0, 0, 1]));
      // Skirt plate that hangs in front of the hip joint.
      const top = h * 0.42, wide = h * 0.62 + w * 0.5;
      q.add(slab([[0.05, top], [0.07, top + wide * 0.45], [0.02, top + wide], [-0.12, top + wide * 0.96], [-0.19, top + wide * 0.45], [-0.13, top]], 0.045, D.plate, { edge: S }), facing([w * 1.12, 0.02, 0], [1, 0.16, 0.16]));
      q.add(tube([[-0.12, 0.0, h * 0.7], [-0.19, 0.12, h * 0.75], [-0.14, 0.26, h * 0.6]], 0.028, HO));
    });
    k.add(hull([[-0.24, -0.24, -0.1, -0.13, 0.13], [0.1, -0.26, -0.1, -0.17, 0.17]], GM));
    put('pelvis', 'hips', k);
  }
  function waist() {
    const [rx, rz] = D.waist, k = bellows(-0.1, 0.52, 5, rx, rz, U, GM, 0.84);
    // Two stomach plates ride on the bellows.
    for (const [y, s] of [[0.09, 0.8], [0.25, 0.92]]) k.add(hull([[y - 0.055, rx * 0.7, rx + 0.035, -rz * 0.42 * s, rz * 0.42 * s], [y + 0.055, rx * 0.7, rx + 0.05, -rz * 0.55 * s, rz * 0.55 * s]], S, { cut: 0.34 }));
    pair(k, (q) => { q.add(tube([[rx * 0.55, -0.1, rz * 0.8], [rx * 0.95, 0.06, rz * 0.98], [rx * 0.95, 0.3, rz * 1.02], [rx * 0.5, 0.48, rz * 0.8]], 0.03, HO)); q.add(tube([[rx * 0.2, -0.1, rz], [rx * 0.35, 0.1, rz * 1.18], [rx * 0.35, 0.3, rz * 1.18], [rx * 0.2, 0.48, rz]], 0.022, CU)); });
    put('spine', 'waist', k);
  }
  function chest() {
    const [lo, hi0] = D.chest, sz = f.shoulder[2], sy = f.shoulder[1], hi = Math.min(hi0, sz - 0.24), k = new Clay();
    // Dark frame: narrow at the belt, wide under the shoulders.
    k.add(hull([[0.0, -0.18, 0.2, -lo * 0.72, lo * 0.72], [0.14, -0.24, 0.27, -lo, lo], [sy - 0.12, -0.28, 0.3, -hi, hi], [sy + 0.08, -0.24, 0.25, -hi * 0.9, hi * 0.9], [sy + 0.14, -0.18, 0.12, -hi * 0.6, hi * 0.6]], U, { cut: 0.22 }));
    // Lower lip: a cast sill under the breastplate.
    k.add(hull([[-lo * 0.78, -0.1, 0.2, -0.06, 0.04], [-lo * 0.4, -0.1, 0.3, -0.08, 0.05], [lo * 0.4, -0.1, 0.3, -0.08, 0.05], [lo * 0.78, -0.1, 0.2, -0.06, 0.04]], GM, { axis: 'z' }));
    for (let i = 0; i < 6; i++) { const y = 0.13 + i * 0.07, z = (lo + (hi - lo) * (y / sy)) * 0.6; k.add(hull([[-z, 0.26, 0.325, y - 0.018, y + 0.018], [z, 0.26, 0.325, y - 0.018, y + 0.018]], i % 3 === 1 ? S : GM, { axis: 'z', bev: 0 })); }
    pair(k, (q) => {
      // Ribs wrap round from the breastplate to the back, with dark air between them.
      for (let i = 0; i < 4; i++) {
        const y = 0.12 + i * 0.115, u = i / 3.2, z = (lo + (hi - lo) * u) + 0.012;
        q.add(loft([[0.335, z * 0.62, 0.05], [0.31, z * 0.94, 0.05], [0.14, z + 0.035, 0.042], [-0.1, z + 0.035, 0.036], [-0.26, z * 0.9, 0.03]].map(([x, zz, h], j) => { const n = [[0.8, 0.5], [0.7, 0.7], [0.1, 1], [-0.1, 1], [-0.7, 0.7]][j], a = unit([n[0], 0, n[1]]), t = 0.022, yy = y + (j < 2 ? 0 : (j - 1) * 0.012); return [[0, -h, 0], [1, -h * 0.75, 0], [1, h * 0.75, 0], [0, h, 0]].map(([o, v]) => [x + a[0] * t * (o ? 1 : -1.6), yy + v, zz + a[2] * t * (o ? 1 : -1.6)]); }), i % 2 ? S : GM, { flow: true }));
      }
      // Shoulder yoke: a sloping cast arm that carries the joint, with a painted cap.
      const a = hi * 0.36, b = sz - 0.2;
      q.add(hull([[a, -0.2, 0.24, sy + 0.1, sy + 0.2], [hi * 0.8, -0.24, 0.29, sy + 0.0, sy + 0.2], [b, -0.2, 0.24, sy - 0.1, sy + 0.15]], S, { axis: 'z', cut: 0.24 }));
      q.add(hull([[a + 0.05, -0.12, 0.17, sy + 0.18, sy + 0.235], [hi * 0.8, -0.16, 0.22, sy + 0.18, sy + 0.24], [b - 0.03, -0.13, 0.17, sy + 0.12, sy + 0.195]], D.plate, { axis: 'z', cut: 0.3 }));
      q.add(stud(0.024, 0.02, BR), facing([0.275, sy + 0.08, hi * 0.92], [1, 0.1, 0.1]));
      q.add(rod([0, sy, sz - 0.2], 0.15, 0.16, U, 'z', 14));
      q.add(gear(0.185, 10, 0.055, GM, S), facing([0, sy, sz - 0.19], [0, 0, 1]));
      // A pair of rams steadies the head.
      q.add(tube([[0.1, sy + 0.14, 0.16], [0.085, f.neck - 0.04, 0.1]], 0.026, GM)).add(tube([[0.085, f.neck - 0.05, 0.102], [0.07, f.neck + 0.09, 0.075]], 0.015, C));
    });
    // Neck and collar.
    k.add(bellows(sy + 0.08, f.neck + 0.05, 3, 0.115, 0.115, U, GM, 0.86));
    const cy = sy + 0.17, tall = { heavy: 0.1, round: 0.08, slim: 0.09, officer: 0.15 }[kind];
    pair(k, (q) => q.add(bend([[0.2, cy - 0.05], [0.245, cy - 0.05], [0.262, cy + tall], [0.232, cy + tall + 0.012], [0.205, cy + tall]], 24, 180, [U, D.collar, D.line, D.line, U], { sx: 0.96, sz: 1.04, n: 9 })));
    engine(k, sy);
    pack(k, sy);
    put('ribs', 'chest', k);
  }
  /** Top of the engine, standing open behind the breastplate. */
  function engine(k, sy) {
    if (look.engine === 'six') {
      const wide = Math.min(0.31, f.shoulder[2] * 0.42);
      k.add(hull([[-wide - 0.05, 0.18, 0.36, sy - 0.06, sy + 0.1], [wide + 0.05, 0.18, 0.36, sy - 0.06, sy + 0.1]], GM, { axis: 'z' }));
      for (let i = 0; i < 6; i++) { const z = ((i - 2.5) / 2.5) * wide; k.add(lathe([[0.03, sy + 0.08, S], [0.034, sy + 0.13, S], [0.046, sy + 0.16, BR], [0.044, sy + 0.185, BR], [0.028, sy + 0.18, G], [0, sy + 0.17, G]], { sides: 10, axis: 'y', at: [0.285, 0, z] })); }
    } else {
      k.add(hull([[-0.15, 0.16, 0.35, sy - 0.05, sy + 0.1], [0.15, 0.16, 0.35, sy - 0.05, sy + 0.1]], GM, { axis: 'z' }));
      const M = facing([0.29, sy + 0.1, 0], [0.42, 0.9, 0]);
      k.add(lathe([[0.15, -0.04, S], [0.15, 0.04, C], [0.132, 0.05, C], [0.126, 0.0, G], [0, 0.0, G]], { sides: 14, axis: 'x' }), M);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, b = a + 0.42; k.add(loft([[0.03, a - 0.2], [0.12, b - 0.16]].map(([r, q]) => [[0.0, q], [0.03, q + 0.32], [0.022, q + 0.36], [-0.006, q + 0.04]].map(([x, t]) => [x + 0.006, Math.cos(t) * r, Math.sin(t) * r])), S), M); }
      k.add(lathe([[0.036, 0, BR], [0.034, 0.045, BR], [0, 0.055, BR]], { sides: 10, axis: 'x' }), M);
      pair(k, (q) => q.add(finned(0.1, 0.2, 4, S, U), facing([0.24, sy + 0.02, 0.17], [0.15, 0.1, 1])));
    }
  }
  /** Back frame: radiator, rails and two silencers. */
  function pack(k, sy) {
    k.add(hull([[0.08, -0.4, -0.2, -0.24, 0.24], [sy + 0.02, -0.42, -0.2, -0.3, 0.3], [sy + 0.12, -0.36, -0.2, -0.24, 0.24]], GM));
    for (let i = -3; i <= 3; i++) k.add(hull([[0.16, -0.44, -0.38, i * 0.062 - 0.018, i * 0.062 + 0.018], [sy - 0.06, -0.455, -0.38, i * 0.062 - 0.018, i * 0.062 + 0.018]], i % 2 ? S : U, { bev: 0.006 }));
    pair(k, (q) => { q.add(lathe([[0, 0.02, S], [0.05, 0.02, S], [0.062, 0.05, C], [0.062, sy - 0.16, C], [0.04, sy - 0.1, C], [0.032, sy + 0.02, C], [0, sy + 0.02, G]], { sides: 10, axis: 'y', at: [-0.33, 0, 0.345] })); q.add(stud(0.02), facing([-0.41, sy + 0.04, 0.2], [-1, 0, 0])); });
  }

  // ---- Arms ----
  function arm() {
    const L = f.arm, g = D.fore[0] / 0.1, k = new Clay();
    k.add(lathe([[0, -0.13, U], [0.12, -0.13, U], [0.165 * g, -0.07, GM], [0.175 * g, 0.0, S], [0.165 * g, 0.07, GM], [0.12, 0.12, U], [0, 0.12, U]], { sides: 18, axis: 'z' }));
    k.add(dial(0.12 * g, 0.05, { cap: look.accent }), facing([0, 0, 0.1], [0, 0, 1]));
    k.add(dial(0.11 * g, 0.03, { cap: look.accent, plain: true }), facing([0, 0, -0.105], [0, 0, -1]));
    // Dark bone, a bright front plate and a slim back plate, tapering to the elbow.
    k.add(hull([[-0.08, -0.1 * g, 0.1 * g, -0.1 * g, 0.09 * g], [-0.34, -0.085 * g, 0.085 * g, -0.08 * g, 0.08 * g], [-L + 0.1, -0.06 * g, 0.06 * g, -0.065 * g, 0.065 * g], [-L, -0.04, 0.04, -0.05, 0.05]].reverse(), U));
    k.add(hull([[-L + 0.17, 0.02, 0.085 * g, -0.05 * g, 0.06 * g], [-0.36, 0.03, 0.115 * g, -0.075 * g, 0.075 * g], [-0.17, 0.03, 0.12 * g, -0.085 * g, 0.085 * g]], S));
    k.add(hull([[-L + 0.2, -0.1 * g, -0.03, -0.045 * g, 0.045 * g], [-0.2, -0.125 * g, -0.03, -0.07 * g, 0.07 * g]], GM));
    k.add(stud(0.018, 0.016, BR), facing([0.112 * g, -0.22, 0], [1, 0, 0]));
    // Fork that holds the elbow.
    for (const e of [-1, 1]) k.add(hull([[-L - 0.05, -0.05, 0.05, e * 0.1 * g - 0.02, e * 0.1 * g + 0.02], [-L + 0.14, -0.045, 0.045, e * 0.078 * g - 0.02, e * 0.078 * g + 0.02]], GM));
    both('upper', 'arm', k);
    // The elbow guard turns by half, so it never opens a gap.
    const q = new Clay();
    q.add(pin(0.075 * g, 0.22 * g, U));
    q.add(hull([[-0.11, -0.13 * g, -0.02, -0.055 * g, 0.055 * g], [0.0, -0.17 * g, -0.02, -0.075 * g, 0.075 * g], [0.1, -0.12 * g, -0.02, -0.055 * g, 0.055 * g]], kind === 'slim' ? B : S));
    for (const e of [-1, 1]) q.add(dial(0.095 * g, 0.035, { cap: look.accent, sides: 12, plain: e < 0 }), facing([0, 0, e * 0.115 * g], [0, 0, e]));
    both('elbow', 'elbow', q);
  }
  function forearm() {
    const L = f.fore, [a, b, d, w] = D.fore, k = new Clay();
    k.add(hull([[-L + 0.02, -0.05, 0.05, -0.05, 0.05], [-L + 0.16, -d * 0.62, d * 0.62, -d * 0.62, d * 0.62], [-0.24, -b * 0.72, b * 0.72, -b * 0.7, b * 0.7], [-0.02, -a * 0.6, a * 0.6, -a * 0.6, a * 0.6]], U));
    k.add(tube([[0.04, 0.0, -a * 0.5], [b * 0.86, -0.16, -b * 0.1], [d * 0.8, -L * 0.6, -d * 0.1], [0.03, -L + 0.08, -0.03]], 0.02, CU));
    if (kind === 'round') {
      // Two soft shells and a cuff.
      const o = []; for (let i = 0; i <= 7; i++) { const t = i / 7; o.push([a * 0.9 + (b * 1.04 - a * 0.9) * Math.pow(Math.sin(Math.PI * (0.12 + t * 0.76)), 0.8), -L + 0.13 + t * (L - 0.2), B]); }
      k.add(bendShell(o, 20, 200)).add(bendShell(o.map(([r, h]) => [r * 0.97, h, S]), 226, 352, S));
      k.add(lathe([[0.07, -L + 0.07, U], [0.122, -L + 0.07, T], [0.142, -L + 0.095, T], [0.142, -L + 0.135, T], [0.122, -L + 0.16, T], [0.07, -L + 0.16, U]], { sides: 16, axis: 'y' }));
    } else {
      const outer = [[-L + 0.13, -w * 0.86, w * 0.86, 0.02 - w * 0.2, w], [-L * 0.62, -d * 0.95, d * 0.95, 0.02 - d * 0.2, d], [-0.2, -b, b * 0.92, 0.02 - b * 0.2, b], [-0.05, -a * 1.05, a * 0.72, 0.0, a * 0.9]];
      k.add(hull(outer, D.plate, { cut: 0.24 }));
      k.add(hull(outer.map(([y, p, q, , o]) => [y - 0.005, p * 0.86, q * 0.86, -o * 0.92, -o * 0.36]), kind === 'officer' ? GM : D.plate, { cut: 0.3 }));
      if (kind !== 'officer') k.add(hull([[-L * 0.66, -d * 0.3, d * 0.34, -d * 0.98, -d * 0.8], [-0.24, -b * 0.36, b * 0.4, -b * 0.98, -b * 0.8]], S));
      // Slots in the fairing, seen from the front and from the side.
      for (let i = 0; i < 3; i++) { const y = -0.24 - i * 0.06; k.add(hull([[-0.022, 0, 0.012, 0, b * 0.5], [0.0, 0, 0.012, 0, b * 0.5]], G, { bev: 0 }), at([b * 0.93, y, b * 0.22])); }
      if (kind === 'heavy') { k.add(bendShell([[w * 0.98, -L + 0.09, S], [w * 1.06, -L + 0.11, S], [w * 1.06, -L + 0.17, S], [w * 0.98, -L + 0.19, S]], 0, 360, S, 0.06)); }
      if (kind === 'slim') {
        k.add(slab([[-L + 0.2, 0.01], [-0.3, 0.055], [0.12, 0.17], [0.14, 0.12], [-0.05, -0.03], [-L + 0.24, -0.03]], 0.035, B, { edge: IV }), facing([-0.06, 0, b * 0.72], [0, 0, 1]));
        k.add(lathe([[0.05, -L + 0.06, U], [0.088, -L + 0.06, IV], [0.094, -L + 0.1, IV], [0.082, -L + 0.12, U]], { sides: 14, axis: 'y' }));
      }
      if (kind === 'officer') {
        // Long glove: a flared cuff over a straight sleeve, three buttons.
        k.add(loft([[-L + 0.04, 0.09], [-L + 0.06, 0.1], [-L + 0.25, 0.152], [-L + 0.27, 0.146]].map(([y, r]) => Array.from({ length: 10 }, (_, i) => { const t = ((i + 0.5) / 10) * Math.PI * 2; return [Math.cos(t) * r, y + (i >= 4 && i <= 7 ? 0.0 : 0), Math.sin(t) * r]; })), W));
        k.add(lathe([[0.1, -L + 0.262, BR], [0.158, -L + 0.262, BR], [0.158, -L + 0.285, BR], [0.1, -L + 0.285, BR]], { sides: 14, axis: 'y' }));
        for (let i = 0; i < 3; i++) k.add(stud(0.02, 0.018, BR), facing([0.02, -0.18 - i * 0.085, b * 0.99], [0, 0, 1]));
      }
    }
    k.add(rod([0, -L + 0.02, 0], 0.07, 0.1, C, 'y', 12, U));
    both('lower', 'fore', k);
  }
  function bendShell(o, a, b, m = B, thick = 0.02) {
    const sec = [...o.map(([r, h]) => [r, h]), ...[...o].reverse().map(([r, h]) => [r - thick, h])];
    return bend(sec, a, b, m, { n: Math.max(6, Math.round((b - a) / 20)), soft: true, caps: b - a < 359 });
  }
  function hand() {
    const m = D.hand, slim = kind === 'slim' ? 0.9 : 1, k = new Clay();
    k.add(rod([0, -0.005, 0], 0.052, 0.07, GM, 'y', 10));
    k.add(hull([[-0.25, -0.128 * slim, 0.124 * slim, -0.045, 0.04], [-0.1, -0.12 * slim, 0.12 * slim, -0.05, 0.045], [-0.03, -0.065, 0.07, -0.04, 0.036]], kind === 'officer' ? W : GM, { cut: 0.3 }));
    // Back plate in the car's colour with two rivets; a dark pad on the palm.
    k.add(slab([[-0.045, -0.06], [-0.045, 0.06], [-0.12, 0.1 * slim], [-0.225, 0.1 * slim], [-0.225, -0.104 * slim], [-0.12, -0.1 * slim]], 0.03, D.glove, { edge: S }), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0.036]);
    for (const x of [-0.055, 0.055]) k.add(stud(0.014, 0.012, kind === 'officer' ? BR : S), facing([x * slim, -0.17, 0.066], [0, 0, 1]));
    k.add(hull([[-0.22, -0.095 * slim, 0.075 * slim, -0.062, -0.03], [-0.08, -0.07 * slim, 0.05 * slim, -0.062, -0.03]], kind === 'officer' ? IV : U, { bev: 0.012 }));
    k.add(hull([[-0.17, 0.05 * slim, 0.135 * slim, -0.07, 0.0], [-0.06, 0.04, 0.115 * slim, -0.055, 0.0]], m));
    both('palm', 'hand', k);
    // Fingers: three links each, a dark pin at every joint.
    const link = (len, w, t, end) => {
      const q = pin(t * 0.5, w * 0.94, kind === 'officer' ? S : U, 'x', 6);
      return q.add(hull([[-len + 0.002, -w * 0.4, w * 0.4, -t * (end ? 0.36 : 0.45), t * (end ? 0.36 : 0.45)], [-len * 0.6, -w / 2, w / 2, -t / 2, t / 2], [-0.018, -w / 2, w / 2, -t / 2, t / 2]], m, { cut: 0.28, bev: end ? 0.014 : 0.008 }));
    };
    for (let i = 0; i < 4; i++) for (const [n, name] of [[0, 'knuckle'], [1, 'joint'], [2, 'tip']]) both(`${name}${i}`, `${name}${i}`, link(FINGERS.links[i][n], 0.058 * slim, n === 2 ? 0.058 : 0.064, n === 2));
    both('thumb', 'thumb', link(FINGERS.thumb[0], 0.066, 0.072, false));
    both('thumbTip', 'thumbTip', link(FINGERS.thumb[1], 0.062, 0.064, true));
  }

  // ---- Legs ----
  function thigh() {
    const L = f.thigh, [a, b, d] = D.thigh, k = new Clay();
    k.add(pin(a * 0.95, a * 1.6, U, 'z', 14));
    for (const e of [-1, 1]) k.add(dial(a * 0.98, 0.04, { cap: look.accent, plain: e < 0 }), facing([0, 0, e * a * 0.8], [0, 0, e]));
    k.add(hull([[-L + 0.02, -0.06, 0.055, -0.07, 0.07], [-L + 0.16, -d * 0.75, d * 0.7, -d * 0.72, d * 0.72], [-0.3, -b * 0.85, b * 0.8, -b * 0.75, b * 0.75], [-0.04, -a * 0.7, a * 0.7, -a * 0.7, a * 0.7]], U));
    // Front plate, swelling and then drawing in to the knee, over two bright side rails.
    const face = [[-L + 0.21, 0.02, d * 1.05, -d * 0.74, d * 0.74], [-L * 0.62, 0.03, b * 1.12, -b * 0.88, b * 0.88], [-0.26, 0.03, b * 1.16, -b * 0.9, b * 0.9], [-0.13, 0.02, a * 1.0, -a * 0.72, a * 0.72]];
    k.add(hull(face, D.plate, { cut: 0.3 }));
    k.add(hull(face.map(([y, , x, z0, z1]) => [y - 0.02, -x * 0.35, x * 0.45, z0 * 1.16, z1 * 1.16]), S, { cut: 0.2 }));
    k.add(hull([[-L + 0.24, -d * 1.05, -0.02, -d * 0.6, d * 0.6], [-0.3, -b * 1.15, -0.02, -b * 0.72, b * 0.72], [-0.14, -a, -0.02, -a * 0.6, a * 0.6]], GM));
    const x = b * 1.12;
    if (kind === 'officer') k.add(hull([[-L + 0.23, x * 0.8, d * 1.05 + 0.012, -0.02, 0.02], [-L * 0.62, x * 0.8, x + 0.012, -0.022, 0.022], [-0.26, x * 0.8, x + 0.022, -0.022, 0.022]], BR, { bev: 0.005 }));
    else if (kind === 'slim') k.add(hull([[-L + 0.34, x * 0.7, x * 0.97, -0.012, 0.012], [-0.3, x * 0.7, x * 1.09, -0.022, 0.022]], IV, { bev: 0.005 }));
    else for (let i = 0; i < 3; i++) k.add(hull([[-0.011, 0, 0.02, -b * 0.42, b * 0.42], [0.011, 0, 0.02, -b * 0.42, b * 0.42]], G, { bev: 0 }), at([x - 0.002, -L * 0.62 + 0.05 - i * 0.05, 0]));
    k.add(stud(0.018, 0.014, S), facing([x * 1.02, -0.2, b * 0.55], [1, 0, 0])).add(stud(0.018, 0.014, S), facing([x * 1.02, -0.2, -b * 0.55], [1, 0, 0]));
    both('femur', 'thigh', k);
    // Knee guard on its own half-turning bone.
    const r = D.knee, q = new Clay();
    q.add(pin(r * 0.8, r * 1.96, U, 'z', 12));
    q.add(hull([[-0.15, r * 0.2, r * 0.95, -r * 0.5, r * 0.5], [-0.03, r * 0.2, r * 1.5, -r * 0.92, r * 0.92], [0.07, r * 0.2, r * 1.45, -r * 0.86, r * 0.86], [0.15, r * 0.2, r * 0.9, -r * 0.5, r * 0.5]], kind === 'round' ? C : kind === 'slim' ? C : S, { cut: 0.34 }));
    q.add(dial(r * 0.42, 0.02, { rim: D.line === IV ? IV : look.accent, cap: U, sides: 12 }), facing([r * 1.46, 0.01, 0], [1, 0.05, 0]));
    for (const e of [-1, 1]) q.add(dial(r * 0.92, 0.04, { cap: look.accent, plain: e < 0 }), facing([0, 0, e * r * 0.98], [0, 0, e]));
    both('knee', 'knee', q);
  }
  function shin() {
    const L = f.shin, [a, b, d, w] = D.shin, k = new Clay();
    k.add(hull([[-L - 0.01, -0.07, 0.07, -0.07, 0.07], [-L + 0.16, -d * 0.7, d * 0.7, -d * 0.7, d * 0.7], [-0.3, -b * 0.8, b * 0.75, -b * 0.8, b * 0.8], [-0.02, -a * 0.7, a * 0.6, -a * 0.75, a * 0.75]], U));
    const calf = kind === 'officer' ? -0.24 : -0.3;
    const face = [[-L + 0.09, 0.0, w * 1.05, -w * 0.86, w * 0.86], [-L + 0.22, 0.02, d * 1.05, -d * 0.8, d * 0.8], [calf - 0.08, 0.02, b * 1.06, -b * 0.84, b * 0.84], [calf + 0.04, 0.02, b * 1.02, -b * 0.8, b * 0.8], [-0.12, 0.02, a * 0.95, -a * 0.6, a * 0.6]];
    k.add(hull(face, D.plate, { cut: 0.3 }));
    // Calf casting behind, and bright rails that show at both edges of the front plate.
    k.add(hull(face.map(([y, , x, z0, z1]) => [y + 0.02, -x * 1.02, x * 0.5, z0 * 1.17, z1 * 1.17]), GM, { cut: 0.3 }));
    k.add(hull([[-L + 0.24, d * 0.7, d * 1.05 + 0.022, -0.02, 0.02], [calf - 0.06, b * 0.8, b * 1.06 + 0.024, -0.034, 0.034], [-0.17, a * 0.7, a + 0.01, -0.026, 0.026]], D.line, { bev: 0.006 }));
    if (kind === 'heavy' || kind === 'round') for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.add(hull([[-0.011, 0, 0.016, -0.03, 0.03], [0.011, 0, 0.016, -0.03, 0.03]], G, { bev: 0 }), at([d * 1.05 + 0.008, -L + 0.36 - i * 0.045, e * d * 0.42]));
    if (kind === 'officer') k.add(bendShell([[b * 1.16, -0.2], [b * 1.24, -0.19], [b * 1.3, -0.12], [b * 1.2, -0.115]], 0, 360, MAT.leather, 0.03));
    // Ankle cuff.
    k.add(hull([[-L + 0.035, -w * 0.9, w * 1.1, -w * 0.92, w * 0.92], [-L + 0.1, -w * 0.98, w * 1.12, -w * 0.96, w * 0.96]], kind === 'slim' ? C : S, { cut: 0.34 }));
    both('tibia', 'shin', k);
  }
  function foot() {
    const s = f.sole, [w, toe, heel] = D.foot, k = new Clay(), lift = kind === 'slim' ? 0.05 : 0;
    // Dark sole with a bright welt, a heel block and a spur.
    k.add(hull([[-heel, -s, -s + 0.05, -w * 0.62, w * 0.62], [-0.08, -s, -s + 0.055, -w * 0.72, w * 0.72], [0.2, -s, -s + 0.05, -w, w], [toe * 0.66, -s, -s + 0.05, -w * 0.96, w * 0.96]], MAT.rubber, { axis: 'x', bev: 0.01 }));
    k.add(hull([[-heel + 0.02, -s + 0.04, -0.02 + lift, -w * 0.6, w * 0.6], [-heel + 0.13, -s + 0.04, 0.02 + lift, -w * 0.62, w * 0.62], [-0.02, -s + 0.04, 0.0, -w * 0.6, w * 0.6]], GM, { axis: 'x' }));
    k.add(hull([[-heel - 0.07, -s + 0.1, -s + 0.17, -0.022, 0.022], [-heel + 0.06, -s + 0.06, 0.0 + lift, -0.045, 0.045]], look.accent, { axis: 'x', bev: 0.008 }));
    // Instep: a sloping painted cover.
    k.add(hull([[-0.06, -s + 0.04, 0.05, -w * 0.62, w * 0.62], [0.08, -s + 0.04, 0.04, -w * 0.72, w * 0.72], [toe * 0.56, -s + 0.04, -s + 0.125, -w * 0.9, w * 0.9]], D.plate, { axis: 'x', cut: 0.34 }));
    k.add(hull([[toe * 0.54, -s + 0.03, -s + 0.14, -w * 0.96, w * 0.96], [toe * 0.66, -s + 0.03, -s + 0.13, -w * 0.98, w * 0.98]], S, { axis: 'x', cut: 0.3, bev: 0.012 }));
    // Two toes with a gap between them.
    for (const e of [-1, 1]) { const z = e * w * 0.5, n = kind === 'slim' ? 0.5 : 0.8; k.add(hull([[toe * 0.64, -s + 0.004, -s + 0.115, z - w * 0.43, z + w * 0.43], [toe * 0.88, -s + 0.004, -s + 0.1, z - w * 0.4, z + w * 0.4], [toe * 1.06, -s + 0.004, -s + 0.05, z - w * 0.4 * n + (kind === 'slim' ? -e * w * 0.12 : 0), z + w * 0.4 * n + (kind === 'slim' ? -e * w * 0.12 : 0)]], kind === 'officer' ? MAT.black : kind === 'round' ? C : S, { axis: 'x', cut: 0.36 })); }
    k.add(pin(0.085, w * 1.32, U));
    for (const e of [-1, 1]) k.add(dial(0.09, 0.04, { cap: look.accent, sides: 12, plain: e < 0 }), facing([0, 0.0, e * w * 0.66], [0, 0, e]));
    both('boot', 'foot', k);
  }

  // ---- Pistons: a sleeve on one bone, a rod on the other, each looking at its partner ----
  function rams() {
    for (const [name, r] of Object.entries(ramTable(f))) {
      const t = r.r, q = pin(t * 1.25, t * 2.6, GM, 'z', 8);
      q.add(lathe([[0, 0, GM], [t * 0.8, -0.01, GM], [t, -0.05, GM], [t, -r.sleeve + 0.05, GM], [t * 1.22, -r.sleeve + 0.045, r.tip ?? BR], [t * 1.22, -r.sleeve, r.tip ?? BR], [0, -r.sleeve, U]].reverse(), { sides: 7, axis: 'y' }));
      both(`${name}Sleeve`, `${name}Sleeve`, q);
      const p = pin(t * 0.95, t * 2, S, 'z', 7);
      p.add(lathe([[0, -r.rod, C], [t * 0.55, -r.rod, C], [t * 0.55, 0, C], [0, 0, C]], { sides: 6, axis: 'y' }));
      both(`${name}Rod`, `${name}Rod`, p);
    }
  }
}

/** Link lengths, index finger first, and the thumb. Shared with the bones. */
export const FINGERS = {
  x: [0.095, 0.032, -0.032, -0.095], y: [-0.238, -0.25, -0.246, -0.226],
  links: [[0.115, 0.082, 0.066], [0.125, 0.092, 0.07], [0.115, 0.084, 0.066], [0.092, 0.066, 0.058]], thumb: [0.13, 0.1], root: [0.112, -0.085, -0.03],
};
/** Where each piston is pinned: [bone, point] twice, for the left side. */
export function ramTable(f) {
  const g = f.girth ?? 1, A = f.arm, S1 = f.shin;
  return {
    side: { a: ['hips', [0.02, 0.08, f.hip * 0.8]], b: ['chest', [0.02, 0.12, f.hip * 0.86 * g]], r: 0.042, sleeve: 0.36, rod: 0.42 },
    bicep: { a: ['arm', [0.1 * g, -A * 0.42, -0.02]], b: ['fore', [0.085 * g, -0.16, -0.03]], r: 0.03, sleeve: 0.24, rod: 0.3 },
    ankle: { a: ['shin', [0.13 * g, -S1 + 0.2, 0]], b: ['foot', [0.17, -0.01, 0]], r: 0.03, sleeve: 0.16, rod: 0.2 },
    calf: { a: ['thigh', [-0.13 * g, -f.thigh * 0.5, 0]], b: ['shin', [-0.13 * g, -0.22, 0]], r: 0.036, sleeve: 0.34, rod: 0.4 },
  };
}
