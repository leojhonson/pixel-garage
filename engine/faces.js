// Four heads. Each returns named pieces; eyes are separate so that they can blink, and behind every
// eye lies a dim slit, which is what a closed eye looks like.
import { turn } from './math.js';
import { MAT } from './palette.js';
import { at, bellows, bend, dial, facing, hull, lathe, loft, slab, stud } from './forge.js';
import { ball, block, Clay, panels, pipe, rod, skin } from './solids.js';

const U = MAT.under, G = MAT.grille, GM = MAT.gunmetal, S = MAT.steel, C = MAT.chrome, B = MAT.body, BR = MAT.brass, T = MAT.trim, IV = MAT.ivory, K = MAT.black, DIM = MAT.gunmetal;
const FLIP = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0];
const pair = (c, make) => { const h = new Clay(); make(h); return c.add(h).add(h, FLIP); };
const max = Math.max, abs = Math.abs;
/** Egg-shaped field; p above 2 squares its shoulders. */
const egg = (o, r, p = 2) => { const k = Math.min(...r); return (x, y, z) => (Math.pow(Math.pow(abs((x - o[0]) / r[0]), p) + Math.pow(abs((y - o[1]) / r[1]), p) + Math.pow(abs((z - o[2]) / r[2]), p), 1 / p) - 1) * k; };
/** Pressed shell: a thin skin with openings cut out along true edges and colours laid into it. */
function pressed(field, open, inlays, { cell = 0.05, thick = 0.035, paint = B } = {}) {
  const n = Math.ceil(0.42 / cell) * cell;
  const c = panels(skin(field, [-0.5, -0.1, -n], [0.5, 0.85, n], cell, true), [['waste', open], ['all', null]], { thick, paint, back: U, inlays: inlays.map(([f, m]) => [/./, f, m]) }).all;
  // Nobody sees the inside of a helmet: drop the inner skin, keep the rims.
  const o = new Clay(), seen = new Map(), P = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
  const take = (i) => { if (!seen.has(i)) seen.set(i, o.vert(P(c.pos, i), P(c.nor, i))); return seen.get(i); };
  for (let k = 0; k < c.mat.length; k++) {
    const [a, b, d] = [0, 1, 2].map((j) => c.idx[k * 3 + j]), n = P(c.nor, a), p = P(c.pos, a), q = [p[0], p[1] - 0.3, p[2]];
    if (c.mat[k] !== U || (n[0] * q[0] + n[1] * q[1] + n[2] * q[2]) / Math.hypot(...q) > -0.55) o.tri(take(a), take(b), take(d), c.mat[k]);
  }
  return o;
}
/** Outlines of side plates are drawn as [up, forward]; seen from the side, forward is the other way. */
const fore = (o) => o.map(([y, x]) => [y, -x]);
const shelf = (x, a) => at(x, turn(a));

