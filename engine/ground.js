// The small piece of world under the car: a ragged patch of paving with a few plants, floating on
// paper. It never moves, so it is drawn once and only its shadows are worked out again each frame.
import { clamp, dice, matrix, noise2, pose, turn } from './math.js';
import { MAT, STEPS } from './palette.js';
import { ball, block, Clay, lathe, leaves, pipe, rod, tidy } from './solids.js';

const HALF = [2.88, 2.3];
const hash = (a, b, s = 0) => noise2(a * 17.31 + 0.5, b * 23.7 + 0.5, s + 91);

/** Paving: returns [material, step change] for a point on the floor, in metres. */
const PAVING = {
  slab(x, z) {
    const a = 0.42, u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a), row = Math.floor(v / 0.62), w = 0.8 + hash(row, 3) * 0.35;
    const uu = u / w + hash(row, 1) * 5, col = Math.floor(uu), fu = (uu - col) * w, fv = v - row * 0.62;
    if (fu < 0.03 || fv < 0.035) return [MAT.mortar, -2];
    const t = hash(col, row, 5), vein = noise2(u * 3 + col * 7, v * 11, 4);
    return [MAT.stone, (t < 0.25 ? -1 : t > 0.82 ? 1 : 0) + (vein > 0.8 ? -1 : 0) + (fu < 0.06 || fv < 0.075 ? 1 : 0)];
  },
  cobble(x, z) {
    const s = 0.3, X = x / s, Z = z / s / 0.92;
    let a = 9, b = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = Math.floor(X) + i, cz = Math.floor(Z) + j, px = cx + 0.5 + (hash(cx, cz, 1) - 0.5) * 0.62 + (cz & 1 ? 0.5 : 0) - 0.25, pz = cz + 0.5 + (hash(cx, cz, 2) - 0.5) * 0.5;
      const d = Math.hypot(X - px, Z - pz);
      if (d < a) { b = a; a = d; id = hash(cx, cz, 3); } else if (d < b) b = d;
    }
    if (b - a < 0.13) return [MAT.mortar, -2];
    return [id > 0.86 ? MAT.mortar : MAT.stone, (id < 0.3 ? -1 : id > 0.7 && id < 0.86 ? 1 : 0) + (b - a < 0.24 ? -1 : 0)];
  },
  gravel(x, z) {
    const n = noise2(x * 2.2, z * 2.2, 8), g = hash(Math.floor(x * 23), Math.floor(z * 15), 6), track = Math.abs(Math.abs(z * 0.79 + x * 0.61) - 0.75) < 0.16;
    return [n > 0.72 && !track ? MAT.moss : MAT.stone, (g < 0.16 ? -2 : g > 0.88 ? 1 : 0) + (track ? -1 : 0)];
  },
  tile(x, z) {
    const a = 0.62, s = 0.52, u = (x * Math.cos(a) - z * Math.sin(a)) / s, v = (x * Math.sin(a) + z * Math.cos(a)) / s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    if (fu < 0.055 || fv < 0.06) return [MAT.mortar, -1];
    const inset = Math.abs(fu - 0.5) + Math.abs(fv - 0.5) < 0.2 && ((i + j) & 1) === 0, t = hash(i, j, 9);
    return inset ? [MAT.clay, 0] : [MAT.stone, (t < 0.22 ? -1 : t > 0.8 ? 1 : 0) + (noise2(x * 8, z * 8, 2) > 0.78 ? -1 : 0)];
  },
};

