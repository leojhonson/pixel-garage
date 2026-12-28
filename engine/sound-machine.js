// The machine's voices: motor, joints, panels, feet. Each is built the way the thing itself is built:
// what touches, what rings, what pushes the air. Nothing here knows about time in the film.
import { clamp, mix, smooth } from './math.js';
import { RATE, Swing, TAU, bar, blend, draught, drop, ends, high, level, low, noise, plate, ring, shape, strip, touch, tube, wind } from './sound-kit.js';

/** Speed of a driven part: pull away, cruise, ease in. */
export const travel = (u, a = 0.24, b = 0.32) => smooth(clamp(u / a)) * smooth(clamp((1 - u) / b));
/** A joint that works in stages: runs, catches, runs further. Returns its speed curve and where it catches. */
export function stages(rnd, count = 2 + ((rnd() * 2) | 0)) {
  const w = Array.from({ length: count }, () => 0.6 + rnd()), sum = w.reduce((a, x) => a + x, 0), v = w.map((_, i) => 0.62 + 0.38 * rnd() + (i === count - 1 ? 0.1 : 0)), cut = [0];
  w.forEach((x, i) => cut.push(cut[i] + x / sum));
  const path = (u) => { let i = 0; while (i < count - 1 && u >= cut[i + 1]) i++; const x = (u - cut[i]) / (cut[i + 1] - cut[i]), lift = i ? 0.22 : 0; return Math.max(v[i] * travel(x, 0.3, 0.26), lift * (1 - smooth(clamp(x / 0.25))) * v[i], i < count - 1 ? 0.22 * v[i + 1] * smooth(clamp((x - 0.75) / 0.25)) : 0); };
  return { path, cut: cut.slice(1, -1) };
}
const between = (rnd, a, b) => a + (b - a) * rnd();

// ---- Motors and joints ----------------------------------------------------

/** Brushless motor with a gear on its shaft. The whine follows the speed; load makes it hunt and growl. */
export function servo(seconds, rnd, { from = 90, to = 320, load = 0.5, air = 0.07, path = travel, mesh = between(rnd, 4.6, 6.4) } = {}) {
  const b = strip(seconds), n = b.length, shaft = 1 / Math.round(between(rnd, 6, 9));
  const parts = [[1, 0.5], [1.007, 0.4], [2, 0.32], [2.985, 0.16], [mesh, 0.26], [mesh - shaft, 0.13], [mesh + shaft, 0.15], [mesh * 2.01, 0.05]], ph = parts.map(() => rnd()), slow = rnd() * 9;
  const body = new Swing(700, 1.3), hiss = new Swing(1200, 1.6), soft = low(4200);
  for (let i = 0; i < n; i++) {
    const t = i / RATE, u = i / n, v = path(u), hunt = 1 + load * (0.012 * Math.sin(TAU * (6.5 * t + slow)) + 0.007 * Math.sin(TAU * 17 * t)), f = (from + (to - from) * v) * hunt;
    if ((i & 15) === 0) { body.tune(380 + f * 2.6); hiss.tune(500 + f * 4.5); }
    let x = 0;
    for (let k = 0; k < parts.length; k++) { ph[k] += (f * parts[k][0]) / RATE; if (ph[k] >= 1) ph[k] -= 1; x += Math.sin(TAU * ph[k]) * parts[k][1]; }
    x *= 1 + load * 0.35 * Math.sin(TAU * ph[0] * 0.5);
    const y = Math.tanh(x * (0.8 + load)) * 0.6;
    b[i] = soft(y * 0.45 + body.run(y) * 0.9 + hiss.run(rnd() * 2 - 1) * air) * Math.pow(v, 1.15);
  }
  return ends(level(b), 0.004, 0.012);
}

