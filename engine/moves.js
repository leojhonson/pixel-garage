// The four things a robot can do once it is standing. A move is a function of time that returns a
// stance and, for the spin, a heading. The body has to say it alone: nothing floats beside it.
//
// A move is a row of keys, each a pose to go to. The body does not arrive all at once: hips lead,
// the chest follows, then the hands, then the fingers. That order is most of what makes it look alive.
import { clamp, mix, qmul, ramp, smooth, span, turn } from './math.js';
import { aim, blendStance } from './robot.js';

const TAU = Math.PI * 2, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
/** Quick travel, short overshoot, then stillness: how machines with good manners move. */
const snap = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 4.6));
/** Slow out of the old pose, fast in the middle, a hair past the new one, back. */
const swing = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.45 ? 2.6 * t * t : 1 - 0.95 * Math.pow((1 - t) / 0.55, 2.4) * Math.cos((t - 0.45) * 5.4) * 0.5);
const soft = (t) => smooth(clamp(t));

export function breathe(rest, u, amount = 1) {
  const b = Math.sin(u * TAU * 0.45) * amount;
  return { ...rest, hips: [rest.hips[0], rest.hips[1] - 0.012 * (1 - b) * amount, rest.hips[2]], chest: turn(b * 1.2), handL: [rest.handL[0], rest.handL[1] + b * 0.015, rest.handL[2]], handR: [rest.handR[0], rest.handR[1] + b * 0.015, rest.handR[2]] };
}

// ---- Tools ------------------------------------------------------------------

/** How late each part of the body follows, in seconds. */
const LATE = [[/^(hips|turnHips|foot|toe|knee)/, 0], [/^waist/, 0.025], [/^(chest|tuck|shrug)/, 0.045], [/^(head|eyes|wink|aerial)/, 0.06], [/^(hand|pole)/, 0.05], [/^wrist/, 0.085], [/^(grip|thumb|fan)/, 0.1]];
/** Keys are [start, length, pose, ease]. Later keys take over from wherever the body is by then. */
function play(rest, keys, u, late = 1) {
  const out = { ...rest };
  for (const [names, wait] of LATE) {
    const mine = Object.keys(rest).filter((k) => names.test(k)), t = u - wait * late;
    let s = Object.fromEntries(mine.map((k) => [k, rest[k]]));
    for (const [at, len, pose, ease = swing] of keys) {
      if (t <= at) break;
      const goal = Object.fromEntries(mine.map((k) => [k, pose[k]])), v = span(at, at + len, t), n = blendStance(s, goal, ease(v));
      // A foot that has somewhere to go is picked up, carried and put down.
      for (const k of ['footL', 'footR']) if (n[k]) { const w = soft(v), d = Math.hypot(goal[k][0] - s[k][0], goal[k][2] - s[k][2]); n[k] = [mix(s[k][0], goal[k][0], w), mix(s[k][1], goal[k][1], w) + Math.min(0.14, d * 0.4) * Math.sin(Math.PI * w), mix(s[k][2], goal[k][2], w)]; }
      s = n;
    }
    Object.assign(out, s);
  }
  return out;
}
/** Arms by direction: where the upper arm points and where the forearm points, in the space of the chest. */
const limbs = (rest) => {
  const [a, b, sy, sz] = rest.build, reach = (a + b) / 1.42, side = { L: 1, R: -1 };
  const to = (k, p, pole) => ({ ['hand' + k]: p.map((v) => v / reach), ['pole' + k]: pole });
  // `up`, `fore` and everything else are given for the left side; the right gets the mirror image.
  const flip = (k, v) => [v[0], v[1], v[2] * side[k]];
  const arm = (k, up, fore, o = {}) => {
    const p = unit(flip(k, up)), q = unit(flip(k, fore)), r = { ...to(k, [p[0] * a + q[0] * b, sy + p[1] * a + q[1] * b, side[k] * sz + p[2] * a + q[2] * b], p) };
    const hand = o.fingers ? flip(k, o.fingers) : q, palm = flip(k, o.palm ?? [0.2, 0, -1]);
    r['wrist' + k] = aim(hand, palm, side[k]);
    for (const n of ['grip', 'thumb', 'fan']) if (o[n] !== undefined) r[n + k] = o[n];
    return r;
  };
  return { arm, to, flip, both: (...q) => ({ ...arm('L', ...q), ...arm('R', ...q) }) };
};
const FIST = { grip: 1, thumb: 0 }, FLAT = { grip: 0, thumb: 0, fan: -0.25 };
const blink = (u, ...at) => (at.some((t) => u > t && u < t + 0.13) ? -1 : 1);

