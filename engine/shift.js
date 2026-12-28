// The shift from car to robot.
//
// The idea in one line: the car folds in the middle. The front clip hangs down and becomes the chest
// and arms, the back half hangs down and becomes the legs, and the cabin between them climbs up to be
// the back. Inside the closed car a folded skeleton already lies in place, so every panel starts out
// bolted to the bone it will ride. Bones do the big travel; panels only pop, swing, slide and lock.
import { assemble } from './coachwork.js';
import { MAT } from './palette.js';
import { rod, tidy } from './solids.js';
import { BEATS } from './clock.js';
import { chain, clamp, matrix, mix, pose, qmul, qrot, quat, ramp, screw, slerp, smooth, span, turn, undo } from './math.js';
import { FRAME, blendStance, skeleton, solve, stand } from './robot.js';

const SMALL = 0.58; // size of the skeleton while it hides in the car
const flip = (q) => [-q[0], -q[1], -q[2], q[3]];

// ---- Stances on the way ---------------------------------------------------

/** Folded flat inside the car: chest up under the bonnet, legs stretched back over the rear axle. */
const lying = (rest) => ({
  ...rest, hips: [-0.36, 0.6, 0], turnHips: turn(-90), waist: turn(), chest: turn(), head: turn(-20),
  footL: [-1.44, 0.42, 0.42], footR: [-1.44, 0.42, -0.42], toeL: turn(-104), toeR: turn(-104), kneeL: [1, 0, 0.1], kneeR: [1, 0, -0.1],
  handL: [-0.06, -0.36, 0.66], handR: [-0.06, -0.36, -0.66], wristL: turn(), wristR: turn(), poleL: [-1, 0, 0.3], poleR: [-1, 0, -0.3],
  gripL: 1, gripR: 1, thumbL: 0, thumbR: 0, eyes: 0, wink: 0,
});
/** Both halves hang, knees deep, shoulders still over the toes. */
const heaved = (rest) => ({
  ...rest, hips: [-0.8, rest.hips[1] - 0.4, 0], turnHips: turn(-20), waist: turn(-8), chest: turn(-6), head: turn(-10),
  footL: [-0.7, 0, 0.46], footR: [-0.7, 0, -0.46], toeL: turn(0, 0, -8), toeR: turn(0, 0, 8),
  handL: [0.16, -0.72, 0.84], handR: [0.16, -0.72, -0.84], poleL: [-1, 0, 0.4], poleR: [-1, 0, -0.4], wristL: turn(), wristR: turn(), gripL: 1, gripR: 1, thumbL: 0, thumbR: 0, eyes: 0, wink: 0,
});
/** Arms thrown open, chest up: the moment the shape becomes a person. */
const spread = (rest) => ({
  ...heaved(rest), hips: [-0.68, rest.hips[1] - 0.2, 0], turnHips: turn(-9), waist: turn(1), chest: turn(6), head: turn(-6),
  handL: [0.22, 0.02, 1.56], handR: [0.22, 0.02, -1.56], poleL: [-0.8, -0.5, 0.5], poleR: [-0.8, -0.5, -0.5],
});

/** A hydraulic start, momentum, a firm stop and a hair of overshoot. */
const drive = (t) => { const v = Math.pow(t, 1.1), e = v < 0.5 ? Math.pow(2 * v, 2.4) / 2 : 1 - Math.pow(-2 * v + 2, 2.8) / 2; return e + 0.03 * Math.sin(Math.PI * clamp((t - 0.78) / 0.22)); };
/** For big masses: they gather way slowly and are caught late. */
const heavy = (t) => smooth(Math.pow(clamp(t), 1.3));
/** A knock at time `at`: down at once, back up on the springs. */
const knock = (t, at, deep, len = 0.05) => { const q = (t - at) / len; return q <= 0 ? 0 : deep * q * Math.exp(1.2 - 1.6 * q); };