/** A dry hinge under weight: it sticks, slips, sticks again, and the panel sings along. */
export function creak(seconds, rnd, { f = 420, rate = 55 } = {}) {
  const push = strip(seconds), n = push.length, a = between(rnd, 0.1, 0.35), w = between(rnd, 0.18, 0.4);
  for (let p = 0, i = 0; i < n; i++) {
    const u = i / n, e = Math.max(0, 1 - Math.abs(u - a - w / 2) / (w / 2)), r = rate * (0.5 + 1.1 * e);
    p += (r / RATE) * (1 + (rnd() - 0.5) * 0.4);
    if (p >= 1) { p -= 1 + (rnd() - 0.5) * 0.35; if (e > 0) { const g = Math.pow(e, 0.7) * (0.35 + 0.65 * rnd()); push[i] += g; if (i + 5 < n) push[i + 5] -= g * 0.6; } }
  }
  return ends(level(ring(push, seconds, plate(f, between(rnd, 0.6, 0.9), 0.022, rnd, 9))), 0.01, 0.03);
}
export function whoosh(seconds, rnd, lo, hi, q = 0.9, skew = 0.5) {
  const v = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, skew === 0.5 ? 1 : Math.log(0.5) / Math.log(skew))), 1.6);
  return level(draught(seconds, rnd, (t, u) => lo + (hi - lo) * v(u), q, (t, u) => v(u)));
}

/** Teeth on a rail, slow, fast, slow. Every tooth is a little different, every other one is stronger. */
export function ratchet(seconds, rnd, { slow = 14, fast = 46, f = 1500, path = travel } = {}) {
  const b = strip(seconds + 0.06), teeth = Array.from({ length: 7 }, (_, i) => level(ring(touch(0.35, rnd, 0.6), 0.05, [...bar(f * (0.86 + 0.05 * i), 0.009, rnd, 1.1), [f * 0.31, 0.7, 0.012]])));
  let last = -1;
  for (let t = 0.004, i = 0; t < seconds; i++) {
    const v = path(t / seconds);
    let k = (rnd() * 7) | 0;
    if (k === last) k = (k + 3) % 7;
    last = k;
    blend(b, teeth[k], t, (i & 1 ? 0.55 : 0.9) * (0.35 + 0.65 * v) * between(rnd, 0.75, 1));
    t += (1 / mix(slow, fast, v)) * between(rnd, 0.94, 1.06);
  }
  return level(b);
}
/** Steel running in a channel: rollers, grit, and the hollow tone of the rail. */
export function rail(seconds, rnd, f = 260) {
  const b = strip(seconds), d = Math.round(RATE / f), line = new Float32Array(d), s = new Swing(900, 0.8), lp = low(2600);
  for (let i = 0, k = 0; i < b.length; i++) {
    const v = travel(i / b.length);
    if ((i & 15) === 0) s.tune(500 + 1300 * v);
    const x = s.run(rnd() * 2 - 1) * v * (0.7 + 0.3 * Math.sin((TAU * i) / RATE * (18 + 24 * v)));
    line[k] = x + lp(line[k]) * 0.72; b[i] = line[k]; k = (k + 1) % d;
  }
  return ends(level(b), 0.004, 0.01);
}
/** Several plates sliding one into the next: brush, tick, brush, tick, closer and closer. */
export function shuffle(seconds, rnd, { count = 5, f = 520 } = {}) {
  const b = strip(seconds + 0.12), step = 1 / ((count * (count + 5)) / 2);
  for (let k = 0, t = 0.02 * seconds; k < count; k++) {
    const d = seconds * 0.94 * step * (count + 2 - k), pitch = f * Math.pow(1.122, k) * between(rnd, 0.97, 1.03);
    blend(b, wind(d, rnd, (_, u) => pitch * (2.2 + 1.6 * u), 1.1, (_, u) => Math.pow(u, 1.6) * Math.min(1, (1 - u) * 14)), t, 1.1);
    t += d;
    blend(b, level(ring(touch(0.5, rnd, 0.5, [[between(rnd, 0.007, 0.012), 0.4]]), 0.11, plate(pitch, between(rnd, 0.55, 0.85), 0.03, rnd, 11))), t, 0.55 + (0.45 * k) / count);
  }
  return level(b);
}

