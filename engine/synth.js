// The mixing desk. Every cue from the film's clock is given a voice, a place and a rank; music and
// garden air go under it; the whole is set in a courtyard, balanced and brought to level.
// Nothing is sampled: see sound-machine.js for the machine, sound-band.js and sound-score.js for the music.
import { score } from './clock.js';
import { clamp, dice, smooth } from './math.js';
import { RATE, Reel, TAU, Swing, court, db, dips, high, hz, level, limit, lineup, loudness, low, shell, streams, strip, wind } from './sound-kit.js';
import { charge, click, creak, eyes, groan, heart, latch, lock, motor, rail, ratchet, servo, settle, shuffle, stages, starter, steam, stomp, stuff, thrust, travel, whoosh } from './sound-machine.js';
import { Band, climb, home, keyOf, play } from './sound-score.js';

export { RATE };
const TARGET = -15, CEILING = db(-1.5);
/** What sits under the bonnet when the car's own sheet does not say. */
const MOTOR = { verde: 'flat', crema: 'flat', rosso: 'six', azzurro: 'six' };
const ACROSS = (a, b) => (u) => a + (b - a) * smooth(u);

/**
 * Who is heard. A shift has some two hundred events; the ear can follow a handful. The heaviest lock in
 * each stretch leads, a few support it, the rest become small ticks. Same for things that move.
 */
function rank(list) {
  const busy = new Map(), taken = [], by = [...list].sort((a, b) => b.power - a.power || a.at - b.at);
  for (const c of by) if (c.kind === 'lock') {
    const near = (k, d) => taken.some((o) => o.k <= k && Math.abs(o.at - c.at) < d);
    const k = c.power > 0.45 && !near(0, 0.25) ? 0 : !near(1, 0.085) ? 1 : 2;
    taken.push({ at: c.at, k }); busy.set(c, k);
  }
  const lanes = [];
  for (const c of by) if (c.kind === 'swing' || c.kind === 'slide' || c.kind === 'fold') {
    const over = (k) => lanes.filter((o) => o.k <= k && Math.min(o.at + o.len, c.at + c.len) - Math.max(o.at, c.at) > 0.12).length;
    const k = over(0) < 2 ? 0 : over(1) < 5 ? 1 : 2;
    lanes.push({ at: c.at, len: c.len, k }); busy.set(c, k);
  }
  // Of the leaders, one about every half second is an accent: the machine catches its breath just before it.
  const accent = [];
  for (const c of by) if (c.kind === 'lock' && busy.get(c) === 0 && c.power > 0.6 && !accent.some((o) => Math.abs(o.at - c.at) < 0.45)) accent.push(c);
  return { who: (c) => busy.get(c) ?? 0, accent: new Set(accent) };
}

/** Garden: slow wind in leaves, joined to itself at the ends, and two birds that answer each other. */
function garden(reel, s, next) {
  const rnd = next(), n = reel.n, turns = [2, 3, 5].map((k) => [k, rnd() * TAU]), a = new Swing(320, 0.6), b = new Swing(320, 0.6), c = new Swing(3400, 0.7), d = new Swing(3400, 0.7);
  // The first second is blended with what would have come after the last, so the wind never jumps.
  for (let i = -4000; i < n + RATE; i++) {
    const g = 0.6 + turns.reduce((x, [k, o]) => x + 0.16 * Math.sin((TAU * k * i) / n + o), 0), z = rnd() * 2 - 1, y = rnd() * 2 - 1, u = (a.run(z) * 0.05 + c.run(z) * 0.011 * g * g) * g, v = (b.run(y) * 0.05 + d.run(y) * 0.011 * g * g) * g;
    if (i < 0) continue;
    const w = i < RATE ? Math.sin((i / RATE) * (Math.PI / 2)) : i >= n ? Math.cos(((i - n) / RATE) * (Math.PI / 2)) : 1, k = i % n;
    reel.l[k] += u * w; reel.r[k] += v * w;
  }
  const bird = (at, seed, pan, g, base, count, trill) => {
    const r = dice(seed), out = strip(count * 0.17 + 0.1);
    for (let k = 0, t = 0; k < count; k++) {
      const len = 0.05 + r() * 0.06, f = base * (1 + (r() - 0.5) * 0.35), bend = (r() - 0.4) * 1100, o = Math.round(t * RATE), m = Math.round(len * RATE);
      for (let i = 0, p = 0; i < m; i++) { const u = i / m; p += (f + bend * Math.sin(Math.PI * u) + trill * Math.sin(TAU * 34 * u * len * 3)) / RATE; out[o + i] += Math.sin(TAU * p) * Math.pow(Math.sin(Math.PI * u), 1.5) * (0.6 + 0.4 * r()); }
      t += len + 0.025 + r() * 0.06;
    }
    reel.lay(out, at, g, pan);
  };
  bird(0.06, 3, 0.7, 0.028, 3500, 3, 0); bird(1.28, 21, 0.62, 0.016, 3700, 2, 0); bird(s.rest + 1.02, 9, -0.7, 0.026, 2800, 4, 240); bird(s.move + s.length * 0.5, 14, -0.8, 0.012, 3000, 2, 240);
}