/** Skeleton at shift t. Returns one pose per bone, in the robot's own space. */
export function bonesAt(bot, t, stance) {
  const { frame, rest } = bot, B = BEATS, goal = stance ?? rest;
  const fold = span(B.rise[0], B.rise[1], t), rise = heavy(fold), arms = ramp(...B.arms, t), L = span(...B.stepL, t), R = span(...B.stepR, t);
  const up = ramp(0.6, 0.9, t), down = ramp(0.6, 0.82, t);
  let s = { ...blendStance(bot.lying, bot.heaved, rise) }; const drawn = { handL: s.handL, handR: s.handR };
  if (arms > 0) s = { ...blendStance(s, bot.spread, arms) };
  if (up > 0) s = { ...blendStance(s, goal, up) };
  // The arms open like a gate: hands travel round the shoulder, not through the body.
  if (arms > 0) for (const [k, e] of [['handL', 1], ['handR', -1]]) {
    const m = down > 0 ? bot.spread[k].map((v, i) => mix(v, goal[k][i], down)) : drawn[k].map((v, i) => mix(v, bot.spread[k][i], arms));
    const bow = Math.sin(Math.PI * (down > 0 ? down : arms)); m[2] += e * 0.12 * bow; m[0] += 0.14 * bow; s[k] = m;
  }
  // The back wheels roll the feet in under the body, then each foot takes one real step.
  for (const [k, u] of [['L', L], ['R', R]]) {
    const a = bot.lying['foot' + k], b = bot.heaved['foot' + k], c = goal['foot' + k], v = smooth(Math.pow(u, 0.94)), low = ramp(B.rise[0], B.rise[0] + 0.14, t), set = ramp(B.rise[1] - 0.05, B.rise[1], t);
    const f = [mix(a[0], b[0], rise), mix(mix(a[1], 0.12, low), 0, set), mix(a[2], b[2], rise)];
    s['foot' + k] = f.map((x, i) => mix(x, c[i], v));
    s['foot' + k][1] += 0.32 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.3);
    s['toe' + k] = qmul(slerp(slerp(bot.lying['toe' + k], bot.heaved['toe' + k], ramp(B.rise[0], B.rise[0] + 0.17, t)), goal['toe' + k], v), turn(u < 1 ? -15 * Math.sin(2 * Math.PI * u) : 0));
  }
  // As the armour tightens the whole body does: it sinks a little, draws the elbows out, then stands tall.
  const brace = Math.sin(Math.PI * smooth(span(B.ripple[0] + 0.045, B.fists[0] + 0.035, t)));
  if (brace > 0) {
    for (const [k, e] of [['handL', 1], ['handR', -1]]) s[k] = [s[k][0] + 0.1 * brace, s[k][1] + 0.12 * brace, s[k][2] + e * 0.1 * brace];
    s.hips = [s.hips[0], s.hips[1] - 0.05 * brace, s.hips[2]]; s.chest = qmul(s.chest, turn(-5 * brace)); s.head = qmul(s.head, turn(-7 * brace));
  }
  // The hips travel with the steps, sway onto the standing foot, and give when a foot lands.
  const reach = knock(t, B.rise[1] - 0.012, 0.09, 0.045) * (1 - up);
  if (t > B.rise[1] - 0.012) {
    const x0 = mix(bot.heaved.hips[0], bot.spread.hips[0], arms), w = 0.5 * smooth(L) + 0.5 * smooth(R), a = Math.sin(Math.PI * L), b = Math.sin(Math.PI * R);
    const hx = t < B.rise[1] ? s.hips[0] : mix(x0, goal.hips[0], w);
    s.hips = [hx, s.hips[1] - reach - knock(t, B.stepL[1] - 0.006, 0.13) - knock(t, B.stepR[1] - 0.006, 0.15), s.hips[2] - 0.13 * a + 0.13 * b];
    s.turnHips = qmul(s.turnHips, turn(-3 * a - 3 * b, 5 * a - 5 * b, -9 * a + 9 * b));
    const nod = knock(t, B.stepL[1] - 0.002, 4) + knock(t, B.stepR[1] - 0.002, 5); if (nod) s.waist = qmul(s.waist, turn(-nod));
    if (t < 1) { const f = 1 - ramp(...B.fists, t); for (const k of ['L', 'R']) { s['grip' + k] = mix(goal['grip' + k], 1, f); s['thumb' + k] = mix(goal['thumb' + k], 0, f); } }
  }
  const small = bot.small ?? SMALL, grow = mix(small, 1, ramp(B.rise[0], B.rise[1] + 0.02, t)), inv = 1 / grow;
  if (grow < 1) s = { ...s, hips: s.hips.map((v) => v * inv), footL: s.footL.map((v) => v * inv), footR: s.footR.map((v) => v * inv) };
  // The front clip climbs first and tips after, so that its nose clears the ground, then lands on the spine.
  let free = null;
  if (fold < 1) {
    const at = solve(s, frame).chest, k = heavy(span(0.04, 1, fold)), y = smooth(Math.pow(span(0, 0.86, fold), 1.15)), f = bot.nest, arc = Math.sin(Math.PI * k), v = bot.vault ?? [0.1, 0.16];
    free = { join: 0, pose: pose([mix(f.p[0] * inv, at.p[0], k) + v[0] * arc * inv, mix(f.p[1] * inv, at.p[1], y) + v[1] * Math.sin(Math.PI * y) * inv, 0], slerp(f.q, at.q, k)) };
  }
  const out = solve(s, frame, free);
  if (grow < 1) for (const n in out) { out[n].p = out[n].p.map((v) => v * grow); out[n].s *= grow; }
  // The ground itself, as a bone: the back wheels stand on it and roll until the legs take over.
  out.ground = pose([bot.roll * rise, 0, 0]);
  return { bones: out, stance: s };
}