// ---- Panels seating -------------------------------------------------------

/** What a panel is made of decides how it rings. */
export function stuff(name) {
  if (/lamp|screen|hatch|mirror|glass/.test(name)) return 'glass';
  if (/bumper|grille|exhaust|steer/.test(name)) return 'chrome';
  if (/wheel/.test(name)) return 'wheel';
  if (/floor|engine|sill/.test(name)) return 'iron';
  return 'sheet';
}
function modesFor(kind, power, rnd) {
  const s = 1 - power;
  if (kind === 'glass') return [...plate(620 + 500 * s, 0.7, 0.06, rnd, 9), ...bar(2350 + 700 * rnd(), 0.05, rnd, 0.6).map(([f, a, d]) => [f, a * 0.35, d])];
  if (kind === 'chrome') return tube(430 + 380 * s + 60 * rnd(), 0.17, rnd, 0.95);
  if (kind === 'wheel') return [...tube(210 + 60 * rnd(), 0.11, rnd, 0.8), [88, 1.2, 0.05]];
  if (kind === 'iron') return plate(150 + 130 * s + 20 * rnd(), 0.8, 0.12, rnd, 12, 0.8);
  return plate(135 + 210 * s + 30 * rnd(), between(rnd, 0.55, 0.8), 0.075 + 0.06 * power, rnd, 16);
}
/**
 * A panel seats. rank 0 is one of the few that count (all layers), 1 supports, 2 is a small tick in the crowd.
 * `tone` tunes the after-ring to the music.
 */
export function lock(kind, power, rank, rnd, tone = 220) {
  if (rank > 1) return ends(level(ring(touch(0.4, rnd, 0.5, [[between(rnd, 0.01, 0.02), 0.45]]), 0.16, kind === 'sheet' || kind === 'iron' ? plate(between(rnd, 620, 980), 0.7, 0.03, rnd, 10) : bar(between(rnd, 900, 1500), 0.04, rnd, 0.8))), 0, 0.02);
  const b = strip(rank ? 0.5 : 1.3), hp = high(2200);
  // The bolt: a hard, tiny contact right at the start.
  blend(b, level(ring(touch(0.22, rnd, 0.4), 0.07, bar(between(rnd, 1900, 2700), 0.011, rnd, 1.25))), 0, 0.62);
  blend(b, shape(noise(0.012, rnd), (t) => Math.exp(-t / 0.0028)).map((x) => hp(x)), 0, 0.5);
  // The panel: two or three quick bounces before it lies still.
  const gap = between(rnd, 0.009, 0.016);
  blend(b, level(ring(touch(0.7 + power * 0.5, rnd, 0.35, [[gap, 0.42], [gap * 1.7, 0.2]]), 0.5, modesFor(kind, power, rnd))), 0, 0.62);
  // The body behind it: low, short, mostly felt.
  const lp = low(260);
  blend(b, drop(125 + 40 * rnd(), 58 + 22 * (1 - power), 0.018, 0.035 + 0.045 * power), 0, (rank ? 0.3 : 0.62) * power);
  blend(b, shape(noise(0.12, rnd), (t) => Math.exp(-t / 0.022)).map((x) => lp(x)), 0, 0.7 * power);
  // The latch behind the bolt drops a moment later.
  blend(b, level(ring(touch(0.4, rnd, 0.4), 0.12, bar(between(rnd, 900, 1300), 0.02, rnd, 0.9))), between(rnd, 0.032, 0.055), 0.22);
  if (!rank) blend(b, level(ring(touch(1.6, rnd, 0.1), 1.25, tube(tone, 0.15 + 0.17 * power, rnd, 0.8))), 0.001, 0.17 * power);
  return ends(level(b), 0, 0.03);
}
/** A small spring catch letting go: tick, and the spring's little falling twang. */
export function latch(power, rnd) {
  const b = strip(0.22), f = between(rnd, 1500, 2700) * (1.15 - 0.4 * power);
  blend(b, level(ring(touch(0.3, rnd, 0.5), 0.1, [...bar(f, 0.014, rnd, 0.9), [f * 0.24, 0.7, 0.012]])), 0, 0.8);
  blend(b, level(ring(touch(0.4, rnd, 0.5), 0.1, bar(f * 0.74, 0.012, rnd, 0.8))), between(rnd, 0.016, 0.03), 0.5);
  // Dispersive spring: many echoes, high ones arriving first.
  const d = Math.round(RATE / between(rnd, 240, 420)), line = new Float32Array(d);
  let k = 0, z = 0, y1 = 0;
  for (let i = 0; i < b.length; i++) { const x = (i < 30 ? rnd() * 2 - 1 : 0) + line[k] * 0.86, y = -0.6 * x + z; z = x + 0.6 * y; line[k] = (y + y1) * 0.5; y1 = y; k = (k + 1) % d; b[i] += y * 0.07 * Math.exp(-i / RATE / 0.05); }
  return ends(level(b), 0, 0.02);
}

