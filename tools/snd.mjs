// Write soundtracks as WAV files and print what a meter would show.
//   node tools/snd.mjs                 all four films
//   node tools/snd.mjs verde hi        one car, one move
//   ... --stems                        every reel of the desk as its own file too
import { mkdirSync, writeFileSync } from 'node:fs';
import { CARS } from '../cars/index.js';
import { score } from '../engine/clock.js';
import { RATE, loudness } from '../engine/sound-kit.js';
import { Stage } from '../engine/stage.js';
import { filmSound, wav } from '../engine/synth.js';

const args = process.argv.slice(2), flag = (f) => args.includes(f), [who, what] = args.filter((a) => !a.startsWith('--')), out = new URL('../.scratch/sound/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const dB = (x) => (20 * Math.log10(x + 1e-9)).toFixed(0).padStart(4);
for (const car of who ? CARS.filter((c) => c.id === who) : CARS) {
  const move = what ?? car.move;
  const stage = new Stage(car, car.bot);
  const t = performance.now(), file = `${out}${car.id}-${move}`;
  let info;
  const w = filmSound(stage, move, (x) => (info = x)), took = (performance.now() - t) / 1000, n = w.l.length;
  writeFileSync(`${file}.wav`, wav(w));
  if (flag('--stems')) for (const [k, r] of Object.entries(info.desk)) { const z = { l: r.l.map((x) => x * info.gain), r: r.r.map((x) => x * info.gain) }; writeFileSync(`${file}.${k}.wav`, wav(z)); }
  writeFileSync(`${file}.json`, JSON.stringify({ score: score(move), cues: stage.cues(move) }));
  let peak = 0, dc = 0;
  for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(w.l[i]), Math.abs(w.r[i])); dc += w.l[i] + w.r[i]; }
  console.log(`\n${car.id} ${move}  ${(n / RATE).toFixed(2)} s in ${took.toFixed(1)} s   ${loudness(w).toFixed(2)} LUFS   peak ${dB(peak)} dB   limiter at most ${dB(info.most)} dB   dc ${(dc / n / 2).toExponential(1)}`);
  const row = [];
  for (let i = 0; i < n; i += RATE / 2) { let e = 0, p = 0; const m = Math.min(n, i + RATE / 2); for (let j = i; j < m; j++) { e += w.l[j] ** 2 + w.r[j] ** 2; p = Math.max(p, Math.abs(w.l[j]), Math.abs(w.r[j])); } row.push(`${(i / RATE).toFixed(1).padStart(5)}s ${dB(Math.sqrt(e / 2 / (m - i)))} /${dB(p)}`); }
  for (let i = 0; i < row.length; i += 8) console.log(row.slice(i, i + 8).join('  '));
}