// ---- Building -------------------------------------------------------------

/** `parts` may be handed in ready-made (see pack.js); otherwise the car is modelled here and now. */
export function build(car, bot, parts = assemble(car)) {
  const frame = { ...FRAME, ...bot.frame }, rest = stand(frame);
  const me = { car, look: bot.look, frame, rest, lying: { ...lying(rest), ...bot.lying }, heaved: { ...heaved(rest), ...bot.heaved?.(rest) }, spread: { ...spread(rest), ...bot.spread?.(rest) } };
  me.roll = bot.roll ?? 0.42; me.small = bot.small; me.vault = bot.vault;
  me.nest = pose(bot.nest ?? [car.wheels.front + 0.12, 0.56, 0], turn(90)); // where the chest lies under the bonnet
  me.bones = skeleton(frame, bot.look);
  me.link = linkMesh();
  const B0 = bonesAt(me, 0).bones, seats = bot.seats;
  me.list = parts.map((p) => {
    const s = seats[p.name];
    if (!s) throw new Error(`${car.id}: no seat for ${p.name}`);
    const off = p.off ?? [0, 0, 0], b = B0[s.ride], c = p.home.p;
    // Where the part sits relative to its bone in the closed car, measured in plain metres.
    const rel = { p: qrot(flip(b.q), c.map((v, i) => v - b.p[i])), q: qmul(flip(b.q), p.home.q), s: p.home.s };
    const out = s.away ?? p.away ?? [c[0] * 0.18, 0.25 + (c[1] - 0.5) * 1.3, c[2] * 1.7], k = Math.hypot(...out);
    const steps = s.steps.map((m) => ({ ...m, bone: m.bone ?? s.ride, pose: pose(m.at, turn(...(m.turn ?? [0, 0, 0])), m.size ?? 1), from: m.when[0], to: m.when[1], kind: m.kind ?? 'swing' }));
    // A swing in the car's own space: a door on its hinge, a bonnet on its cowl.
    for (const m of steps) if (m.hinge) {
      const h = pose(m.hinge, turn(...m.turn)), home = chain(chain(h, pose(m.hinge.map((v) => -v))), p.home);
      m.rel = { p: qrot(flip(b.q), home.p.map((v, i) => v + (m.slide?.[i] ?? 0) - b.p[i])), q: qmul(flip(b.q), home.q), s: p.home.s };
    }
    const size = s.weight ?? clamp(Math.cbrt(span3(p.mesh)) * 0.95 - 0.12);
    return { ...p, off, ride: s.ride, rel, steps, with: s.with, moves: s.with ? [] : steps, inside: !!p.inside, size, pop: s.pop ?? mix(BEATS.latch[0], BEATS.latch[1] - 0.02, clamp((2.1 - c[0]) / 4.2)), away: qrot(flip(b.q), out.map((v) => v / k)), low: extremes(p.mesh, off), grip: s.grip ?? [0, 0, 0], link: p.inside ? null : s.link ?? steps.some((m) => m.lift) };
  });
  return me;
}
function span3(m) { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < m.pos.length; i++) { const k = i % 3, v = m.pos[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } return lo.reduce((t, v, k) => t * Math.max(0.05, hi[k] - v), 1); }