/** The motor from its first cough to the moment the shift takes over, and again at the end. */
function drive(reel, kind, cues, next, part) {
  const at = (k) => cues.filter((c) => c.kind === k), [fire] = at('fire'), [rev] = at('rev'), idles = at('idle'), [off] = at('engineOff'), idle = kind === 'six' ? 760 : 880;
  const bump = (t, up, down) => (t < 0 ? 0 : Math.min(1, t / up) * Math.exp(-Math.max(0, t - up) / down)), hunt = (t) => 1 + 0.018 * Math.sin(TAU * 1.7 * t) + 0.01 * Math.sin(TAU * 4.3 * t);
  const put = (from, len, rpm, load, loud, g) => { const m = motor(len, next(), kind, rpm, load, loud); const k = kind === 'six' ? 0.72 : 1; reel.lay(m.deep, from, g * k); reel.lay(m.top, from, g * 1.3, 0.25); };
  const r0 = rev.at - fire.at, r1 = r0 + rev.len, end = r1 + 0.55;
  // Catch, flare, idle, one proud rev; then the clutch hands the power to the joints and the note sinks away.
  if (part !== 'home') put(fire.at, end, (t) => { const a = idle * hunt(t) * Math.min(1, 0.45 + t * 9) + 1250 * bump(t - 0.02, 0.1, 0.17) + 2500 * bump(t - r0, rev.len * 0.62, 0.24); return a * (1 - 0.55 * smooth(clamp((t - r1) / 0.55))); },
    (t) => 0.22 + 0.55 * bump(t, 0.05, 0.16) + 0.75 * bump(t - r0, rev.len * 0.35, 0.3), (t) => (0.62 + 0.55 * bump(t, 0.03, 0.2) + 0.65 * bump(t - r0, rev.len * 0.5, 0.35)) * (1 - smooth(clamp((t - r1 + 0.1) / 0.62))), 0.5);
  const last = idles[idles.length - 1], a = last.at - 0.12, stop = off.at - a;
  if (part !== 'open') put(a, stop + 0.42, (t) => (idle * hunt(t) * Math.min(1, 0.5 + t * 6) + 700 * bump(t - 0.05, 0.07, 0.13)) * (t < stop ? 1 : Math.pow(Math.max(0, 1 - (t - stop) / 0.42), 0.8)), (t) => 0.2 + 0.4 * bump(t, 0.05, 0.12), (t) => (0.6 + 0.35 * bump(t, 0.05, 0.15)) * (t < stop ? 1 : 1 - 0.75 * ((t - stop) / 0.42)) * smooth(clamp((stop + 0.42 - t) / 0.08)), 0.42);
}