// ---- Hello --------------------------------------------------------------------

const HI = {
  length: 4.2,
  marks: [[0.1, 'servo', 0.5, 0.35], [0.45, 'servo', 0.8, 0.45], [0.92, 'click', 0.6], [1.15, 'wave', 0.6, 0.36], [1.51, 'wave', 0.6, 0.36], [1.87, 'wave', 0.6, 0.36], [2.23, 'wave', 0.6, 0.36], [2.59, 'wave', 0.5, 0.36], [3.1, 'servo', 0.7, 0.55], [3.68, 'click', 0.5]],
  at(rest, u) {
    const { arm } = limbs(rest), h = rest.hips[1];
    // Five even swings from the elbow. The hand trails the arm, the body rocks against it.
    const go = ramp(0.93, 1.15, u) * (1 - ramp(2.86, 3.12, u)), w = -Math.cos(((u - 1.15) * Math.PI) / 0.36) * go, trail = -Math.cos(((u - 1.225) * Math.PI) / 0.36) * go;
    const onHip = arm('L', [-0.42, -0.86, 0.42], [0.42, -0.55, -0.62], { fingers: [0.5, -0.35, -0.75], palm: [-0.3, -0.5, -0.8], grip: 0.75, thumb: 0.5 });
    const ready = { ...rest, ...arm('R', [0.1, -0.95, 0.35], [0.85, 0.1, 0.1], { palm: [0, 0, -1], grip: 0.3, thumb: 0.5 }), ...onHip, hips: [0.02, h - 0.12, 0.05], turnHips: turn(-2, 2, -4), waist: turn(-3, 0, -8), head: turn(8, -7, 2) };
    const lean = 13 + w * 20, a = (lean * Math.PI) / 180, b = ((lean + (trail - w) * 26 - 2) * Math.PI) / 180;
    const wave = {
      ...rest, ...onHip,
      ...arm('R', [0.16, 0.02, 1], [0.1, Math.cos(a), Math.sin(a)], { fingers: [0.02, Math.cos(b), Math.sin(b)], palm: [0.95, 0.12, 0.16], grip: 0, thumb: 1, fan: 1.25 }),
      hips: [0.02, h - 0.05 - Math.abs(w) * 0.012, 0.12 - w * 0.012], turnHips: turn(0, -5, 0), waist: turn(1, 5 + w * 1.6, 4), chest: turn(2, 6 + w * 2, 3), head: turn(6, -13 - w * 2.5, -4),
      footL: [0.0, 0, 0.4], footR: [0.12, 0, -0.52], toeR: turn(0, 0, 26),
    };
    const s = play(rest, [[0.06, 0.4, ready], [0.42, 0.52, wave], [3.12, 0.62, rest]], u);
    // While it waves the hand must not lag behind its own swing.
    if (u > 0.98 && u < 3.1) for (const k of ['handR', 'poleR', 'wristR', 'waist', 'chest', 'head']) s[k] = wave[k];
    const nod = Math.sin(Math.PI * span(2.98, 3.4, u)) * 14;
    if (nod) s.head = blendStance({ q: s.head }, { q: turn(6 - nod, -6, 0) }, Math.sin(Math.PI * span(2.98, 3.4, u))).q;
    s.eyes = blink(u, 2.05, 3.12);
    return { stance: s };
  },
};

// ---- Love ---------------------------------------------------------------------