/** The handful of points of a mesh that can be the lowest one, whichever way it is turned. */
function extremes(m, off) {
  const out = [], P = m.pos, n = P.length / 3;
  for (let a = 0; a < 64; a++) {
    const y = 1 - (2 * a + 1) / 64, r = Math.sqrt(1 - y * y), d = [Math.cos(a * 2.4) * r, y, Math.sin(a * 2.4) * r];
    let best = -1e9, at = 0;
    for (let i = 0; i < n; i++) { const v = P[i * 3] * d[0] + P[i * 3 + 1] * d[1] + P[i * 3 + 2] * d[2]; if (v > best) { best = v; at = i; } }
    out.push([P[at * 3] - off[0], P[at * 3 + 1] - off[1], P[at * 3 + 2] - off[2]]);
  }
  return out;
}
/** A telescopic carrier: dark sleeve, bright rod, a pad at the far end. Unit length along +y. */
function linkMesh() {
  const c = rod([0, 0.26, 0], 0.042, 0.52, MAT.under, 'y', 8);
  c.add(rod([0, 0.7, 0], 0.024, 0.62, MAT.chrome, 'y', 7)).add(rod([0, 0.0, 0], 0.06, 0.07, MAT.steel, 'y', 8)).add(rod([0, 0.98, 0], 0.055, 0.04, MAT.steel, 'y', 8));
  return tidy(c).done();
}

/**
 * Where everything is at shift t (0 = car, 1 = robot).
 * `stance` is the pose the robot is heading for, `ride` the car body's own small motion on its springs.
 */