// ---- The whole weight -----------------------------------------------------

/** Rams lifting two tonnes: a pump that labours faster and higher, oil in the pipes, steel complaining. */
export function thrust(seconds, rnd, down = false) {
  const b = strip(seconds + 0.25), n = b.length, oil = new Swing(500, 2.2), pipe = new Swing(240, 1.4), lp = low(900), knock = low(180);
  let pump = 0, gear = 0, sub = 0, kick = 0;
  for (let i = 0; i < n; i++) {
    const u = clamp(i / RATE / seconds), v = travel(u, down ? 0.1 : 0.16, down ? 0.3 : 0.12), e = down ? 1 - u : u, k = 0.55 + 0.45 * smooth(e);
    const strokes = down ? 9 - 4.5 * u : 5.2 + 4.4 * smooth(u);
    pump += strokes / RATE; if (pump >= 1) { pump -= 1; kick = 1; }
    const push = Math.pow(Math.max(0, Math.sin(TAU * pump)), 0.7) * 0.75 + 0.25, f = (down ? 150 - 62 * smooth(u) : 78 + 96 * Math.pow(u, 1.25)) * (1 + 0.035 * push);
    gear = (gear + f / RATE) % 1; sub = (sub + (f * 0.5) / RATE) % 1;
    if ((i & 15) === 0) { oil.tune(380 + 1050 * e * push + 160); pipe.tune(f * 2.02); }
    const saw = 2 * gear - 1 + 0.5 * Math.sin(TAU * gear * 3.02), strain = Math.tanh(lp(saw) * (1.2 + 1.6 * k)) * 0.36;
    kick *= 0.9988;
    b[i] = (Math.sin(TAU * sub) * 0.62 * k + pipe.run(strain) * 0.7 + strain * 0.42 + oil.run(rnd() * 2 - 1) * 0.2 * push + knock(kick * (rnd() * 2 - 1)) * 0.8) * v * (0.2 + 0.8 * push) * k;
  }
  return ends(level(b), 0.01, 0.05);
}
/** Long steel under load. A bowed beam: slow slips, low pitch, wandering. */
export function groan(seconds, rnd, f = 130, bend = 1.25) {
  const push = strip(seconds), n = push.length;
  for (let p = 0, i = 0; i < n; i++) { const u = i / n; p += ((f * mix(1, bend, u) * 0.5) / RATE) * (1 + (rnd() - 0.5) * 0.12); if (p >= 1) { p -= 1; push[i] = Math.pow(Math.sin(Math.PI * u), 1.5) * between(rnd, 0.5, 1); } }
  const b = ring(push, seconds, [[f * 1.5, 1, 0.03], [f * 2.32, 0.8, 0.03], [f * 3.9, 0.55, 0.02], [f * 5.4, 0.35, 0.015], [f * 8.1, 0.16, 0.01]]);
  return ends(level(b), 0.03, 0.06);
}