const at = (p, q, s) => matrix(pose(p, q, s));
const PROPS = {
  olive([x, z], h = 2.3, seed = 1) {
    const c = new Clay(), r = dice(seed), top = [x + 0.18, h * 0.62, z];
    c.add(pipe([[x, 0, z], [x - 0.07, h * 0.18, z], [x + 0.06, h * 0.36, z + 0.03], [x + 0.02, h * 0.5, z]], 0.11, MAT.bark, 7));
    c.add(pipe([[x + 0.03, h * 0.42, z], [x - 0.25, h * 0.62, z], [x - 0.42, h * 0.74, z]], 0.055, MAT.bark, 6)).add(pipe([[x + 0.03, h * 0.45, z], [x + 0.28, h * 0.66, z], [x + 0.4, h * 0.8, z]], 0.06, MAT.bark, 6));
    c.add(rod([x, 0.03, z], 0.32, 0.07, MAT.moss, 'y', 12));
    for (const [a, b, q, n] of [[-0.48, 0.8, 0.4, 210], [0.42, 0.86, 0.44, 250], [-0.02, 0.98, 0.46, 270], [0.05, 0.72, 0.36, 130]]) c.add(leaves([x + a, h * b, z + (r() - 0.5) * 0.3], [q * 1.15, q * 0.72, q * 0.9], n, 0.07, [MAT.olive, MAT.olive, MAT.olive, MAT.moss], seed + b * 100));
    return c;
  },
  cypress([x, z], h = 2.6, seed = 2) {
    const c = rod([x, h * 0.08, z], 0.07, h * 0.18, MAT.bark, 'y', 7);
    for (let i = 0; i < 9; i++) { const k = i / 8; c.add(leaves([x, h * (0.2 + k * 0.74), z], [0.3 * Math.sin((0.16 + k * 0.84) * Math.PI) ** 0.7 + 0.04, 0.22, 0.26 * (1 - k * 0.6)], 100 - i * 6, 0.075, [MAT.olive, MAT.moss, MAT.olive], seed + i)); }
    c.add(rod([x, 0.03, z], 0.26, 0.07, MAT.moss, 'y', 10));
    return c;
  },
  urn([x, z], s = 1, plant = 'rose', seed = 3) {
    const c = lathe([[0, 0, MAT.clay], [0.17 * s, 0, MAT.clay], [0.27 * s, 0.2 * s, MAT.clay], [0.29 * s, 0.34 * s, MAT.clay], [0.22 * s, 0.46 * s, MAT.clay], [0.28 * s, 0.5 * s, MAT.clay], [0.28 * s, 0.55 * s, MAT.clay], [0.2 * s, 0.55 * s, MAT.bark], [0, 0.55 * s, MAT.bark]], { sides: 14, axis: 'y', at: [x, 0, z] });
    c.add(leaves([x, 0.74 * s, z], [0.32 * s, 0.26 * s, 0.26 * s], 130, 0.055, [MAT.olive, MAT.moss], seed)).add(leaves([x, 0.8 * s, z + 0.04], [0.33 * s, 0.25 * s, 0.28 * s], 60, 0.045, MAT[plant], seed + 5));
    return c;
  },
  lavender([x, z], n = 26, seed = 4) {
    const c = new Clay(), r = dice(seed);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * 0.34, bx = x + Math.cos(a) * q * 1.3, bz = z + Math.sin(a) * q, h = 0.3 + r() * 0.22, lx = bx + (bx - x) * 0.5;
      c.add(block((bx + lx) / 2, h / 2, bz, 0.026, h, 0.026, r() < 0.5 ? MAT.moss : MAT.olive)).add(block(lx, h + 0.05, bz, 0.055, 0.16, 0.05, MAT.lilac, { cut: 0.3 }));
    }
    c.add(leaves([x, 0.1, z], [0.44, 0.12, 0.3], 70, 0.06, MAT.moss, seed));
    return c;
  },
  pillar([x, z], h = 1.5, seed = 5) {
    const c = block(x, 0.1, z, 0.62, 0.2, 0.56, MAT.stone, { cut: 0.1 }), r = dice(seed);
    for (let i = 0; 0.2 + i * 0.26 < h; i++) c.add(block(x + (r() - 0.5) * 0.02, 0.33 + i * 0.26, z, 0.48 + r() * 0.03, 0.245, 0.44, r() < 0.3 ? MAT.mortar : MAT.stone, { cut: 0.08 }));
    c.add(block(x, h + 0.16, z, 0.64, 0.12, 0.58, MAT.stone, { cut: 0.2 })).add(ball([x, h + 0.38, z], 0.18, MAT.stone, 12));
    for (const [a, b, s, n] of [[-0.18, h * 0.86, 0.26, 120], [-0.24, h * 0.58, 0.2, 80], [-0.1, h * 0.36, 0.17, 60], [0.16, h + 0.1, 0.2, 70]]) c.add(leaves([x + a, b, z + 0.24], [s, s * 1.1, 0.08], n, 0.055, [MAT.moss, MAT.olive, MAT.moss, MAT.rose], seed + n));
    return c;
  },
  rock([x, z], s = 0.2, seed = 6) {
    const c = new Clay(), r = dice(seed);
    for (let i = 0; i < 3; i++) c.add(block(0, 0, 0, s * (1.6 - i * 0.4), s * (1 - i * 0.2), s * (1.2 - i * 0.2), MAT.stone, { cut: 0.28 }), at([x + (i - 1) * s * 1.1, s * 0.35, z + (r() - 0.5) * s], turn(r() * 20, r() * 20, r() * 180)));
    return c;
  },
  tuft([x, z], n = 16, seed = 7) {
    const c = new Clay(), r = dice(seed);
    for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * 0.5, b = z + (r() - 0.5) * 0.2, h = 0.1 + r() * 0.16, q = (r() - 0.5) * 0.14; const v = [[a - 0.022, 0, b], [a + 0.022, 0, b], [a + q, h, b]].map((p) => c.vert(p, [0, 0.8, 0.6])); c.tri(v[0], v[1], v[2], r() < 0.6 ? MAT.moss : MAT.olive); }
    return c;
  },
};