export function arrange(bot, t, stance, { ride = 0 } = {}) {
  const items = [], { list, bones } = bot;
  t = clamp(t);
  if (t <= 0) {
    for (const p of list) items.push({ mesh: p.mesh, plan: p.mesh.plan, name: p.name, off: p.off, pose: p.roll ? p.home : { ...p.home, p: [p.home.p[0], p.home.p[1] + ride, p.home.p[2]] } });
    return { items, bones: null };
  }
  const { bones: B, stance: s } = bonesAt(bot, t, stance), glad = stance ?? bot.rest, up = ramp(...BEATS.head, t);
  // Springs: down on the brace, a heave up as the catches go, level again before the wheels leave the ground.
  const k0 = clamp(t / 0.075), squat = -0.055 * Math.sin(Math.PI * Math.pow(k0, 0.8)) + 0.022 * Math.sin(Math.PI * clamp((t - 0.075) / 0.07)) - 0.03 * Math.sin(Math.PI * clamp((t - 0.19) / 0.08)) + ride * (1 - ramp(0.02, 0.1, t));
  const born = bot.born ?? [0.13, 0.2];
  // The head comes up out of the chest first and turns to look ahead second.
  const h = 1 - ramp(0, 0.72, up), nod = pose([0, -0.74 * h, 0], turn(0, 0, 60 * (1 - ramp(0.3, 1, up))), mix(1, 0.72, h));
  if (t > born[0]) for (const n in bones) {
    const p = bones[n], w = mix(0.35, 1, ramp(...born, t));
    let q = B[p.bone];
    if ((p.bone === 'head' || p.bone === 'aerial') && up < 1) q = chain(chain(B.head, nod), chain(undo(B.head), q));
    if (w < 1) q = { ...q, s: q.s * w };
    let shut = 0;
    if (p.eye) shut = t < BEATS.eyes ? 1 : n === 'eyeR' ? Math.max(glad.wink ?? 0, 1 - (glad.eyes ?? 1)) : 1 - (glad.eyes ?? 1);
    items.push({ mesh: p.mesh, pose: q, shut, bone: p.bone });
  }
  // The spine telescopes between the two halves until they meet.
  const a = B.waist, b = B.chest, gap = Math.hypot(...a.p.map((v, i) => b.p[i] - v));
  if (bot.look.strut !== false && t > born[1] && t < BEATS.rise[1] + 0.06 && gap > 0.5) items.push({ mesh: bones.spine.mesh, bone: 'strut', M: along(a.p, b.p, 0.62, 0.7 * ramp(born[1], born[1] + 0.06, t)) });
  const small = bot.small ?? SMALL, tight = span(...BEATS.ripple, t), spin = -B.ground.p[0] / (bot.car.wheels.r ?? 0.35);
  const at = {};
  for (const p of list) {
    // Some parts never leave the panel they sit in: a lamp stays in its wing.
    if (p.with) { const h = at[p.with]; items.push({ mesh: p.mesh, pose: chain(chain(h.pose, undo(h.home)), p.home), off: p.off, plan: p.mesh.plan, name: p.name }); continue; }
    const bone = B[p.ride], last = p.steps[p.steps.length - 1];
    let q = rigid(bone, p.rel, 1);
    // The chest grows as it unfolds and pushes the front panels ahead of it.
    const push = p.ride === 'chest' ? qrot(bone.q, [0.42 * (Math.min(1, bone.s) - small), 0, 0]) : null, ahead = (g) => { if (push) g.p = g.p.map((v, i) => v + push[i]); };
    ahead(q);
    if (p.ride === 'ground') q.q = qmul(quat(0, 0, 1, spin), q.q);
    if (squat && !p.roll) q.p[1] += squat;
    for (const m of p.steps) {
      const u = span(m.from, m.to, t);
      if (u <= 0) break;
      const goal = m.rel ? rigid(B[p.ride], m.rel, 1) : rigid(B[m.bone], m.pose, B[m.bone].s), e = (m.ease ?? drive)(u);
      if (m.rel) ahead(goal);
      if (m.rel && squat && !p.roll) goal.p[1] += squat;
      q = screw(q, goal, e);
      if (m.lift && u < 1) { const w = m.out ? qrot(B[m.bone].q, m.out) : qrot(bone.q, p.away), h = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 1.4) * m.lift; q.p = q.p.map((v, i) => v + w[i] * h); }
    }
    // Pop: the catch lets go and the panel stands a finger proud until its own move is done.
    let out = p.roll || p.inside ? 0 : 0.04 * drive(span(p.pop, p.pop + 0.022, t)) * (1 - ramp(last.to - 0.06, last.to, t));
    if (out) { const w = qrot(bone.q, p.away); q.p = q.p.map((v, i) => v + w[i] * out); }
    if (tight > 0 && tight < 1 && !p.inside) { const k = clamp((tight - 0.62 * clamp(q.p[1] / 4)) / 0.3); q.s *= 1 + 0.06 * Math.sin(Math.PI * k) * (1 - 0.3 * k); }
    // Nothing goes through the ground: a panel that touches it is carried on top of it.
    if (t < BEATS.stepR[1] && q.p[1] < 1.6) { let y = 0; for (const c of p.low) y = Math.min(y, qrot(q.q, c)[1] * q.s + q.p[1]); if (y < 0) q.p[1] -= y; }
    at[p.name] = { pose: q, home: p.home };
    items.push({ mesh: p.mesh, pose: q, off: p.off, plan: p.mesh.plan, name: p.name });
    // A carrier arm holds every panel that has to leave the body on its way.
    if (p.link && t > p.steps[0].from && t < last.to) {
      const carry = p.steps.find((m) => m.lift) ?? last, c = B[last.bone], from = chain(c, pose(last.anchor ?? last.pose.p.map((v, i) => v * (i === 1 ? 0.9 : 0.25)))).p, hand = chain(q, pose(p.grip)).p, l = Math.hypot(...from.map((v, i) => hand[i] - v));
      const w = ramp(0.16, 0.34, l) * ramp(carry.from - 0.05, carry.from - 0.01, t) * (1 - ramp(last.to - 0.03, last.to, t));
      if (w > 0.02) items.push({ mesh: bot.link, M: along(from, hand, 1, w), bone: 'link' });
    }
  }
  return { items, bones: B, stance: s };
}
/** A part bolted to a bone: offset in metres, its own size kept whatever the bone's size is. */
const rigid = (b, r, k) => { const v = qrot(b.q, r.p); return { p: [b.p[0] + v[0] * k, b.p[1] + v[1] * k, b.p[2] + v[2] * k], q: qmul(b.q, r.q), s: r.s }; };
/** Matrix that stretches a mesh running up +y so that it reaches from a to b. */
function along(a, b, len, wide = 1) {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), y = d.map((v) => v / l), up = Math.abs(y[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], k = l / len;
  let x = [y[1] * up[2] - y[2] * up[1], y[2] * up[0] - y[0] * up[2], y[0] * up[1] - y[1] * up[0]]; const xl = Math.hypot(...x); x = x.map((v) => v / xl);
  const zz = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  return [0, 1, 2].flatMap((i) => [x[i] * wide, y[i] * k, zz[i] * wide, a[i]]);
}

/** 12-number matrix for an item, with the part's own centre taken off first. */
export function place(root, it) {
  if (it.M) { const r = matrix(root), m = it.M, o = new Array(12); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = r[i * 4] * m[j] + r[i * 4 + 1] * m[4 + j] + r[i * 4 + 2] * m[8 + j] + (j === 3 ? r[i * 4 + 3] : 0); return o; }
  const m = matrix(chain(root, it.pose)), o = it.off;
  if (o) for (let r = 0; r < 3; r++) m[r * 4 + 3] -= m[r * 4] * o[0] + m[r * 4 + 1] * o[1] + m[r * 4 + 2] * o[2];
  return m;
}
export { undo };