/** Give every other cue its voice. */
function perform(cues, s, desk, next, key, heard = () => true) {
  const { motion, small, hit, foot, tone, weight } = desk, { who, accent } = rank(cues), rnd = next(), pick = (a, b) => a + (b - a) * rnd(), root = hz(key.tonic), chord = [1, 1.5, 2, 3, 4].map((k) => root * k).filter((f) => f > 130 && f < 420);
  const inShift = (t) => t >= s.shift && t < s.move, inBack = (t) => t >= s.back && t < s.rest, breath = [], duck = [], count = {};
  const arc = (t) => inShift(t) ? 0.5 + 0.5 * smooth(clamp((t - s.shift - 0.4) / 3.6)) : inBack(t) ? 0.92 - 0.3 * smooth(clamp((t - s.back) / 4.6)) : 0.6;
  const last = Math.max(...cues.filter((c) => c.kind === 'stomp' && inShift(c.at)).map((c) => c.at));
  for (const c of cues) if (heard(c)) {
    const { at, kind, power, len, side, name } = c, k = who(c), i = (count[kind] = (count[kind] ?? -1) + 1), r = next(), flip = i & 1 ? -1 : 1, a = arc(at), move = at >= s.move && at < s.back - 0.2;
    switch (kind) {
      case 'starter': motion.lay(starter(len, r), at, 0.27, -0.12); break;
      case 'fire': hit.lay(lock('iron', 0.6, 1, r), at, 0.1); weight.lay(level(whoosh(0.3, r, 60, 130, 1, 0.2)), at, 0.24); break;
      case 'lamps': small.lay(click(0.3, r), at, 0.13, -0.35); small.lay(click(0.3, r), at + 0.021, 0.09, 0.4); break;
      case 'steam': motion.lay(steam(len, r), at, 0.11, ACROSS(-0.4, 0.5)); break;
      case 'latch': small.lay(latch(power, r), at, (0.13 + 0.12 * power) * pick(0.7, 1) * (inBack(at) ? 0.75 : 1), clamp(side * 1.3 + flip * 0.14, -0.9, 0.9)); break;
      case 'swing': {
        const heavy = power > 0.55, p = side || flip * 0.2, to = pick(190, 260) + (1 - power) * 190;
        if (k > 1) { small.lay(whoosh(len * 0.8, r, 500, 1500, 0.8), at, 0.03 * a, p); break; }
        const g = (k ? 0.055 : 0.21) * (0.6 + 0.6 * power) * a;
        const st = stages(r);
        motion.lay(servo(len, r, { from: to * 0.42, to: to * (k ? 1.5 : 1), load: heavy ? 0.8 : 0.4, path: st.path }), at, g, ACROSS(p * 0.5, p * 1.5));
        for (const x of st.cut) small.lay(click(0.4, r), at + x * len, (k ? 0.04 : 0.1) * a, p);
        motion.lay(whoosh(len, r, 180, heavy ? 760 : 1100, 0.8, 0.62), at, g * 0.85, ACROSS(p * 0.3, p * 1.7));
        if (!k) motion.lay(creak(len * 0.8, r, { f: pick(300, 520), rate: pick(42, 66) }), at + len * 0.03, g * 0.5, p);
        break;
      }
      case 'slide': {
        const p = side || flip * 0.25, f = pick(1050, 1650) * (1.2 - 0.35 * power);
        if (k > 1) { small.lay(ratchet(len, r, { slow: 10, fast: 26, f: f * 1.5 }), at, 0.025 * a, p); break; }
        const g = (k ? 0.06 : 0.17) * (0.6 + 0.6 * power) * a;
        motion.lay(ratchet(len, r, { slow: pick(11, 15), fast: pick(34, 50), f }), at, g, ACROSS(p * 1.5, p * 0.7));
        motion.lay(rail(len, r, pick(190, 330)), at, g * 0.5, ACROSS(p * 1.5, p * 0.7));
        if (!k) motion.lay(servo(len, r, { from: 120, to: pick(330, 470), load: 0.3 }), at, g * 0.55, p);
        break;
      }
      case 'fold': { const p = side || flip * 0.25; (k > 1 ? small : motion).lay(shuffle(len, r, { count: k ? 3 : 4 + ((rnd() * 3) | 0), f: pick(330, 560) * (1.35 - 0.4 * power) }), at, [0.27, 0.09, 0.035][k] * (0.6 + 0.6 * power) * a, ACROSS(p * 1.6, p * 0.6)); break; }
      case 'lock': {
        const p = side * 0.9 || flip * 0.12, held = at < last && at > last - 0.17 ? 0.35 : 1, g = [0.72, 0.31, 0.11][k] * (0.35 + 0.75 * power * power) * (0.45 + 0.55 * a) * pick(0.85, 1) * held * (k ? 1 : accent.has(c) ? 1.25 : 0.7) * (inBack(at) ? 0.86 : 1);
        (k > 1 ? small : hit).lay(lock(stuff(name), power, k, r, chord[(i * 2) % chord.length]), at, g, p);
        if (!k) {
          if (accent.has(c) && held === 1) breath.push({ at, depth: 0.62, before: 0.075, hold: -0.003, back: 0.09 });
          if (accent.has(c)) weight.lay(whoosh(0.16, r, 55, 85, 1, 0.12), at, 0.12 * power * a * held); duck.push({ at, depth: 0.3 * power, hold: 0.03, back: 0.12 }); }
        break;
      }
      case 'thrust': case 'lower': {
        const down = kind === 'lower', g = down ? 0.23 : 0.3;
        weight.lay(thrust(len, r, down), at, g, 0); motion.lay(groan(len * 0.55, r, down ? 150 : 104, down ? 0.75 : 1.4), at + len * 0.12, 0.09, -0.35); motion.lay(groan(len * 0.45, r, down ? 118 : 141, down ? 0.8 : 1.5), at + len * 0.5, 0.1, 0.35);
        motion.lay(steam(0.42, r), at + (down ? len - 0.05 : 0), 0.07, -0.2); break;
      }
      case 'servo': {
        const long = len > 0.9, g = (move ? 0.085 : long ? 0.1 : 0.11) * (0.5 + power * 0.7) * (move && s.length > 8 ? 0.55 : 1), up = i % 3 !== 1, top = pick(300, 430) * (long ? 0.8 : 1);
        if (long) { motion.lay(servo(len, r, { from: 80, to: top, load: 0.7 }), at, g, ACROSS(0.2, 0.7)); motion.lay(servo(len * 0.93, r, { from: 86, to: top * 1.122, load: 0.7 }), at + len * 0.05, g, ACROSS(-0.2, -0.7)); }
        else motion.lay(servo(len, r, { from: top * 0.3, to: top, load: 0.45, path: up ? (u) => travel(u, 0.4, 0.2) : (u) => travel(u, 0.16, 0.6) }), at, g, side || (move ? 0.25 : 0));
        break;
      }
      case 'neck': motion.lay(servo(len * 0.55, r, { from: 180, to: 520, load: 0.2 }), at, 0.06, ACROSS(-0.25, 0.1)); motion.lay(servo(len * 0.4, r, { from: 200, to: 610, load: 0.2 }), at + len * 0.58, 0.055, ACROSS(0.2, 0)); small.lay(ratchet(len * 0.5, r, { slow: 12, fast: 30, f: 2100 }), at + 0.02, 0.05); break;
      case 'stomp': {
        const f = stomp(power, r), g = power * (inBack(at) ? 0.8 : 1), final = at === last;
        weight.lay(f.sub, at, 0.58 * g * (final ? 1 : 0.85)); foot.lay(f.hit, at, 0.55 * g, side); foot.lay2(f.grit, stomp(power, r).grit, at, 0.2 * g); motion.lay(steam(0.3, r), at + 0.09, 0.05 * g, side * 2);
        duck.push({ at, depth: 0.5 * g, hold: 0.05, back: 0.3 }); if (inShift(at)) breath.push({ at, depth: final ? 0.86 : 0.7, before: final ? 0.17 : 0.11, hold: -0.004, back: 0.12 }); break;
      }
      case 'ripple': {
        // Plates pull tight from the feet up: faster, smaller, higher, side to side. The last one closes the suit.
        const m = 13, back = inBack(at);
        for (let j = 0; j < m; j++) { const u = j / (m - 1), t = at + (len - 0.004) * Math.pow(u, 0.78), v = back ? 1 - u : u; if (j === m - 1 && !back) break; small.lay(lock('sheet', 0.3, 2, next()), t, 0.1 + 0.06 * v, (j & 1 ? 0.75 : -0.75) * (1 - 0.5 * v)); hit.lay(lock(j % 3 ? 'sheet' : 'chrome', 0.38 - 0.2 * v, 1, next()), t, 0.085, (j & 1 ? 0.5 : -0.5) * (1 - 0.5 * v)); }
        motion.lay(whoosh(len, r, 500, 2600, 1.2, back ? 0.2 : 0.8), at, 0.05);
        if (!back) { hit.lay(lock('sheet', 1, 0, r, chord[0]), at + len, 0.46); weight.lay(level(whoosh(0.22, r, 52, 80, 1, 0.12)), at + len, 0.22); breath.push({ at: at + len, depth: 0.6, before: 0.07, hold: -0.003, back: 0.1 }); duck.push({ at: at + len, depth: 0.35, hold: 0.04, back: 0.25 }); }
        break;
      }
      case 'eyes': case 'eyesOff': { const off = kind === 'eyesOff', [x, y] = eyes(r, root * (root > 90 ? 4 : 8), off); small.lay(click(0.3, r), at, 0.09); tone.lay2(x, y, at, off ? 0.1 : 0.15); break; }
      case 'charge': tone.lay(charge(len, r, root * 2), at, 0.16, ACROSS(-0.3, 0.3)); break;
      case 'settle': foot.lay(settle(r), at, 0.55 * power); weight.lay(stomp(0.6, r).sub, at, 0.32 * power); motion.lay(steam(0.5, r), at + 0.05, 0.06, 0.3); duck.push({ at, depth: 0.35, hold: 0.04, back: 0.3 }); break;
      case 'wave': motion.lay(whoosh(len * 0.95, r, 260, 900, 0.9), at - len * 0.18, 0.075, ACROSS(0.35 - flip * 0.4, 0.35 + flip * 0.4)); motion.lay(servo(len * 0.8, r, { from: 170, to: 380 + 30 * flip, load: 0.2 }), at, 0.035, 0.3); break;
      case 'beat': weight.lay(heart(r), at, 0.62 * power); weight.lay(heart(r, true), at + 0.185, 0.4 * power); tone.lay(heart(r), at, 0.12); duck.push({ at, depth: 0.25, hold: 0.05, back: 0.2 }); break;
      case 'glow': { const b = wind(len, r, () => root * 12, 5, (t, u) => Math.sin(Math.PI * Math.pow(u, 0.5)) * (0.8 + 0.2 * Math.sin(TAU * 5 * t))); tone.lay(level(b), at, 0.035, ACROSS(-0.6, 0.6)); break; }
      case 'click': hit.lay(click(power, r), at, 0.2 * (0.4 + power * 0.6) * (move && s.length > 8 ? 0.5 : 1), move ? 0.2 : 0); break;
      case 'heels': hit.lay(click(1, r, true), at, 0.5 * power, -0.12); hit.lay(click(1, r, true), at + 0.009, 0.42 * power, 0.14); foot.lay(stomp(0.5, r).hit, at, 0.17); weight.lay(stomp(0.4, r).sub, at, 0.18); break;
      case 'spin': motion.lay(whoosh(len || 0.8, r, 200, 1100, 0.9), at, 0.12, (u) => Math.sin(u * TAU) * 0.8); motion.lay(servo(len || 0.8, r, { from: 90, to: 330, load: 0.5 }), at, 0.06, (u) => Math.sin(u * TAU) * 0.6); break;
      case 'tick': for (const [d, g, f] of [[0, 1, 0.2], [0.17, 0.6, 0.5], [0.46, 0.42, 0], [0.86, 0.3, 0.35]]) small.lay(lock('chrome', f, 2, next()), at + d, 0.05 * g * power * 2, 0.3); break;
      case 'engineOff': small.lay(click(0.5, r), at, 0.08, -0.1); hit.lay(lock('iron', 0.5, 1, r), at + 0.36, 0.09); break;
      default: break; // rev, idle: the motor itself
    }
  }
  return { breath, duck, last };
}

