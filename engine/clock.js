// The clock of a film: how long each phase lasts, and every moment worth hearing in it.
// Picture and sound both read this file, so a panel and its clank can never drift apart.
import { MOVES } from './moves.js';

export const TIME = { wake: 1.6, shift: 6.4, back: 5.2, rest: 1.5 };

/** Big beats of the shift, as fractions of it. shift.js moves the body by these same numbers. */
export const BEATS = {
  brace: [0, 0.075], // springs squat, revs rise
  latch: [0.06, 0.17], // panels pop a finger's width, nose to tail
  open: [0.13, 0.34], // doors, wings and tail swing on their hinges
  rise: [0.25, 0.5], // back legs push, the middle climbs, nose and tail hang down
  arms: [0.44, 0.63],
  head: [0.54, 0.67],
  stepL: [0.6, 0.71], // each step ends with the foot hitting the ground
  stepR: [0.73, 0.84],
  ripple: [0.8, 0.93], // armour tightens from feet to shoulders
  eyes: 0.93,
  fists: [0.92, 1],
};

/** Wake, shift, move, shift back, rest. The film ends on the frame it began with. */
export function score(move) {
  const m = MOVES[move].length, a = TIME.wake, b = a + TIME.shift, c = b + m, d = c + TIME.back;
  return { wake: 0, shift: a, move: b, back: c, rest: d, end: d + TIME.rest, length: m };
}

/**
 * Everything audible in a film, in seconds from its start, in order.
 * { at, kind, len, power 0..1, side -1..1, name }
 * `parts` is the robot's list of moving parts: { name, size, inside, pop, moves: [{ from, to, kind }] },
 * from/to as fractions of the shift, kind 'swing' | 'slide' | 'fold'.
 */
export function cues(move, parts) {
  const s = score(move), out = [], add = (at, kind, power = 0.6, len = 0, side = 0, name = '') => out.push({ at, kind, power, len, side, name });
  add(0.35, 'starter', 0.7, 0.55); add(0.85, 'fire', 0.8); add(1.0, 'lamps', 0.4); add(0.9, 'idle', 0.6, s.shift - 0.9 + BEATS.brace[1] * TIME.shift);
  const run = (start, len, T) => {
    const back = T(0) > T(1), w = (a, b) => { const p = [T(a), T(b)].sort((x, y) => x - y); return [start + p[0] * len, (p[1] - p[0]) * len]; };
    const B = BEATS;
    let [t, l] = w(...B.brace); if (back) add(t + l, 'settle', 0.8); else { add(t, 'rev', 1, l * 1.3); add(t + l, 'steam', 0.5, 0.5); }
    [t, l] = w(...B.rise); add(t, back ? 'lower' : 'thrust', 1, l);
    [t, l] = w(...B.arms); add(t, 'servo', 0.8, l);
    [t, l] = w(...B.head); add(t, 'neck', 0.6, l);
    for (const [k, side] of [['stepL', -1], ['stepR', 1]]) { [t, l] = w(...B[k]); add(t, 'servo', 0.6, l, side * 0.4); add(t + l, 'stomp', back ? 0.7 : 1, 0, side * 0.3); }
    [t, l] = w(...B.ripple); add(t, 'ripple', 0.7, l);
    add(start + T(B.eyes) * len, back ? 'eyesOff' : 'eyes', 0.6);
    for (const p of parts) {
      if (p.inside) continue;
      const side = /^bumper/.test(p.name) ? 0 : p.name.endsWith('L') ? -0.5 : p.name.endsWith('R') ? 0.5 : 0, big = p.size;
      if (p.pop !== undefined) add(start + T(p.pop) * len, 'latch', 0.3 + big * 0.4, 0, side, p.name);
      for (const m of p.moves) { [t, l] = w(m.from, m.to); add(t, m.kind, 0.3 + big * 0.5, l, side, p.name); add(t + l, 'lock', 0.35 + big * 0.65, 0, side, p.name); }
    }
  };
  run(s.shift, TIME.shift, (t) => t);
  add(s.back - 0.05, 'charge', 0.6, 0.6);
  run(s.back, TIME.back, (t) => 1 - t);
  for (const [t, kind, power = 0.6, len = 0.3] of MOVES[move].marks) add(s.move + t, kind, power, len);
  add(s.rest, 'idle', 0.5, 0.75); add(s.rest + 0.75, 'engineOff', 0.6); add(s.rest + 0.95, 'tick', 0.3);
  return out.sort((a, b) => a.at - b.at);
}