const LOVE = {
  length: 5.2,
  marks: [[0.2, 'servo', 0.7, 0.6], [0.98, 'beat', 0.9], [1.58, 'beat', 1], [2.0, 'servo', 0.9, 0.6], [2.64, 'click', 0.8], [2.7, 'glow', 0.7, 1.6], [4.35, 'servo', 0.8, 0.6]],
  at(rest, u) {
    const { arm, both, to, flip } = limbs(rest), h = rest.hips[1], [, , sy, sz, hs, neck] = rest.build;
    const beat = (c) => { const t = (u - c + 0.06) / 0.48; return t <= 0 || t >= 1 ? 0 : t < 0.32 ? soft(t / 0.32) : 1 - soft((t - 0.32) / 0.68); }, b = beat(0.95) + beat(1.55) * 1.15;
    const pair = (p, pole, fingers, palm, o) => Object.assign({}, ...['L', 'R'].map((k) => ({ ...to(k, flip(k, p), flip(k, pole)), ['wrist' + k]: aim(flip(k, fingers), flip(k, palm), k === 'L' ? 1 : -1), ['grip' + k]: o.grip, ['thumb' + k]: o.thumb, ['fan' + k]: o.fan ?? 0.1 })));
    // Hands laid on the chest, one from each side; the heart inside pushes them out.
    const heart = {
      ...rest, ...pair([0.6 + b * 0.15, 0.16 + b * 0.05, 0.4 + b * 0.1], [-0.1, -0.6, 1], [0.0, 0.62, -0.62], [-1, 0, -0.1], { grip: 0.12, thumb: 0.45, fan: 0.4 }),
      shrug: b * 0.06, hips: [b * 0.03, h - 0.09 + b * 0.05, 0], waist: turn(-3 + b * 3), chest: turn(-3 + b * 8), head: turn(-9 + b * 5, 5),
    };
    const gather = { ...heart, hips: [0, h - 0.16, 0], waist: turn(-8), chest: turn(-6), head: turn(-14) };
    const sway = Math.sin((u - 2.66) * TAU * 0.62) * ramp(2.6, 3.0, u) * (1 - ramp(3.95, 4.3, u));
    // Arms drawn as a heart: out to the elbows, up to the wrists, hands bowing down to meet.
    const crown = {
      ...rest, ...pair([0.1, neck + 1.0, 0.36 * (hs / 1.18)], [0.0, -0.1, 1], [0.06, -0.62, -0.78], [0.05, -0.78, 0.62], { grip: 0.12, thumb: 0, fan: -0.2 }), tuck: 0.24, shrug: 0.13,
      hips: [0, h - 0.02, sway * 0.1], turnHips: turn(0, sway * 3), waist: turn(2, sway * 3), chest: turn(1, sway * 3.5), head: turn(5, -sway * 7),
      footL: [0.02, 0, 0.34], footR: [0.02, 0, -0.34], aerial: 0,
    };
    const s = play(rest, [[0.12, 0.7, heart], [1.86, 0.3, gather, soft], [2.06, 0.6, crown], [4.3, 0.3, { ...crown, hips: [0, h - 0.08, 0] }, soft], [4.42, 0.66, rest]], u, 0.7);
    // Hands go round the outside of the head, never through it.
    const out = Math.sin(Math.PI * span(2.06, 2.62, u)) + Math.sin(Math.PI * span(4.42, 4.98, u));
    if (out > 1e-6) for (const [k, e] of [['L', 1], ['R', -1]]) { s['hand' + k] = [s['hand' + k][0] + out * 0.1, s['hand' + k][1], s['hand' + k][2] + e * out * 0.62]; const w = Math.min(1, out); s['pole' + k] = s['pole' + k].map((v, i) => mix(v, [0, -0.3, e][i], w)); }
    s.eyes = blink(u, 0.62, 2.12, 3.3);
    // Turns square to the viewer, so that both halves of the heart are the same.
    return { stance: s, heading: 15 * (ramp(1.95, 2.55, u) - ramp(4.4, 5.05, u)) };
  },
};

// ---- Dance --------------------------------------------------------------------