/**
 * The desk with every reel written, before the room and the balance. `part` leaves everything out but
 * one act: 'open' (start and shift), 'move' or 'home', so that a page can play them in any order.
 */
function record(stage, move, part) {
  const s = score(move), cues = stage.cues(move), n = Math.round(s.end * RATE), next = streams(11 + move.length * 31), key = keyOf(move), desk = {};
  for (const k of ['air', 'engine', 'motion', 'small', 'hit', 'foot', 'tone', 'weight', 'near', 'far', 'drums', 'low']) desk[k] = new Reel(n);
  const act = (c) => (c.at < s.move ? 'open' : c.at < s.back - 0.1 ? 'move' : 'home');
  if (!part) garden(desk.air, s, next);
  if (part !== 'move') drive(desk.engine, stage.car.engine ?? MOTOR[stage.car.id] ?? 'flat', cues, next, part);
  const marks = perform(cues, s, desk, next, key, (c) => !part || act(c) === part), steps = cues.filter((c) => c.kind === 'stomp' && c.at < s.move).map((c) => c.at), rip = cues.find((c) => c.kind === 'ripple');
  const b = new Band({ near: desk.near, far: desk.far, drums: desk.drums, low: desk.low }, next);
  if (!part || part === 'open') climb(b, move, { start: s.shift, left: Math.min(...steps), right: Math.max(...steps), last: rip.at + rip.len });
  if (!part || part === 'move') play(b, move, s.move);
  if (!part || part === 'home') home(b, move, s.back, s.rest, s.rest);
  return { s, n, desk, ...marks };
}

