// The robot inside the car: bones, limbs that find their own angles, and the working metal on them.
// A stance only says where the hips, feet and hands are. Elbows and knees are solved, so feet stay
// planted and hands land exactly where they are sent.
import { chain, clamp, mix, pose, qmul, qrot, slerp, smooth, turn, undo } from './math.js';
import { FINGERS, ramTable } from './metal.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** Turn whose axes are the three given directions. */
function basis(x, y, z) {
  const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
  return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
}

/** Turn for a hand: where the fingers point and where the palm looks. side is 1 for left, -1 for right. */
export function aim(fingers, palm, side) {
  const y = unit(fingers.map((v) => -v)), p = palm.map((v) => v * -side);
  const x = unit(cross(y, p));
  return basis(x, y, cross(x, y));
}

/** Two-piece limb from `from` to `to`; the joint leans towards `pole`. */
function limb(from, to, l1, l2, pole, knee = false) {
  let d = sub(to, from), len = Math.hypot(...d);
  const far = (l1 + l2) * 0.998, dir = unit(len < 1e-4 ? [0, -1, 0] : d);
  len = clamp(len, Math.abs(l1 - l2) + 0.02, far);
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const side = unit(sub(pole, dir.map((v) => v * dot(pole, dir))));
  const joint = add(add(from, dir, a), side, h), end = add(from, dir, len);
  const d1 = unit(sub(joint, from)), d2 = unit(sub(end, joint));
  // The hinge is square to both the limb and the pole, so it never flips when the limb is straight.
  const hinge = unit(knee ? cross(dir, side) : cross(side, dir)), seat = (d3) => { const y = d3.map((v) => -v); return basis(cross(y, hinge), y, hinge); };
  return [pose(from, seat(d1)), pose(joint, seat(d2)), end];
}

export const FRAME = { hip: 0.34, thigh: 0.86, shin: 0.86, sole: 0.17, waist: 0.24, back: 0.44, neck: 0.98, shoulder: [0, 0.66, 0.74], arm: 0.7, fore: 0.72 };

/** A neutral stance. Everything is in the robot's own space: +x is where it faces. */
export function stand(f = FRAME) {
  const h = 0.1 + f.thigh + f.shin + f.sole - 0.035;
  return {
    hips: [0, h, 0], turnHips: turn(), waist: turn(), chest: turn(), head: turn(5),
    footL: [0.02, 0, 0.44], footR: [0.02, 0, -0.44], toeL: turn(0, 0, -14), toeR: turn(0, 0, 14),
    handL: [0.16, -0.62, 1.04], handR: [0.16, -0.62, -1.04], wristL: turn(10, -6), wristR: turn(10, 6),
    poleL: [-0.8, -0.1, 0.55], poleR: [-0.8, -0.1, -0.55], kneeL: [1, 0, 0.22], kneeR: [1, 0, -0.22],
    gripL: 0.42, gripR: 0.42, thumbL: 0.3, thumbR: 0.3, fanL: 0.25, fanR: 0.25, eyes: 1, wink: 0,
    aerial: 1, tuck: 0, shrug: 0,
    build: [f.arm, f.fore, f.shoulder[1], f.shoulder[2], f.hand ?? 1.2, f.neck, f.hip],
  };
}
export function blendStance(a, b, t) {
  if (t <= 0) return a;
  if (t === 1) return b; // past 1 it carries on: that is the overshoot
  const o = {};
  for (const k in a) {
    const u = a[k], v = b[k];
    o[k] = typeof u === 'number' ? mix(u, v, t) : u.length === 4 ? slerp(u, v, t) : u.map((x, i) => mix(x, v[i], t));
  }
  return o;
}

/** Turn that lays -y along d, with z as near as it can to `z`. */
function along(d, z) { const y = unit(d.map((v) => -v)), x = unit(cross(y, z)); return basis(x, y, cross(x, y)); }