export const HEADS = {
  // Racing helmet: low dome with a stripe, deep brow, cheek guards and a slotted chin.
  racer() {
    const o = [-0.03, 0.29, 0], dome = egg(o, [0.29, 0.285, 0.255], 2.3), mouth = (x, y, z) => max(0.03 - x, y - 0.335 - z * z * 0.6, abs(z) - 0.2 + max(0, 0.2 - y) * 0.25);
    const c = pressed(dome, (x, y, z) => Math.min(y - 0.09 - max(0, -x) * 0.1, mouth(x, y, z)), [
      [(x, y, z) => mouth(x, y, z) - 0.022, C], [(x, y, z) => z - 0.04, IV], [(x, y, z) => z - 0.055, G], [(x, y, z) => z - 0.073, B], [(x, y, z) => z - 0.094, IV]]);
    // Face frame and brow.
    c.add(hull([[0.03, -0.16, 0.12, -0.13, 0.13], [0.16, -0.18, 0.165, -0.2, 0.2], [0.36, -0.16, 0.16, -0.19, 0.19]], U));
    c.add(hull([[-0.2, 0.05, 0.19, 0.335, 0.37], [-0.12, 0.05, 0.27, 0.325, 0.375], [0.12, 0.05, 0.27, 0.325, 0.375], [0.2, 0.05, 0.19, 0.335, 0.37]], B, { axis: 'z' }), shelf([0.012, 0.0, 0], -2));
    c.add(hull([[-0.13, 0.2, 0.29, 0.318, 0.332], [0.13, 0.2, 0.29, 0.318, 0.332]], C, { axis: 'z', bev: 0.004 }));
    // Chin: two layers with three slots.
    c.add(hull([[-0.025, 0.0, 0.16, -0.075, 0.075], [0.05, -0.02, 0.215, -0.115, 0.115], [0.135, -0.02, 0.205, -0.125, 0.125], [0.17, 0.0, 0.17, -0.1, 0.1]], S, { cut: 0.3 }));
    for (const z of [-0.055, 0, 0.055]) c.add(hull([[0.035, 0.17, 0.219, z - 0.014, z + 0.014], [0.12, 0.17, 0.214, z - 0.014, z + 0.014]], G, { bev: 0.004 }));
    c.add(hull([[0.17, 0.1, 0.195, -0.022, 0.022], [0.32, 0.1, 0.18, -0.02, 0.02]], S));
    pair(c, (q) => {
      q.add(slab(fore([[0.2, -0.1], [0.17, 0.08], [0.09, 0.15], [-0.01, 0.12], [0.03, -0.05], [0.1, -0.12]]), 0.035, B, { edge: S }), facing([0.075, 0.02, 0.175], [0.3, 0, 1]));
      q.add(dial(0.105, 0.05, { cap: BR, rim: BR }), facing([-0.03, 0.25, 0.225], [0, 0, 1]));
      q.add(hull([[-0.13, -0.02, 0.025, 0.02, 0.06], [0.03, -0.03, 0.045, 0.02, 0.09], [0.15, -0.02, 0.02, 0.02, 0.06]], B, { axis: 'x' }), at([-0.08, 0.47, 0.15], turn(-14, 34)));
      q.add(block(0.158, 0.25, 0.092, 0.02, 0.018, 0.11, DIM));
      q.add(stud(0.016, 0.014, BR), facing([0.115, 0.07, 0.2], [0.3, 0, 1]));
    });
    const eye = (e) => new Clay().add(loft([0.16, 0.182].map((x) => [[0.226, 0.05], [0.216, 0.09], [0.224, 0.14], [0.262, 0.152], [0.296, 0.14], [0.3, 0.05], [0.262, 0.036]].map(([y, z]) => [x, y, z * e])), MAT.eye));
    return { skull: c, eyeL: eye(1), eyeR: eye(-1) };
  },

  // Round helmet with two big lamps for eyes, lids that give them a look, and a small smile.
  sweet() {
    const face = (x, y, z) => max(0.02 - x, (Math.hypot((y - 0.25) / 0.2, z / 0.285) - 1) * 0.2);
    const c = pressed(egg([-0.02, 0.29, 0], [0.32, 0.3, 0.325], 2.15), (x, y, z) => Math.min(face(x, y, z), y - 0.045), [
      [(x, y, z) => face(x, y, z) - 0.028, C], [(x, y, z) => max(abs(z) - 0.03, 0.02 - y), T], [(x, y) => y - 0.085 - x * 0.05, T]], { cell: 0.0525 });
    c.add(lathe([[0, -0.01, U], [0.2, -0.01, U], [0.24, 0.02, S], [0.24, 0.05, S], [0.2, 0.07, U], [0, 0.07, U]], { sides: 18, axis: 'y' }));
    // Dark face bowl, chin plate with the smile, warm cheeks.
    c.add(new Clay().add(lathe([[0, 0.05, G], [0.27, 0.04, G], [0.2, -0.3, G]].reverse(), { sides: 20, axis: 'x' }), [1, 0, 0, 0.13, 0, 0.72, 0, 0.255, 0, 0, 1, 0]));
    c.add(hull([[0.055, 0.1, 0.235, -0.12, 0.12], [0.105, 0.1, 0.25, -0.15, 0.15], [0.165, 0.1, 0.215, -0.13, 0.13]], S, { cut: 0.34 }));
    c.add(pipe([[0.246, 0.14, -0.075], [0.256, 0.112, -0.045], [0.262, 0.1, 0], [0.256, 0.112, 0.045], [0.246, 0.14, 0.075]], 0.0125, G, 6));
    pair(c, (q) => {
      const M = facing([0.19, 0.275, 0.122], [1, 0.02, 0.1]);
      q.add(lathe([[0.112, -0.08, GM], [0.118, 0.045, C], [0.108, 0.062, C], [0.094, 0.05, G], [0, 0.045, G]], { sides: 20, axis: 'x' }), M);
      q.add(block(0.052, -0.02, 0, 0.012, 0.016, 0.13, DIM), M);
      // Painted lid over the top of each lamp.
      q.add(bend([[0.106, -0.05], [0.142, -0.05], [0.142, 0.07], [0.128, 0.085], [0.106, 0.075]], -62, 74, B, { n: 9, soft: true }), [0, 1, 0, 0.19, Math.cos(0.12), 0, Math.sin(-0.12), 0.275, Math.sin(0.12), 0, Math.cos(0.12), 0.122]);
      q.add(dial(0.105, 0.06, { rim: C, wall: T, cap: T, sides: 18 }), facing([-0.02, 0.25, 0.285], [0, 0, 1]));
      q.add(lathe([[0.034, 0, MAT.copper], [0.028, 0.014, MAT.copper], [0, 0.018, MAT.copper]], { sides: 10, axis: 'x' }), facing([0.212, 0.152, 0.185], [0.75, 0, 0.65]));
    });
    c.add(bellows(0.57, 0.63, 2, 0.034, 0.034, U, C));
    const aerial = pipe([[0, 0.4, 0], [0, 0.62, 0], [-0.012, 0.69, 0], [-0.035, 0.755, 0]], 0.014, C, 6).add(ball([-0.045, 0.79, 0], 0.045, MAT.red, 10));
    const eye = (e) => new Clay().add(lathe([[0.092, 0, MAT.eye], [0.08, 0.02, MAT.eye], [0, 0.034, MAT.eye]], { sides: 18, axis: 'x' }), facing([0.235, 0.276, 0.1265 * e], [1, 0.02, 0.1 * e]));
    return { skull: c, aerial, eyeL: eye(1), eyeR: eye(-1) };
  },

  // Swept helmet: a narrow visor, a pointed faceplate, crest and cheek blades running back.
  slim() {
    const e = egg([0, 0.3, 0], [0.235, 0.285, 0.185], 2.2), lean = (x, y) => x + max(-0.1, y - 0.25) * 0.42, dome = (x, y, z) => e(lean(x, y), y, z) * 0.92;
    const slot = (x, y, z) => max(0.02 - x, y - 0.345 + z * 0.22, max(0.225 - y - z * 0.1, 0) > 0 ? abs(z) - 0.085 + (0.225 - y) * 0.1 : abs(z) - 0.19);
    const c = pressed(dome, (x, y, z) => Math.min(slot(x, y, z), y - 0.06 - max(0, -x) * 0.25), [
      [(x, y, z) => slot(x, y, z) - 0.018, C], [(x, y, z) => max(z - 0.028, 0.36 - y), IV], [(x, y, z) => max(z - 0.04, 0.34 - y), G]], { cell: 0.036, thick: 0.03 });
    c.add(hull([[0.08, -0.12, 0.15, -0.09, 0.09], [0.2, -0.14, 0.185, -0.15, 0.15], [0.36, -0.14, 0.13, -0.14, 0.14]], G));
    // Faceplate: a keel down the middle, two slanted slots, a pointed chin.
    c.add(loft([[-0.03, 0.03, 0.135], [0.03, 0.065, 0.175], [0.13, 0.092, 0.2], [0.215, 0.085, 0.2], [0.24, 0.05, 0.185]].map(([y, w, x]) => [[x + 0.028, y, 0], [x, y, w * 0.5], [x - 0.06, y, w], [x - 0.12, y, w], [x - 0.12, y, -w], [x - 0.06, y, -w], [x, y, -w * 0.5]]), S));
    c.add(hull([[0.2, 0.12, 0.215, -0.012, 0.012], [0.345, 0.1, 0.175, -0.02, 0.02]], S));
    pair(c, (q) => {
      q.add(slab([[0.012, -0.04], [0.026, 0.04], [0.008, 0.045], [-0.008, -0.035]], 0.012, G, { rim: 0.003 }), facing([0.196, 0.13, 0.05], [1, 0, 0.55]));
      q.add(slab([[0.012, -0.03], [0.026, 0.035], [0.008, 0.04], [-0.008, -0.025]], 0.012, G, { rim: 0.003 }), facing([0.19, 0.08, 0.045], [1, 0, 0.55]));
      // Cheek blade, ear disc, swept fin.
      q.add(slab(fore([[0.21, -0.06], [0.16, 0.12], [0.03, 0.15], [-0.03, 0.11], [0.06, -0.02], [0.15, -0.12]]), 0.028, B, { edge: C }), facing([0.03, 0.03, 0.14], [0.22, 0, 1]));
      q.add(dial(0.08, 0.045, { rim: C, cap: MAT.amber }), facing([-0.035, 0.27, 0.165], [0, 0, 1]));
      q.add(slab(fore([[-0.045, 0.02], [0.035, 0.035], [0.055, -0.1], [-0.02, -0.33], [-0.05, -0.18]]), 0.022, B, { edge: C, rim: 0.012 }), facing([-0.03, 0.27, 0.195], [0.12, 0, 1]));
      q.add(block(0.18, 0.28, 0.085, 0.02, 0.014, 0.1, DIM));
    });
    // Crest.
    const crest = (m, g, t) => loft([-t, t].map((z) => [[0.13, 0.5], [0.05, 0.59 + g], [-0.14, 0.655 + g], [-0.34, 0.6 + g], [-0.44, 0.45 + g], [-0.3, 0.4], [-0.2, 0.36]].map(([x, y]) => [x, y, z])), m);
    c.add(crest(B, -0.012, 0.022)).add(loft([-0.032, 0.032].map((z) => [[0.125, 0.52], [0.045, 0.597], [-0.14, 0.665], [-0.345, 0.61], [-0.46, 0.44], [-0.43, 0.44], [-0.325, 0.575], [-0.14, 0.625], [0.055, 0.56]].map(([x, y]) => [x, y, z])), IV));
    const eye = (s) => new Clay().add(loft([0.17, 0.2].map((x) => [[0.27, 0.034], [0.258, 0.075], [0.274, 0.125], [0.308, 0.148], [0.316, 0.11], [0.304, 0.04]].map(([y, z]) => [x - z * 0.22, y, z * s])), MAT.eye));
    return { skull: c, eyeL: eye(1), eyeR: eye(-1) };
  },

  // Square jaw under a peaked cap folded from sheet metal.
  cadet() {
    const c = hull([[0.02, -0.15, 0.1, -0.12, 0.12], [0.1, -0.18, 0.15, -0.18, 0.18], [0.36, -0.2, 0.17, -0.19, 0.19], [0.42, -0.18, 0.15, -0.18, 0.18]], GM);
    // Face: jaw, upper lip plate, nose guard, dark eye band.
    c.add(hull([[0.2, 0.1, 0.182, -0.165, 0.165], [0.35, 0.1, 0.19, -0.17, 0.17]], G, { bev: 0.006 }));
    c.add(hull([[-0.03, 0.0, 0.165, -0.085, 0.085], [0.02, -0.02, 0.205, -0.13, 0.13], [0.09, -0.02, 0.205, -0.145, 0.145]], S, { cut: 0.3 }));
    c.add(hull([[0.1, 0.0, 0.19, -0.15, 0.15], [0.19, 0.0, 0.215, -0.13, 0.13], [0.205, 0.0, 0.2, -0.12, 0.12]], S, { cut: 0.3 }));
    c.add(hull([[-0.075, 0.19, 0.212, 0.05, 0.064], [0.075, 0.19, 0.212, 0.05, 0.064]], G, { axis: 'z', bev: 0.003 }));
    c.add(hull([[0.19, 0.12, 0.225, -0.028, 0.028], [0.36, 0.12, 0.2, -0.02, 0.02]], S));
    pair(c, (q) => {
      q.add(slab(fore([[0.32, -0.09], [0.3, 0.05], [0.14, 0.1], [-0.01, 0.08], [0.0, -0.06], [0.16, -0.1]]), 0.032, B, { edge: S }), facing([0.07, 0.02, 0.172], [0.24, 0, 1]));
      q.add(dial(0.085, 0.05, { rim: BR, cap: BR }), facing([-0.04, 0.22, 0.185], [0, 0, 1]));
      q.add(block(0.188, 0.252, 0.093, 0.016, 0.016, 0.1, DIM));
    });
    // The cap sits a little back on the head so that the eyes stay clear.
    const h = new Clay();
    // Band with two bright lines.
    h.add(new Clay().add(lathe([[0.2, 0.36, U], [0.232, 0.36, BR], [0.238, 0.378, T], [0.244, 0.43, T], [0.25, 0.446, BR], [0.246, 0.462, BR], [0.2, 0.464, U]], { sides: 20, axis: 'y' }), [1, 0, 0, -0.02, 0, 1, 0, 0, 0, 0, 0.98, 0]));
    // Crown: nine plates that fan out from the band, high in front, with dark air between them.
    const N = 9, tip = (a) => { const f = 0.5 + 0.5 * Math.cos(a); return { r: 0.305 + 0.015 * f, y: 0.545 + 0.085 * f * f }; }, P = (a, r, y) => [Math.cos(a) * r - 0.02, y, Math.sin(a) * r * 1.02];
    h.add(lathe([[0.2, 0.44, G], [0.27, 0.53, G], [0.1, 0.6, G], [0, 0.6, G]], { sides: 14, axis: 'y', at: [-0.02, 0, 0] }));
    for (let i = 0; i < N; i++) {
      const w = (Math.PI * 2) / N, a = (i - 0.5) * w + 0.03, b = (i + 0.5) * w - 0.03, A = tip(a), Z = tip(b), m = tip((a + b) / 2);
      const wall = (k) => [P(a, 0.243 + k, 0.462), P(b, 0.243 + k, 0.462), P(b, Z.r + k * 0.7, Z.y - 0.012), P((a + b) / 2, m.r * (i ? 1 : 1.05) + k * 0.7, m.y + (i ? 0 : 0.02)), P(a, A.r + k * 0.7, A.y - 0.012)];
      h.add(loft([wall(-0.03), wall(0), wall(0.008).map((p, j, l) => p.map((v, q) => v + (l.reduce((t, o) => t + o[q], 0) / 5 - v) * 0.09))], (r) => (r === 0 ? S : B)));
      const lid = (h) => [P(a, A.r, A.y + h), P(b, Z.r, Z.y + h), P(b, 0.07, 0.6 + h), P(a, 0.07, 0.6 + h)];
      h.add(loft([lid(-0.02), lid(0.004)], (r) => (r === 0 ? S : B)));
    }
    h.add(lathe([[0.085, 0.585, S], [0.08, 0.625, S], [0.05, 0.635, BR], [0, 0.64, BR]], { sides: 12, axis: 'y', at: [-0.02, 0, 0] }));
    // Peak: a glossy blade with a bright rim, and the buttons it hangs on.
    const peak = [], rim = [];
    for (let i = 0; i <= 12; i++) { const a = (-66 + 11 * i) * 0.01745, f = Math.pow(Math.max(0, Math.cos(a * 1.18)), 0.7), o = 0.24 + 0.1 * f, y = 0.385 - 0.045 * f; peak.push([[Math.cos(a) * 0.225 - 0.02, 0.375, Math.sin(a) * 0.23], [Math.cos(a) * 0.235 - 0.02, 0.4, Math.sin(a) * 0.24], [Math.cos(a) * o - 0.02, y + 0.012, Math.sin(a) * o * 0.95], [Math.cos(a) * o - 0.02, y - 0.012, Math.sin(a) * o * 0.95]]); rim.push([Math.cos(a) * (o + 0.004) - 0.02, y, Math.sin(a) * (o + 0.004) * 0.95]); }
    h.add(loft(peak, K, { flow: true })).add(pipe(rim, 0.011, C, 6));
    pair(h, (q) => q.add(stud(0.026, 0.022, BR), facing([0.09, 0.4, 0.215], [0.35, 0, 1])));
    c.add(h, [Math.cos(0.13), -Math.sin(0.13), 0, 0.055, Math.sin(0.13), Math.cos(0.13), 0, 0.0, 0, 0, 1, 0]);
    const eye = (e) => new Clay().add(loft([0.186, 0.206].map((x) => [[0.222, 0.044], [0.222, 0.138], [0.25, 0.15], [0.284, 0.146], [0.284, 0.044]].map(([y, z]) => [x, y, z * e])), MAT.eye));
    return { skull: c, eyeL: eye(1), eyeR: eye(-1) };
  },
};
export { FLIP, rod };
