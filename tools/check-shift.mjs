// Samples the shift at 60 frames a second and reports anything that would look wrong.
// node tools/check-shift.mjs [car ...] [--v]
import { arrange, bonesAt, build, place } from '../engine/shift.js';
import { BEATS, TIME } from '../engine/clock.js';
import { matrix, pose } from '../engine/math.js';
const args = process.argv.slice(2), ids = args.filter((a) => /^[a-z]+$/.test(a)), loud = args.includes('--v');
const root = pose(), deg = 180 / Math.PI, f3 = (v) => v.toFixed(3);
/** A few hundred points of a mesh, enough to judge distance and ground contact. */
const cloud = (m) => { const n = m.pos.length / 3, k = Math.max(1, Math.floor(n / 150)), o = []; for (let i = 0; i < n; i += k) o.push([m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]); return o; };
const put = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7], M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11]];
for (const id of ids.length ? ids : ['verde', 'crema', 'rosso', 'azzurro']) {
  const car = (await import(`../cars/${id}.js`)).default, bot = build(car, (await import(`../bots/${id}.js`)).default), clouds = new Map();
  const pts = (m) => { if (!clouds.has(m)) clouds.set(m, cloud(m)); return clouds.get(m); };
  for (const [way, len] of [['shift', TIME.shift], ['back', TIME.back]]) {
    const N = Math.round(len * 60), jump = {}, spin = {}, low = {}, loose = {}; let last = {}, slip = { L: 0, R: 0 }, foot = {}, isle = {};
    for (let i = 0; i <= N; i++) {
      const t = way === 'shift' ? i / N : 1 - i / N, { items, bones } = arrange(bot, t, bot.rest), now = {}, sets = [];
      for (const it of items) {
        const n = it.name ?? it.bone; if (!it.name && t < 0.2) continue; // bones this early are still inside the closed body
        if (it.shut >= 1) continue;
        const M = place(root, it), key = it.name ?? `(${n})`;
        if (it.pose && !now[key]) now[key] = it.pose;
        const P = pts(it.mesh).map((p) => put(M, p)); sets.push([key, P, it.bone]); if (it.M) continue;
        const y = Math.min(...P.map((p) => p[1])); if (y < (low[key]?.[0] ?? -0.012)) low[key] = [y, t];
      }
      for (const k in now) if (last[k]) {
        const d = Math.hypot(...now[k].p.map((v, j) => v - last[k].p[j])), q = Math.abs(now[k].q.reduce((s, v, j) => s + v * last[k].q[j], 0)), a = 2 * Math.acos(Math.min(1, q)) * deg;
        if (d > (jump[k]?.[0] ?? 0)) jump[k] = [d, t]; if (a > (spin[k]?.[0] ?? 0) && !/^\((tip|knuckle|thumb)/.test(k)) spin[k] = [a, t];
      }
      last = now;
      if (bones) for (const k of ['L', 'R']) { const p = bones['foot' + k].p, still = t > BEATS.rise[1] && (t <= BEATS['step' + k][0] || t >= BEATS['step' + k][1]); if (still && foot[k]) slip[k] = Math.max(slip[k], Math.hypot(p[0] - foot[k][0], p[2] - foot[k][2])); foot[k] = still ? foot[k] ?? p : null; }
      // Distance from every part to the nearest other part, and islands: groups that touch nothing else.
      if (i % 6 === 0) {
        const n = sets.length, near = Array.from({ length: n }, () => new Float32Array(n).fill(9));
        const B = sets.map(([, P]) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } return [lo, hi]; });
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
          const gap = Math.hypot(...[0, 1, 2].map((k) => Math.max(0, B[a][0][k] - B[b][1][k], B[b][0][k] - B[a][1][k])));
          if (gap > 0.6) continue; let m = 9;
          for (const p of sets[a][1]) for (const q of sets[b][1]) { const x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2], d = x * x + y * y + z * z; if (d < m) m = d; }
          near[a][b] = near[b][a] = Math.sqrt(m);
        }
        const bag = new Array(n).fill(-1); let g = 0; const REACH = 0.16;
        for (let a = 0; a < n; a++) if (bag[a] < 0) { const st = [a]; bag[a] = g; while (st.length) { const q = st.pop(); for (let b = 0; b < n; b++) if (bag[b] < 0 && near[q][b] < REACH) { bag[b] = g; st.push(b); } } g++; }
        const count = new Array(g).fill(0); bag.forEach((v) => count[v]++); const main = count.indexOf(Math.max(...count));
        sets.forEach(([k], a) => { if (bag[a] !== main) { const d = Math.min(...sets.map((s, b) => (bag[b] === main ? near[a][b] : 9))); if (d > (isle[k]?.[0] ?? 0)) isle[k] = [d, t, isle[k]?.[2] ?? t]; } });
      }
    }
    const top = (o, n, u = 1, dg = 3) => Object.entries(o).sort((a, b) => Math.abs(b[1][0]) - Math.abs(a[1][0])).slice(0, n).map(([k, v]) => `${k} ${(v[0] * u).toFixed(dg)}@${v[1].toFixed(2)}`).join(', ');
    console.log(`${id} ${way}: jump/frame ${top(jump, loud ? 12 : 4)}\n   turn/frame ${top(spin, loud ? 12 : 4, 1, 1)}\n   far from the body: ${top(isle, 12) || 'none'}\n   under ground: ${top(low, 8) || 'none'}\n   planted foot slip L ${f3(slip.L)} R ${f3(slip.R)}`);
  }
  const zero = arrange(bot, 0, bot.rest).items, end = Math.max(...zero.map((it, i) => Math.max(...matrix(it.pose).map((v, j) => Math.abs(v - matrix(bot.list[i].home)[j]))))), tiny = arrange(bot, 1e-5, bot.rest).items.filter((i) => i.name);
  const start = Math.max(...tiny.map((it, i) => Math.max(...matrix(it.pose).map((v, j) => Math.abs(v - matrix(bot.list[i].home)[j])))));
  console.log(`${id} t=0 differs from the car by ${end.toExponential(1)}, just after by ${start.toExponential(1)}; items at 0: ${zero.length} of ${bot.list.length}`);
}
void bonesAt;