/** Music level by film and phase: under the machine, then out in front. */
const FRONT = { hi: 0.94, love: 1.0, dance: 0.8, salute: 0.74 }, UNDER = 0.62;

/** The whole soundtrack of one film. It loops as cleanly as the picture does. */
export function filmSound(stage, move, listen, { part, gain: fixed } = {}) {
  const { s, n, desk, breath, duck } = record(stage, move, part), m = FRONT[move];
  const sink = dips(n, duck), hush = dips(n, breath), ride = lineup(n, [[0, UNDER], [s.shift + 1, UNDER], [s.move - 0.9, UNDER * 1.15], [s.move - 0.1, m], [s.back - 0.25, m], [s.back + 0.5, UNDER], [s.rest - 0.6, UNDER], [s.end, UNDER]]);
  const scale = (reel, f) => { const { l, r } = reel; for (let i = 0; i < n; i++) { const g = f(i); l[i] *= g; r[i] *= g; } };
  scale(desk.motion, (i) => hush[i] * (0.45 + 0.55 * sink[i]) * 1.12); scale(desk.small, (i) => hush[i]); scale(desk.engine, (i) => sink[i]);
  for (const k of ['near', 'far', 'low', 'drums']) scale(desk[k], (i) => ride[i] * hush[i] * (0.25 + 0.75 * sink[i]));
  const inner = shell(n, [[desk.motion, 0.15], [desk.hit, 0.42], [desk.small, 0.25]]);
  desk.inner = inner;
  desk.yard = court(n, [[desk.hit, 0.42], [desk.foot, 0.5], [desk.motion, 0.2], [desk.small, 0.4], [desk.engine, 0.16], [desk.air, 0.6], [desk.tone, 0.5]], { taps: [[13, 0.34, -0.7], [19, 0.3, 0.75], [31, 0.24, 0.35], [43, 0.2, -0.45], [67, 0.13, 0.8], [83, 0.1, -0.85]], lines: [0.0431, 0.0493, 0.0557, 0.0613, 0.0689, 0.0751, 0.0827, 0.0911], seconds: 1.15, damp: 3600, floor: 210 });
  desk.stand = court(n, [[desk.far, 0.5], [desk.near, 0.26], [desk.drums, 0.16], [desk.tone, 0.3]], { taps: [[17, 0.2, 0.6], [23, 0.2, -0.6], [37, 0.14, -0.3], [53, 0.12, 0.4]], lines: [0.0367, 0.0419, 0.0479, 0.0541, 0.0593, 0.0659, 0.0719, 0.0787], seconds: 1.7, damp: 4600, floor: 240 });
  const gain = { air: 1, engine: 1, motion: 1, small: 1, hit: 1, foot: 1, tone: 1, weight: 1, near: 1, far: 1, drums: 1, low: 1, inner: 0.19, yard: 0.75, stand: 0.75 }, out = { l: new Float32Array(n), r: new Float32Array(n) };
  for (const ch of ['l', 'r']) {
    const o = out[ch];
    for (const [k, g] of Object.entries(gain)) { const x = desk[k][ch]; for (let i = 0; i < n; i++) o[i] += x[i] * g; }
    // Nothing below hearing, a little light on top. Run in from the end so that the loop has no step.
    const a = high(26), b = high(26), c = high(4200), f = (x) => { const y = b(a(x)); return y + c(y) * 0.4; };
    for (let i = n - RATE; i < n; i++) f(o[i]);
    for (let i = 0; i < n; i++) o[i] = f(o[i]);
  }
  let g = fixed ?? db(TARGET - loudness(out)), done = null;
  if (!fixed) for (let k = 0; k < 3; k++) { done = limit(out, g, CEILING); g *= db(TARGET - loudness(done)); }
  done = limit(out, g, CEILING);
  if (listen) listen({ desk, s, gain: g, most: done.most });
  return { l: done.l, r: done.r };
}

/** One act of a film on its own, as loud as it is in the film, with its echoes left to ring out. */
export function actSound(stage, move, part, tail = 1.4) {
  const s = score(move); let gain;
  filmSound(stage, move, (x) => { gain = x.gain; });
  const w = filmSound(stage, move, null, { part, gain }), from = Math.round({ open: 0, move: s.move, home: s.back }[part] * RATE), len = Math.round(({ open: s.move, move: s.length, home: s.end - s.back }[part] + tail) * RATE), n = w.l.length;
  const cut = (a) => Float32Array.from({ length: len }, (_, i) => a[(from + i) % n] * Math.min(1, i / 180, (len - 1 - i) / (tail * 0.5 * RATE)));
  return { l: cut(w.l), r: cut(w.r) };
}

/** Pack samples as a 16-bit WAV file. */
export function wav({ l, r }) {
  const n = l.length, b = new ArrayBuffer(44 + n * 4), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, clamp(l[i], -1, 1) * 32767, true); v.setInt16(46 + i * 4, clamp(r[i], -1, 1) * 32767, true); }
  return new Uint8Array(b);
}
