// The stage: one car, its patch of ground, and a clock. paint() turns one moment into one picture.
import { BEATS, TIME, cues, score } from './clock.js';
import { dust, petals, spark, steam } from './dust.js';
import { castGround, layGround } from './ground.js';
import { Hero } from './hero.js';
import { clamp, mix, pose, ramp, turn } from './math.js';
import { MOVES, breathe } from './moves.js';
import { ladderTable } from './palette.js';
import { Picture } from './raster.js';
import { arrange, build, place } from './shift.js';

export { TIME, score };
export const YARD = 180; // the garden's own pixels, across
export const TIMES = 3; // subject pixels per garden pixel, so the finished picture is 540 across
export const SIZE = YARD * TIMES;
const FACE = { car: 218, robot: 254 };

export class Stage {
  constructor(car, bot, parts) {
    this.car = this.spec = car;
    this.bot = build(car, bot, parts);
    this.ladder = ladderTable(car.paint, car.trim);
    this.yard = new Picture({ size: YARD, scale: (43.5 * YARD) / 270, centre: [0, 2.06, 0], shadow: 900 });
    layGround(this.yard, this.ladder, car.setting);
  }
  /** The software painter's buffers. Made on first use, because a page with a graphics card never needs them. */
  get hero() { return (this.painter ??= new Hero(this.yard, TIMES)); }
  get base() { return (this.ground ??= new Uint32Array(SIZE * SIZE)); }
  cues(move) { return cues(move, this.bot.list); }

  /** What the world looks like during a phase, u seconds in. */
  moment(phase, u, move, time) {
    const { bot } = this, m = { t: 0, stance: null, heading: 0, lamps: 0.12, ride: 0, puffs: [], sparks: [], steam: [], time };
    const running = (a) => Math.sin(time * 52) * 0.0035 * a + Math.sin(time * 31) * 0.002 * a;
    if (phase === 'wake') {
      m.lamps = u > 1.0 ? (u < 1.06 || u > 1.14 ? 1 : 0.2) : 0.12;
      const kick = u > 0.85 ? Math.exp(-(u - 0.85) * 5) : 0;
      m.ride = u > 0.35 ? running(u < 0.85 ? 1.2 : 1) * ramp(0.35, 0.5, u) - 0.022 * kick * Math.sin((u - 0.85) * 26) : 0;
    } else if (phase === 'shift') {
      m.t = u / TIME.shift; m.lamps = 1; m.ride = running(1.6); m.stance = bot.rest;
      m.puffs.push([u - BEATS.stepL[1] * TIME.shift, 'footL', 1], [u - BEATS.stepR[1] * TIME.shift, 'footR', 1], [u - (BEATS.rise[0] + 0.01) * TIME.shift, 'wheelRL', 0.7], [u - (BEATS.rise[0] + 0.02) * TIME.shift, 'wheelRR', 0.7]);
      m.steam.push([u - 0.07 * TIME.shift, 'bonnet'], [u - 0.6 * TIME.shift, 'wheelFL'], [u - 0.615 * TIME.shift, 'wheelFR']);
      for (const p of bot.list) if (!p.inside && p.size > 0.35) m.sparks.push([u - p.steps[p.steps.length - 1].to * TIME.shift, p.name]);
    } else if (phase === 'stand') { m.t = 1; m.lamps = 1; m.stance = breathe(bot.rest, u, ramp(0, 0.6, u)); }
    else if (phase === 'move') { const r = MOVES[move].at(bot.rest, clamp(u, 0, MOVES[move].length)); m.t = 1; m.lamps = 1; m.stance = r.stance; m.heading = r.heading ?? 0; }
    else if (phase === 'back') {
      const T = (v) => (1 - v) * TIME.back;
      m.t = 1 - u / TIME.back; m.lamps = 1; m.stance = bot.rest;
      m.puffs.push([u - T(BEATS.stepL[0]), 'footL', 0.7], [u - T(BEATS.stepR[0]), 'footR', 0.7], [u - T(BEATS.brace[1]), 'wheelFL', 0.8], [u - T(BEATS.brace[1]) - 0.03, 'wheelFR', 0.8], [u - T(BEATS.rise[0]), 'wheelRL', 0.8]);
      m.steam.push([u - T(0.05), 'bonnet']);
    } else if (phase === 'rest') { m.lamps = u < 0.75 ? 1 : 0.12; m.ride = u < 0.75 ? running(1) : u < 1.2 ? -0.014 * Math.exp(-(u - 0.75) * 7) * Math.sin((u - 0.75) * 30) : 0; }
    return m;
  }