/** A foot of iron on a stone floor. Returned in layers so that the mixer can place each one. */
export function stomp(power, rnd) {
  const sub = level(drop(105, 37, 0.045, 0.17 + 0.05 * power, 0.0015)), hit = strip(0.9), lp = low(520), stone = new Swing(1500, 0.6);
  blend(hit, shape(noise(0.3, rnd), (t) => Math.exp(-t / 0.03)).map((x) => lp(x)), 0, 1.5);
  blend(hit, drop(210, 92, 0.012, 0.045), 0, 0.7);
  blend(hit, level(ring(touch(2.2, rnd, 0.3, [[0.013, 0.4], [0.024, 0.25]]), 0.8, plate(104 + 14 * rnd(), 0.72, 0.17, rnd, 14, 1))), 0, 0.55);
  blend(hit, shape(noise(0.02, rnd), (t) => Math.exp(-t / 0.003)).map((x) => stone.run(x)), 0, 0.9);
  // Broken stone: dense at first, then single grains; dust hanging on after.
  const grit = strip(1.1), g = new Swing(2000, 1.3);
  for (let t = 0.002; t < 1; t += 0.0022 + 0.03 * t * between(rnd, 0.4, 2.2)) { g.tune(between(rnd, 750, 3600)); const c = strip(between(rnd, 0.003, 0.012)); for (let i = 0; i < c.length; i++) c[i] = g.run(rnd() * 2 - 1) * (1 - i / c.length); blend(grit, c, t, Math.exp(-t / 0.2) * between(rnd, 0.3, 1.1)); }
  blend(grit, wind(1.05, rnd, (t) => 2600 - 1500 * Math.min(1, t), 0.6, (t) => 0.13 * Math.min(1, t * 30) * Math.exp(-t / 0.28)), 0);
  return { sub, hit: ends(level(hit), 0, 0.05), grit: ends(level(grit), 0, 0.05) };
}

// ---- Motor ----------------------------------------------------------------

/**
 * One continuous run of the motor. Each firing sends a push down its own exhaust pipe; the pipe, not a filter,
 * gives the note. rpm(t) and load(t) are curves; load opens the sound up.
 */