const BEAT = 0.5;
const DANCE = {
  length: 8.5,
  beat: BEAT,
  // One soft joint noise on every beat; the drums are written on the same clock.
  marks: Array.from({ length: 14 }, (_, i) => [i * 0.5 + 0.02, i % 4 === 3 ? 'click' : 'servo', 0.35, 0.22]),
  at(rest, u) {
    const { arm, both } = limbs(rest), h = rest.hips[1], other = { L: 'R', R: 'L' }, sg = { L: 1, R: -1 };
    const open = { grip: 0, thumb: 0.8, fan: 0.9 };
    // Shapes. `k` is the side the weight goes to.
    const crouch = { ...rest, ...both([0.1, -0.95, 0.4], [0.95, 0.3, -0.25], { palm: [0, -0.3, -1], ...FIST }), hips: [-0.02, h - 0.26, 0], turnHips: turn(-6), waist: turn(-8), head: turn(8), footL: [0.04, 0, 0.5], footR: [0.04, 0, -0.5] };
    const drop = { ...rest, ...both([0.2, -0.8, 0.75], [0.25, -0.75, 0.7], { palm: [0, -1, -0.2], fingers: [0.2, 0.05, 1], ...open }), hips: [-0.04, h - 0.3, 0], turnHips: turn(-8), waist: turn(-10), chest: turn(-4), head: turn(-8), footL: [0.04, 0, 0.44], footR: [0.04, 0, -0.44], kneeL: [1, 0, 0.6], kneeR: [1, 0, -0.6] };
    const line = (k) => { const e = sg[k], o = other[k]; return { ...rest, // one long slant from fist to fist
      ...arm(k, [0.12, 0.72, 0.9], [0.1, 0.85, 0.8], { palm: [1, 0, 0], ...open }), ...arm(o, [0.05, -0.55, 0.9], [0.1, -0.5, 0.95], { palm: [1, 0, 0], ...open }),
      hips: [0, h - 0.2, e * 0.24], turnHips: turn(0, -e * 8, e * 6), waist: turn(0, -e * 6, 0), chest: turn(0, -e * 4), head: turn(8, -e * 8, e * 24),
      ['foot' + k]: [0.06, 0, e * 0.62], ['foot' + o]: [0.0, 0, -e * 0.62], ['toe' + k]: turn(0, 0, -e * 30), ['toe' + o]: turn(0, 0, -e * -8) }; };
    const square = (k) => { const e = sg[k], o = other[k]; return { ...rest, // straight shoulders, one hand up and one hand down
      ...arm(k, [0.05, 0, 1], [0.12, 1, 0.02], { palm: [1, 0, 0], ...FLAT }), ...arm(o, [0.05, 0, 1], [0.12, -1, 0.02], { palm: [-1, 0, 0], ...FLAT }),
      hips: [0, h - 0.1, -e * 0.12], turnHips: turn(0, e * 6), waist: turn(0, -e * 6), head: turn(5, 0, e * 34), footL: [0.02, 0, 0.36], footR: [0.02, 0, -0.36] }; };
    const gate = { ...rest, ...both([0.05, 0.1, 1], [0.12, 1, 0.05], { palm: [1, 0, 0], ...open }), hips: [0, h - 0.34, 0], head: turn(6), footL: [0.02, 0, 0.66], footR: [0.02, 0, -0.66], toeL: turn(0, 0, -38), toeR: turn(0, 0, 38), kneeL: [1, 0, 0.9], kneeR: [1, 0, -0.9] };
    const hug = { ...rest, // forearms stacked in front of the chest
      ...arm('L', [0.75, -0.25, 0.55], [0.22, -0.02, -1], { palm: [-1, 0, 0], ...FLAT }), ...arm('R', [0.75, 0.05, 0.55], [0.22, 0.05, -1], { palm: [-1, 0, 0], ...FLAT }),
      hips: [-0.06, h - 0.08, 0], turnHips: turn(6), waist: turn(6), head: turn(-16), footL: [0.02, 0, 0.3], footR: [0.02, 0, -0.3] };
    const sky = (k) => { const e = sg[k], o = other[k]; return { ...rest, // one arm to the sky, hip thrown out, fist on the other hip
      ...arm(k, [0.12, 0.72, 0.85], [0.08, 1, 0.5], { palm: [1, 0, 0], grip: 0, thumb: 0.2, fan: 0.2 }), ...arm(o, [-0.35, -0.7, 0.75], [0.35, -0.62, -0.7], { palm: [0, -0.5, -1], ...FIST }),
      hips: [0, h - 0.12, -e * 0.2], turnHips: turn(0, e * 9, -e * 8), waist: turn(2, -e * 13), chest: turn(2, -e * 5), head: turn(14, -e * 6, e * 20),
      ['foot' + k]: [0.14, 0, e * 0.52], ['foot' + o]: [-0.04, 0, -e * 0.42], ['toe' + k]: turn(0, 0, -e * 34) }; };
    const low = (k) => { const e = sg[k], o = other[k]; return { ...rest, // the same arm sweeps down across the body
      ...arm(k, [0.85, -0.42, 0.12], [0.55, -0.6, -0.6], { palm: [-0.3, 0, -1], grip: 0, thumb: 0.2, fan: 0.2 }), ...arm(o, [-0.35, -0.7, 0.75], [0.35, -0.62, -0.7], { palm: [0, -0.5, -1], ...FIST }),
      hips: [0, h - 0.24, e * 0.16], turnHips: turn(-4, -e * 6, e * 10), waist: turn(-8, e * 6, e * 6), head: turn(-8, 0, e * -14),
      ['foot' + k]: [0.14, 0, e * 0.52], ['foot' + o]: [-0.04, 0, -e * 0.42], ['toe' + k]: turn(0, 0, -e * 34) }; };
    const march = (k) => { const e = sg[k], o = other[k]; return { ...rest, // knee up, opposite fist up
      ...arm(o, [0.3, -0.45, 0.95], [0.4, 1, 0.05], { palm: [0, 0, -1], ...FIST }), ...arm(k, [-0.45, -0.82, 0.5], [0.45, -0.75, 0.3], { palm: [0, 0, -1], ...FIST }),
      hips: [0.0, h - 0.04, -e * 0.24], turnHips: turn(4, -e * 5, e * 10), waist: turn(-3, e * 7, -e * 16), head: turn(6, e * 2, e * 6),
      ['foot' + k]: [0.22, 0.78, e * 0.42], ['knee' + k]: [1, 0, e * 0.75], ['foot' + o]: [0.0, 0, -e * 0.3], ['toe' + k]: turn(-24, 0, -e * 6) }; };
    const wind = { ...rest, ...arm('L', [0.35, -0.35, 1], [0.8, 0.2, 0.55], { palm: [0, -1, 0], ...FLAT }), ...arm('R', [0.6, -0.45, 0.5], [0.35, 0.1, -1], { palm: [-1, 0, 0], ...FLAT }), hips: [0, h - 0.24, 0], turnHips: turn(0, 0, -12), waist: turn(0, 0, -20), head: turn(4, 0, 20), footL: [0.02, 0, 0.36], footR: [0.02, 0, -0.36] };
    const twirl = { ...rest, ...arm('L', [0.5, 0.35, 0.8], [0.1, 1, -0.75], { palm: [0, 0, -1], ...FLAT }), ...arm('R', [0.5, 0.35, 0.8], [0.1, 1, -0.75], { palm: [0, 0, -1], ...FLAT }), hips: [0, h + 0.05, 0], head: turn(8), footL: [0.03, 0.02, 0.17], footR: [0.03, 0.02, -0.17], toeL: turn(-10, 0, -8), toeR: turn(-10, 0, 8) };
    const finish = { ...rest, // deep side lunge, one arm flung high, the other low
      ...arm('R', [0.15, 0.95, 0.75], [0.1, 1, 0.6], { palm: [1, 0, 0], ...open }), ...arm('L', [-0.35, -0.7, 0.75], [0.35, -0.62, -0.7], { palm: [0, -0.5, -1], ...FIST }),
      hips: [0, h - 0.34, 0.2], turnHips: turn(0, -4, 6), waist: turn(2, 8), chest: turn(4, 5), head: turn(12, 4, -14), footL: [0.04, 0, 0.72], footR: [0.16, 0, -0.86], toeL: turn(0, 0, -34), toeR: turn(0, 0, 42), kneeL: [1, 0, 0.7], kneeR: [1, 0, -0.5] };
    const row = [crouch, line('L'), line('R'), drop, square('L'), square('R'), gate, hug, sky('R'), low('R'), march('L'), march('R'), wind];
    const T = (b) => b * BEAT, keys = row.map((p, i) => [T(i), i === 0 ? 0.42 : 0.4, p]);
    keys.push([T(12.6), 0.45, twirl], [T(14) - 0.06, 0.5, finish], [T(15.6), 0.6, rest, soft]);
    // Forearms swap by swinging forward round the elbow, not by folding through it.
    const hinge = { ...square('R'), ...both([0.05, 0, 1], [1, 0.05, 0.1], { palm: [0, -1, 0], ...FLAT }), head: turn(5) };
    keys.splice(6, 0, [T(6) - 0.09, 0.2, { ...gate, ...arm('L', [0.05, 0, 1], [1, 0.05, 0.1], { palm: [0, -1, 0], ...FLAT }) }, soft]);
    keys.splice(5, 0, [T(5) - 0.09, 0.2, hinge, soft]);
    const s = play(rest, keys, u, 0.8), b = u / BEAT;
    // Groove: the knees give on every beat and push up between them.
    const live = ramp(0.1, 0.5, u) * (1 - ramp(T(12), T(12.5), u)), dip = Math.pow(Math.abs(Math.cos(b * Math.PI)), 1.5) * (0.06 * live + 0.035 * ramp(T(14.6), T(15), u) * (1 - ramp(T(15.6), T(16), u)));
    s.hips = [s.hips[0], s.hips[1] - dip, s.hips[2]];
    s.eyes = blink(u, 3.45, 5.95, 7.3);
    // One full turn on the spot between beats 12 and 14.
    return { stance: s, heading: smooth(span(12.35, 14.1, b)) * 360 };
  },
};

