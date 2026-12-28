// The timetable of one change: the main beats, then every part, when it lets go and locks, where it ends and how far it goes.
// node tools/times.mjs <car> [--back]      --back prints the fold home, which runs the same path in 5.2 seconds
import { BEATS, TIME } from '../engine/clock.js';
import { arrange, bonesAt, build } from '../engine/shift.js';
import { qrot } from '../engine/math.js';
const args = process.argv.slice(2), home = args.includes('--back'), id = args.find((a) => !a.startsWith('--')) ?? 'rosso', len = home ? TIME.back : TIME.shift;
const car = (await import(`../cars/${id}.js`)).default, bot = build(car, (await import(`../bots/${id}.js`)).default);
const at = (t) => (home ? 1 - t : t) * len, sec = (t) => at(t).toFixed(2).padStart(5), share = (t) => t.toFixed(3);
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), row = (cells, wide) => console.log(cells.map((c, i) => (i ? String(c).padStart(wide[i]) : String(c).padEnd(wide[i]))).join('  '));

console.log(`${id}, ${home ? 'robot to car' : 'car to robot'}, ${len} seconds. Shares run from 0 (car) to 1 (robot).\n`);
const beat = [12, 5, 5, 13];
row(['beat', 'from', 'to', 'shares'], beat);
for (const [k, v] of Object.entries(BEATS)) { const [a, b] = Array.isArray(v) ? v : [v, v], s = home ? [b, a] : [a, b]; row([k, sec(s[0]), sec(s[1]), a === b ? share(a) : `${share(a)}-${share(b)}`], beat); }

// Walk the change in small steps. `all` is the whole path of a part, `own` the path it makes against the bone it rides.
const N = 960, all = {}, own = {}, was = {};
for (let i = 0; i <= N; i++) {
  const { items, bones } = arrange(bot, i / N, bot.rest), B = bones ?? bonesAt(bot, 0).bones;
  for (const p of bot.list) {
    const q = items.find((it) => it.name === p.name).pose.p, b = B[p.ride], back = [-b.q[0], -b.q[1], -b.q[2], b.q[3]], r = qrot(back, q.map((v, k) => v - b.p[k])), w = was[p.name];
    all[p.name] = (all[p.name] ?? 0) + (w ? apart(q, w.q) : 0); own[p.name] = (own[p.name] ?? 0) + (w ? apart(r, w.r) : 0); was[p.name] = { q, r };
  }
}
/** When a part sets off, counted in the direction the change runs. */
const starts = (p) => { const s = lead(p).steps; return home ? 1 - s[s.length - 1].to : s[0].from; };
const cols = [9, 8, 8, 6, 5, 10, 7, 7];
console.log(); row(['part', home ? 'catch' : 'lets go', 'moves', 'locks', 'rides', 'ends on', 'path m', 'own m'], cols);
for (const p of [...bot.list].sort((a, b) => starts(a) - starts(b) || a.pop - b.pop)) {
  const s = lead(p), from = s.steps[0].from, to = s.steps[s.steps.length - 1].to, end = p.with ? `with ${p.with}` : s.steps[s.steps.length - 1].bone;
  row([p.name, p.inside || p.with ? '-' : sec(p.pop), sec(home ? to : from), sec(home ? from : to), p.ride, end, all[p.name].toFixed(2), own[p.name].toFixed(2)], cols);
}
/** A lamp that stays in its wing keeps the times of the wing. */
function lead(p) { return p.with ? bot.list.find((q) => q.name === p.with) : p; }