/** Curl of a hand: g 0 open to 1 fist, th 0 thumb in to 1 thumb out, fan how far the fingers spread. */
function fingers(B, k, e, g, th, fan) {
  const hand = B['hand' + k], soft = 1 - Math.abs(2 * g - 1);
  for (let i = 0; i < 4; i++) {
    const c = clamp(g + (i - 1.2) * 0.09 * soft), len = FINGERS.links[i];
    const a = (B['knuckle' + i + k] = chain(hand, pose([FINGERS.x[i], FINGERS.y[i], 0], qmul(turn((1.5 - i) * 9 * fan * (1 - c)), turn(0, e * mix(3, 86, c))))));
    const b = (B['joint' + i + k] = chain(a, pose([0, -len[0], 0], turn(0, e * mix(4, 98, c)))));
    B['tip' + i + k] = chain(b, pose([0, -len[1], 0], turn(0, e * mix(3, 64, c))));
  }
  B['knuckle' + k] = B['knuckle1' + k]; B['tip' + k] = B['tip1' + k];
  // Thumb: beside the hand, relaxed, or out; and folded over the fingers when they make a fist.
  const lead = (p, q, r, t) => (t < 0.3 ? p.map((v, i) => mix(v, q[i], t / 0.3)) : q.map((v, i) => mix(v, r[i], (t - 0.3) / 0.7)));
  const f = smooth(clamp((g - 0.3) / 0.7)), pick = (o, c) => o.map((v, i) => mix(v, c[i], f)), put = (d) => along([d[0], d[1], d[2] * e], [0.35, 0, 1]);
  const d1 = pick(lead([0.16, -1, -0.12], [0.42, -0.85, -0.4], [0.86, -0.52, -0.12], th), lead([0.12, -0.42, -0.9], [0.12, -0.42, -0.9], [0.95, 0.35, -0.1], th));
  const d2 = pick(lead([-0.02, -1, -0.12], [0.16, -0.95, -0.4], [0.68, -0.74, -0.1], th), lead([-0.93, -0.32, -0.18], [-0.93, -0.32, -0.18], [0.85, 0.52, -0.05], th));
  const root = [FINGERS.root[0], FINGERS.root[1], FINGERS.root[2] * e];
  const t = (B['thumb' + k] = chain(hand, pose(root, put(d1))));
  B['thumbTip' + k] = { p: chain(t, pose([0, -FINGERS.thumb[0], 0])).p, q: qmul(hand.q, put(d2)), s: hand.s };
}

/** Stance in, one pose per bone out. */
export function solve(s, f = FRAME, free = null) {
  const B = {}, reach = (f.arm + f.fore) / 1.42; // hands are asked for in the units of the first robot
  B.hips = pose(s.hips, s.turnHips);
  B.waist = chain(B.hips, pose([0, f.waist, 0], s.waist));
  B.chest = chain(B.waist, pose([0, f.back, 0], s.chest));
  // While the car is still coming apart the chest travels on its own and is drawn in by degrees.
  if (free) { const a = free.pose, b = B.chest, k = free.join; B.chest = pose(a.p.map((v, i) => mix(v, b.p[i], k)), slerp(a.q, b.q, k), 1); }
  B.head = chain(B.chest, pose([0.02, f.neck - (s.tuck ?? 0), 0], s.head, f.head ?? 1.14));
  // The aerial slides into the helmet. Eyes that have not woken yet keep it in; a blink (below 0) does not.
  const out = Math.min(s.aerial ?? 1, s.eyes < 0 ? 1 : clamp(s.eyes));
  B.aerial = chain(B.head, pose([0, -0.26 * (1 - out), 0], turn(), out < 0.02 ? 1e-4 : 1));
  for (const [k, e] of [['L', 1], ['R', -1]]) {
    const hip = chain(B.hips, pose([0, -0.1, e * f.hip])).p, ankle = add(s['foot' + k], [0, f.sole, 0]);
    [B['thigh' + k], B['shin' + k]] = limb(hip, ankle, f.thigh, f.shin, qrot(s.turnHips, s['knee' + k]), true);
    B['foot' + k] = pose(chain(B['shin' + k], pose([0, -f.shin, 0])).p, s['toe' + k]);
    // Hands are placed in the space of the chest.
    const sh = [f.shoulder[0], f.shoulder[1] + (s.shrug ?? 0), e * f.shoulder[2]];
    const [a, b, end] = limb(sh, s['hand' + k].map((v) => v * reach), f.arm, f.fore, s['pole' + k]);
    B['arm' + k] = chain(B.chest, a);
    B['fore' + k] = chain(B.chest, b);
    B['hand' + k] = chain(B.chest, pose(end, s['wrist' + k], f.hand ?? 1.2));
    // Halfway joints carry the guards of knee and elbow.
    B['knee' + k] = { ...B['shin' + k], q: slerp(B['thigh' + k].q, B['shin' + k].q, 0.45) };
    B['elbow' + k] = { ...B['fore' + k], q: slerp(B['arm' + k].q, B['fore' + k].q, 0.5) };
    fingers(B, k, e, clamp(s['grip' + k]), clamp(s['thumb' + k]), s['fan' + k] ?? 0.25);
  }
  for (const [name, r] of Object.entries(f.rams ?? (f.rams = ramTable(f)))) for (const [k, e] of [['L', 1], ['R', -1]]) {
    const pin = ([bone, p]) => { const b = B[bone + k] ?? B[bone]; return { b, p: chain(b, pose([p[0], p[1], p[2] * e])).p }; }, a = pin(r.a), b = pin(r.b), d = sub(b.p, a.p);
    // Out of reach of each other (the body still in halves), a piston is put away.
    const s1 = Math.hypot(...d) > (r.sleeve + r.rod) * a.b.s ? 1e-4 : a.b.s, z = qrot(a.b.q, [0, 0, 1]);
    B[name + 'Sleeve' + k] = pose(a.p, along(d, z), s1); B[name + 'Rod' + k] = pose(b.p, along(d.map((v) => -v), z), s1);
  }
  return B;
}

export { skeleton } from './metal.js';
export { add as plus, undo, qmul };