/** Draw the patch and keep it: colours in sun, colours in shade, depth, and the sun's own depth map. */
export function layGround(pic, ladder, setting) {
  const { w, h } = pic, n = w * h;
  pic.still = null;
  pic.clear();
  pic.out.fill(ladder.paper);
  const all = new Clay(), ID = [0, 0, 0, 0, 0, 0].length && [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  for (const [kind, ...args] of setting.props) all.add(tidy(PROPS[kind](...args)));
  const rnd = dice(setting.seed ?? 5);
  for (let i = 0; i < 15; i++) { const a = rnd() * 6.283, k = 0.82 + rnd() * 0.12; all.add(tidy(PROPS.tuft([Math.cos(a) * HALF[0] * k, Math.sin(a) * HALF[1] * k], 6 + rnd() * 10, 50 + i))); }
  pic.draw(all.done(), ID, 1);
  const prop = pic.mat.map((m) => (m ? 1 : 0));
  // The floor, one pixel at a time. Runs of three pixels share an edge, so the rim looks brushed.
  const extra = new Int8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, c = pic.centre, up = pic.up;
    const py = (h / 2 - y - 0.5) / pic.scale + c[1] * up[1], Z = py / up[2], X = (x + 0.5 - w / 2) / pic.scale + c[0];
    const d = -c[1] * pic.eye[1] + Z * pic.eye[2];
    if (pic.mat[o] && pic.near[o] > d) continue;
    const ang = Math.atan2(Z / HALF[1], X / HALF[0]), wob = noise2(Math.cos(ang) * 3 + 9, Math.sin(ang) * 3 + 9, 3) * 0.13 + noise2(Math.floor(y / 2) * 0.9, X > 0 ? 3 : 8, 7) * 0.075;
    const r = Math.hypot(X / HALF[0], Z / HALF[1]) + wob;
    if (r > 1.07) continue;
    let [m, s] = PAVING[setting.paving](X, Z);
    const grow = noise2(X * 2.4, Z * 2.4, 12) * 0.34 + noise2(X * 9, Z * 9, 13) * 0.1;
    if (r > 1.16 - grow || (m === MAT.mortar && noise2(X * 1.7, Z * 1.7, 14) > 0.66)) { m = MAT.moss; s = noise2(X * 14, Z * 8, 15) > 0.62 ? 1 : noise2(X * 11, Z * 6, 16) > 0.64 ? -1 : 0; }
    prop[o] = 0; pic.near[o] = d; pic.mat[o] = m + 1; pic.nx[o] = 0; pic.ny[o] = 1; pic.nz[o] = 0; pic.part[o] = 1; extra[o] = s;
  }
  pic.shade(ladder, extra);
  const sun = [], where = [], shade = new Uint32Array(n), dim = new Uint32Array(n);
  for (let o = 0; o < n; o++) {
    if (!pic.mat[o]) { pic.near[o] = -1e9; continue; }
    shade[o] = ladder.table[(pic.mat[o] - 1) * STEPS + clamp(pic.last[o] - 2, 0, 6)];
    dim[o] = ladder.table[(pic.mat[o] - 1) * STEPS + clamp(pic.last[o] - (pic.sunlit[o] ? 3 : 2), 0, 6)];
    if (pic.sunlit[o]) { sun.push(o); where.push(...pic.where(o % w, (o / w) | 0, pic.near[o])); }
  }
  const spots = [], far = [];
  for (let o = 0; o < n; o++) if (pic.mat[o] && !prop[o]) { const p = pic.where(o % w, (o / w) | 0, pic.near[o]); spots.push(o); far.push(p[0], p[2]); }
  pic.still = { spots: new Int32Array(spots), far: new Float32Array(far), out: pic.out.slice(), near: pic.near.slice(), dark: pic.dark.slice(), prop, shade, dim, sun: new Int32Array(sun), where: new Float32Array(where) };
}
/** Lay the moving shadow over the still picture; `hero.under` adds the deep dark right beneath the subject. */
export function castGround(pic, hero) {
  const { sun, where, shade, dim, spots, far } = pic.still;
  for (let i = 0, k = 0; i < sun.length; i++, k += 3) if (pic.shaded(where[k], where[k + 1], where[k + 2], 0.07)) pic.out[sun[i]] = shade[sun[i]];
  if (!hero) return;
  const { under, un } = hero, soft = (pic.dimmer ??= new Float32Array(un * un));
  for (let j = 0; j < un; j++) for (let i = 0; i < un; i++) {
    let s = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < un && y < un) s += Math.max(0, 1 - under[y * un + x] / 0.55); }
    soft[j * un + i] = s / 25;
  }
  for (let i = 0, k = 0; i < spots.length; i++, k += 2) {
    const u = ((far[k] + 3.2) * un / 6.4) | 0, v = ((far[k + 1] + 3.2) * un / 6.4) | 0;
    if (u >= 0 && v >= 0 && u < un && v < un && soft[v * un + u] > 0.34) pic.out[spots[i]] = dim[spots[i]];
  }
}