  /** Everything to be drawn at that moment, with its place in the world. Both painters start from this list. */
  scene(m) {
    const { bot } = this, heading = mix(FACE.car, FACE.robot, ramp(BEATS.rise[0], BEATS.stepR[1], m.t)) + m.heading + (m.spin ?? 0), root = pose([0, 0, 0], turn(0, 0, heading));
    const { items } = arrange(bot, m.t, m.stance, { ride: m.ride }), seen = {}, draws = [], puffs = [], fog = [], sparks = [];
    for (const it of items) {
      if (it.shut >= 1) continue;
      if (it.name) seen[it.name] = it.pose.p; else if (it.bone && it.pose) seen[it.bone] ??= it.pose.p;
      draws.push({ mesh: it.mesh, M: place(root, it), plan: it.plan });
    }
    const spot = (p) => { const M = place(root, { pose: pose(p) }); return [M[3], M[7], M[11]]; }, tail = (w) => w.charCodeAt(w.length - 1);
    // Dust from the wheels on the far side stays behind the car, so it is marked as hidden.
    for (const [t, who, size] of m.puffs) if (t >= 0 && t < 0.9 && seen[who]) { const p = spot(seen[who]); p[1] = 0; puffs.push([p, t, size, who.length + tail(who), who.startsWith('wheel') && who.endsWith('L')]); }
    for (const [t, who] of m.steam) if (t >= 0 && t < 0.8 && seen[who]) fog.push([spot(seen[who]), t, who.length * 7 + tail(who)]);
    for (const [t, who] of m.sparks) if (t >= 0 && t < 0.3 && seen[who]) sparks.push([spot(seen[who]), t, who.length * 31 + tail(who)]);
    return { draws, puffs, fog, sparks, lamps: m.lamps, eyes: m.t < BEATS.eyes ? 0 : mix(0.1, 1, ramp(BEATS.eyes, BEATS.eyes + 0.03, m.t)) };
  }
  /** What floats behind the subject, on the garden's big pixels... */
  behind(yard, s, m) {
    if (this.car.setting.petals) petals(yard, m.time, m.period ?? 6, this.car.setting.petals);
    for (const [p, t, size, seed] of s.puffs) dust(yard, p, t, size, seed, false);
  }
  /** ...and in front of it, on the small ones. */
  before(yard, hero, s) {
    for (const [p, t, size, seed, hidden] of s.puffs) if (!hidden) dust(yard, p, t, size, seed, true, hero, TIMES);
    for (const [p, t, seed] of s.fog) steam(hero, yard, p, t, seed);
    for (const [p, t, seed] of s.sparks) spark(hero, p, t, seed);
  }

  /** The software painter: garden first, every pixel of it blown up to a square, then the subject on its finer grid. */
  paint(m) {
    const { yard, hero, base } = this, s = this.scene(m);
    yard.clear(); hero.clear();
    hero.lampGlow = s.lamps; hero.glow = s.eyes;
    s.draws.forEach((d, i) => hero.draw(d.mesh, d.M, 2 + (i % 249), d.plan));
    castGround(yard, hero);
    this.behind(yard, s, m);
    enlarge(yard.out, YARD, base, TIMES);
    hero.shade(this.ladder, base);
    this.before(yard, hero, s);
    return hero.out;
  }

  /** One frame of the film, by time. */
  frame(time, move) {
    const s = score(move), end = s.end;
    time = ((time % end) + end) % end;
    const phase = ['rest', 'back', 'move', 'shift', 'wake'].find((p) => time >= s[p]);
    const m = this.moment(phase, time - s[phase], move, time);
    m.period = end;
    return this.paint(m);
  }
}
function enlarge(src, w, dst, k) {
  const W = w * k;
  for (let y = 0; y < w; y++) {
    const row = y * k * W;
    for (let x = 0; x < w; x++) { const c = src[y * w + x]; for (let i = 0; i < k; i++) dst[row + x * k + i] = c; }
    for (let j = 1; j < k; j++) dst.copyWithin(row + j * W, row, row + W);
  }
}