export function motor(seconds, rnd, kind, rpm, load, loud) {
  const six = kind === 'six', b = strip(seconds), side = strip(seconds), n = b.length, per = six ? 3 : 2; // firings per turn
  // Six: one long manifold, even beat. Flat four: two short pipes of unequal length, so the beat limps.
  const pipes = (six ? [0.0061, 0.0064] : [0.0052, 0.0079]).map((s) => ({ line: new Float32Array(Math.round(s * RATE)), k: 0, lp: low(six ? 1500 : 2300), push: 0 }));
  const order = six ? [0, 1, 0, 1, 0, 1] : [0, 0, 1, 1], strength = six ? [1, 0.94, 0.98, 0.92, 1, 0.95] : [1, 0.72, 0.9, 0.62], late = six ? [0, 0, 0, 0, 0, 0] : [0, 0.05, -0.02, 0.07];
  const chest = new Swing(six ? 105 : 88, 1.5), throat = new Swing(six ? 310 : 420, 1.1), open = new Swing(900, 0.7), fan = new Swing(1400, 2.2), valve = new Swing(six ? 2300 : 2900, 3), hiss = high(500);
  let ph = 0, c = 0, tick = 0, vph = 0, blow = 0, amp = 1, next = 1, turnv = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, r = Math.max(0, rpm(t)), w = load(t), f = (r / 60) * per, g = loud(t);
    ph += f / RATE; vph += (f * (six ? 2 : 2)) / RATE; turnv = (turnv + r / 60 / RATE) % 1;
    if (ph >= next) { ph -= next; c = (c + 1) % order.length; const p = pipes[order[c]]; amp = strength[c] * between(rnd, 0.86, 1.08); p.push = amp; blow = amp; next = 1 + late[(c + 1) % late.length] - late[c]; }
    if (vph >= 1) { vph -= 1; tick = between(rnd, 0.4, 1); }
    let x = 0;
    for (const p of pipes) {
      p.push *= Math.exp(-1 / ((0.0014 + 0.0011 * (1 - w)) * RATE));
      const y = p.line[p.k]; p.line[p.k] = p.push * (1 + 0.35 * (rnd() - 0.5)) - p.lp(y) * (six ? 0.62 : 0.5); p.k = (p.k + 1) % p.line.length; x += y;
    }
    blow *= 0.9975; tick *= 0.985;
    if ((i & 31) === 0) { open.tune(420 + 1500 * w + r * 0.12); fan.tune(500 + r * 0.42); }
    const z = rnd() * 2 - 1, y = chest.run(x) * 1.5 + throat.run(x) * (0.75 + 0.5 * w) + open.run(x) * (0.18 + 0.75 * w) + hiss(z) * blow * (six ? 0.028 : 0.05) * (0.6 + w);
    b[i] = Math.tanh(y * (0.7 + 0.8 * w)) * g;
    side[i] = (valve.run(z * tick) * (six ? 0.12 : 0.4) + fan.run(z) * (six ? 0.015 : 0.05) * (r / 1500) + (six ? 0 : 0.02 * Math.sin(TAU * turnv * 11) * (r / 2500))) * g;
  }
  return { deep: ends(b, 0.002, 0.03), top: ends(side, 0.002, 0.03) };
}
/** The starter: solenoid, then a small motor dragging the big one over its compressions. */
export function starter(seconds, rnd) {
  const b = strip(seconds + 0.12), n = b.length, body = new Swing(420, 1.2), gear = new Swing(1500, 2);
  let p = 0, q = 0, c = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, on = Math.min(1, Math.max(0, t - 0.035) * 30) * Math.min(1, Math.max(0, seconds + 0.09 - t) * 14);
    c += (8.5 + 2.5 * Math.min(1, t * 2)) / RATE;
    const squeeze = 0.5 - 0.5 * Math.cos(TAU * c), f = (128 + 40 * Math.min(1, t * 5)) * (1 - 0.2 * squeeze);
    p = (p + f / RATE) % 1; q = (q + (f * 7.02) / RATE) % 1;
    const saw = 2 * p - 1;
    b[i] = (body.run(saw + (rnd() - 0.5) * 0.5) * 0.9 + gear.run(Math.sin(TAU * q) + (rnd() - 0.5) * 0.7) * 0.28) * (0.42 + 0.58 * squeeze) * on;
  }
  level(b, 0.8);
  blend(b, level(ring(touch(0.6, rnd, 0.4, [[0.012, 0.5]]), 0.15, [...plate(310, 0.7, 0.04, rnd, 10), [96, 1, 0.03]])), 0, 0.75);
  return b;
}

// ---- Smaller things -------------------------------------------------------