// ---- Salute -------------------------------------------------------------------

const SALUTE = {
  length: 4.4,
  marks: [[0.12, 'servo', 0.5, 0.25], [0.42, 'heels', 0.9], [0.58, 'servo', 0.9, 0.42], [1.02, 'click', 0.9], [3.12, 'servo', 0.8, 0.32], [3.46, 'click', 0.7], [3.8, 'servo', 0.4, 0.4]],
  at(rest, u) {
    const { arm, both, to } = limbs(rest), h = rest.hips[1], [, , , , hs, neck] = rest.build;
    const down = { palm: [0, 0, -1], fingers: [0.04, -1, 0], ...FLAT, grip: 0.06 };
    const attention = { ...rest, ...both([-0.04, -1, 0.2], [0.12, -1, 0.02], down), hips: [0, h + 0.045, 0], waist: turn(2), chest: turn(4), head: turn(5), footL: [0, 0, 0.2], footR: [0, 0, -0.2], toeL: turn(0, 0, -20), toeR: turn(0, 0, 20) };
    const drop = { ...attention, hips: [0, h - 0.07, 0], waist: turn(-3), head: turn(0), footL: [0.02, 0, 0.42], footR: [0.01, 0.0, -0.22] };
    // Fingertips meet the brim; the wrist and elbow fall in line behind them.
    const dir = unit([0.1, 0.5, -0.86]), tip = [0.25, neck + 0.5, 0.24], wrist = tip.map((v, i) => v - dir[i] * 0.52 * hs);
    const salute = { ...attention, ...to('L', wrist, [0.1, 0.12, 1]), wristL: aim(dir, [0.72, -0.62, -0.28], 1), gripL: 0, thumbL: 0, fanL: -0.25, head: turn(6, 0, 2), chest: turn(5) };
    // On its way up and down the hand swings out in front, so the elbow never has to fold flat.
    const mid = { ...attention, ...arm('L', [0.12, -0.5, 0.9], [0.8, 0.5, -0.1], { palm: [0, -0.3, -1], ...FLAT }) };
    const s = play(rest, [[0.04, 0.24, drop, soft], [0.2, 0.26, attention, snap], [0.54, 0.26, mid, soft], [0.66, 0.36, salute, snap], [3.08, 0.2, mid, soft], [3.17, 0.28, attention, snap], [3.74, 0.55, rest]], u, 0.5);
    s.eyes = blink(u, 0.3, 2.3, 3.7);
    // Turns square to the viewer as the heels come together.
    return { stance: s, heading: 11 * (ramp(0.14, 0.42, u) - ramp(3.76, 4.25, u)) };
  },
};

/** Nothing alive stands quite still: a slow breath under every pose, gone again at both ends of the move. */
const alive = (move) => ({
  ...move,
  at(rest, u) {
    const r = move.at(rest, u), s = { ...r.stance }, k = ramp(0.1, 0.8, u) * (1 - ramp(move.length - 0.7, move.length - 0.05, u)), b = Math.sin(u * 2.6), c = Math.sin(u * 2.6 - 0.7), d = Math.sin(u * 1.7 + 0.4);
    if (k <= 0) return r;
    s.hips = [s.hips[0], s.hips[1] + b * 0.008 * k, s.hips[2] + d * 0.012 * k];
    s.chest = qmul(s.chest, turn(b * 1.3 * k, d * 0.7 * k)); s.head = qmul(s.head, turn(c * 1.6 * k, -d * 1.3 * k, d * 2 * k));
    for (const n of ['handL', 'handR']) s[n] = [s[n][0], s[n][1] + c * 0.008 * k, s[n][2]];
    return { ...r, stance: s };
  },
});
export const MOVES = { hi: alive(HI), love: alive(LOVE), dance: DANCE, salute: alive(SALUTE) };
