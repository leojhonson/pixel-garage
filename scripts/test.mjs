#!/usr/bin/env node
// Checks that need no eyes and no ears. Looking at the pictures is still your job: see sheet.mjs.
//   node scripts/test.mjs            every car, then the page
//   node scripts/test.mjs rosso      one car
//   node scripts/test.mjs page       only the page, as last built into index.html
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { CARS } from '../cars/index.js';
import { assemble } from '../engine/coachwork.js';
import { matrix } from '../engine/math.js';
import { MOVES } from '../engine/moves.js';
import { pack, unpack } from '../engine/pack.js';
import { arrange } from '../engine/shift.js';
import { loudness, RATE } from '../engine/sound-kit.js';
import { SIZE, Stage, score } from '../engine/stage.js';
import { filmSound } from '../engine/synth.js';
import { open } from './pretend.mjs';

const lines = [], check = (ok, what) => lines.push([!!ok, what]);
const count = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

function film(car) {
  const parts = assemble(car), stage = new Stage(car, car.bot, parts), s = score(car.move), first = stage.frame(0, car.move).slice();
  check(count(first, stage.frame(s.end - 1e-6, car.move)) < 30, `${car.id}: the film ends on the picture it began with`);
  let gap = 0, prev = first;
  for (let t = 0.1; t < s.end; t += 0.1) { const f = stage.frame(t, car.move).slice(); gap = Math.max(gap, count(prev, f)); prev = f; }
  check(gap < SIZE * SIZE * 0.3, `${car.id}: nothing jumps (at most ${((gap / SIZE / SIZE) * 100).toFixed(0)}% of the picture changes in a tenth of a second)`);

  const at0 = arrange(stage.bot, 0, null).items, soon = arrange(stage.bot, 1e-7, null).items.filter((i) => i.name);
  check(at0.every((a) => matrix(a.pose).every((v, i) => Math.abs(v - matrix(soon.find((b) => b.name === a.name).pose)[i]) < 1e-3)), `${car.id}: ${stage.bot.list.length} parts leave from, and come home to, their exact places`);
  let fast = 0, low = 0, was = {};
  for (let i = 0; i <= 384; i++) for (const it of arrange(stage.bot, i / 384, stage.bot.rest).items) if (it.name) {
    const p = it.pose.p; if (was[it.name]) fast = Math.max(fast, Math.hypot(...p.map((v, k) => v - was[it.name][k]))); was[it.name] = p; low = Math.min(low, p[1]);
  }
  check(fast < 0.14 && low > -0.05, `${car.id}: every part travels, none leaps (at most ${(fast * 100).toFixed(0)} cm per picture) and none sinks`);

  const tight = new Stage(car, car.bot, unpack(pack(parts))); let off = 0;
  for (const t of [0, 4.2, 9]) off = Math.max(off, count(stage.frame(t, car.move).slice(), tight.frame(t, car.move)));
  check(off < SIZE * SIZE * 0.004, `${car.id}: the packed car for the page looks the same (${off} of ${SIZE * SIZE} pixels differ)`);

  const w = filmSound(stage, car.move); let quiet = 0, run = 0, peak = 0;
  for (let i = 0; i < w.l.length; i++) { const a = Math.max(Math.abs(w.l[i]), Math.abs(w.r[i])); peak = Math.max(peak, a); run = a < 0.0005 ? run + 1 : 0; quiet = Math.max(quiet, run); }
  const loud = loudness(w); check(peak > 0.3 && peak < 0.99 && quiet < RATE && Math.abs(loud + 15) < 1, `${car.id}: the sound is there, does not clip and is as loud as the others (${loud.toFixed(1)} LUFS, peak ${peak.toFixed(2)})`);
}

/** Play the built page in a pretend browser, every car with every move, then the lever and the slow painter. */
async function page() {
  const p = open('index.html'), { $ } = p, says = (re) => re.test($('status').textContent), parked = () => says(/^Tap the car/);
  const tap = () => { $('view').onpointerdown({ pointerId: 1, clientX: 9, clientY: 9, timeStamp: 1 }); $('view').onpointerup({ pointerId: 1, timeStamp: 2 }); };
  await p.until(() => $('still').hidden);
  for (const car of CARS) {
    if (car !== CARS[0]) { $('car-' + car.id).onclick(); await p.until(() => $('view').style.opacity === 1); }
    const good = [];
    for (const m of Object.keys(MOVES)) {
      const n = p.heard.length; $(m).onclick(); await p.run(0.6); const queued = says(/ is next\.$/);
      await p.run(7.6); const doing = $(m).attrs['aria-pressed'] === 'true';
      await p.run(MOVES[m].length + 6.4); good.push(queued && doing && parked() && p.heard.length === n + 3);
    }
    tap(); await p.run(8.2); const stood = says(/^Your turn/) && +$('lever').value === 1000; tap(); await p.run(6.4);
    check(good.every(Boolean) && stood && parked(), `page: ${car.id} does all ${good.length} moves with sound, stands when tapped and folds back`);
  }
  const pull = async (from, to) => { const n = p.heard.length; for (let i = 0; i <= 20; i++) { $('lever').value = from + ((to - from) * i) / 20; $('lever').oninput(); await p.run(0.05); } $('lever').onchange(); await p.run(5); return p.heard.length - n; };
  const up = await pull(0, 600), stands = says(/^Your turn/), down = await pull(1000, 300);
  check(up > 3 && down > 3 && stands && parked(), `page: the lever works the change both ways, with ${up + down} knocks`);
  const old = open('index.html', { webgl: false }); await old.until(() => old.$('still').hidden); old.$('hi').onclick(); await old.run(8.4, 200);
  check(old.drawn.cpu > 20 && /^Hi/.test(old.$('status').textContent), 'page: still plays without a graphics card');
}

const job = isMainThread ? null : workerData;
if (job) { job === 'page' ? await page() : film(CARS.find((c) => c.id === job)); parentPort.postMessage(lines); }
else {
  const only = process.argv[2], jobs = [...CARS.map((c) => c.id), ...(existsSync('index.html') ? ['page'] : [])].filter((j) => !only || j === only);
  if (!jobs.length) { console.error('nothing to test: name a car, or build the page first'); process.exit(1); }
  const all = (await Promise.all(jobs.map((j) => new Promise((ok) => { let got = [[false, `${j}: stopped early`]]; new Worker(fileURLToPath(import.meta.url), { workerData: j }).on('message', (m) => (got = m)).on('error', (e) => (got = [[false, `${j}: ${e.stack}`]])).on('exit', () => ok(got)); })))).flat();
  for (const [ok, what] of all) console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`);
  process.exit(all.every(([ok]) => ok) ? 0 : 1);
}