export const steam = (seconds, rnd) => ends(level(wind(seconds, rnd, (t) => 1500 + 2600 * Math.exp(-t * 5), 0.7, (t, u) => Math.min(1, t * 120) * Math.pow(1 - u, 2.2) * (0.86 + 0.14 * Math.sin(t * 190)))), 0.001, 0.05);
export function click(power, rnd, heavy = false) {
  const b = strip(0.3), f = heavy ? between(rnd, 620, 700) : between(rnd, 1050, 1400);
  blend(b, level(ring(touch(0.35, rnd, 0.4, [[0.011, 0.35]]), 0.28, [...bar(f, 0.035, rnd, 0.9), [f * 0.36, 0.8, 0.03]])), 0, 0.8);
  blend(b, drop(170, heavy ? 80 : 110, 0.01, 0.022), 0, 0.55 * power);
  return ends(level(b), 0, 0.03);
}
/** Relay, then a glassy tone that rises and settles. Two notes a fifth apart, with a breath of air. */
export function eyes(rnd, f, down = false) {
  const n = strip(down ? 0.7 : 1.5), out = [strip(n.length / RATE), strip(n.length / RATE)];
  const parts = [[1, 0.6, 0.1], [1.5, 0.42, -0.4], [2, 0.3, 0.5], [3.003, 0.13, -0.6], [4.01, 0.07, 0.7]].map((p) => [...p, rnd()]), air = new Swing(f * 6, 3);
  for (let i = 0; i < n.length; i++) {
    const t = i / RATE, u = t / (n.length / RATE), g = down ? Math.pow(1 - u, 1.6) * Math.min(1, t * 200) : Math.min(1, t / 0.16) * Math.pow(1 - u, 1.8), bend = down ? 1 - 0.45 * smooth(clamp(u * 1.2)) : 1 - 0.34 * Math.exp(-t / 0.055);
    for (const p of parts) { p[3] = (p[3] + (f * p[0] * bend) / RATE) % 1; const s = Math.sin(TAU * p[3] + 0.5 * Math.exp(-t * 5) * Math.sin(TAU * p[3] * 2)) * p[1] * (0.85 + 0.15 * Math.sin(TAU * (3 + p[0]) * t)), k = 0.5 + 0.5 * p[2]; out[0][i] += s * g * (1 - k); out[1][i] += s * g * k; }
    const a = air.run(rnd() * 2 - 1) * 0.1 * g; out[0][i] += a; out[1][i] -= a;
  }
  return out.map((b) => ends(b, 0.0005, 0.03));
}
/** Energy drawn in from far away until it is there. */
export function charge(seconds, rnd, f) {
  const b = strip(seconds + 0.08), s = new Swing(300, 2.4);
  let p = 0, q = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE, u = clamp(t / seconds), g = Math.pow(u, 1.8) * (t < seconds ? 1 : Math.max(0, 1 - (t - seconds) / 0.08));
    p += (f * (0.5 + 0.5 * u * u)) / RATE; q += (9 + 26 * u) / RATE;
    if ((i & 15) === 0) s.tune(260 + 2300 * u * u);
    b[i] = (s.run(rnd() * 2 - 1) * 0.6 + (Math.sin(TAU * p) + 0.5 * Math.sin(TAU * p * 2.003) + 0.25 * Math.sin(TAU * p * 3.01)) * 0.4) * g * (0.72 + 0.28 * Math.sin(TAU * q));
  }
  return ends(level(b), 0.003, 0.01);
}
/** The car drops onto its springs: tyres, a creak, two rattles while it rocks itself quiet. */
export function settle(rnd) {
  const b = strip(1.2), lp = low(420);
  blend(b, drop(120, 46, 0.03, 0.1), 0, 1);
  blend(b, shape(noise(0.3, rnd), (t) => Math.exp(-t / 0.045)).map((x) => lp(x)), 0, 1.1);
  blend(b, level(ring(touch(1.6, rnd, 0.3, [[0.018, 0.5]]), 0.4, plate(165, 0.7, 0.07, rnd, 14))), 0, 0.42);
  for (const [t, g, f] of [[0.16, 0.3, 300], [0.36, 0.16, 360], [0.55, 0.08, 330]]) { blend(b, creak(0.17, rnd, { f, rate: 70 }), t, g * 0.5); blend(b, lock('sheet', 0.3, 2, rnd), t + 0.03, g * 0.35); blend(b, drop(80, 48, 0.02, 0.05), t, g); }
  return ends(level(b), 0, 0.1);
}
/** One stroke of a heart made of iron: a skin, a chamber, a valve. */
export function heart(rnd, soft = false) {
  const b = strip(0.9);
  blend(b, drop(soft ? 92 : 104, soft ? 58 : 48, 0.028, soft ? 0.07 : 0.12, 0.004), 0, 1);
  blend(b, level(ring(touch(soft ? 5 : 3.5, rnd, 0.1), 0.8, [[96, 1, 0.1], [143, 0.6, 0.12], [211, 0.35, 0.14], [338, 0.18, 0.12], [527, 0.1, 0.09], [790, 0.05, 0.06]])), 0, 0.5);
  blend(b, lock('iron', 0.4, 2, rnd), 0.012, 0.07);
  return ends(level(b), 0, 0.1);
}
