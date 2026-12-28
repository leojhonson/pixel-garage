#!/usr/bin/env node
// Contact sheet, the fastest way to see a whole film at once.
//   node scripts/sheet.mjs verde            24 pictures across the film
//   node scripts/sheet.mjs verde love 12    another move, 12 pictures
//   node scripts/sheet.mjs verde hi shift   only one part: wake, shift, move, back or rest
import { spawnSync } from 'node:child_process';
import { CARS } from '../cars/index.js';
import { MOVES } from '../engine/moves.js';
import { SIZE, Stage, TIME, score } from '../engine/stage.js';

const [id = 'verde', ...rest] = process.argv.slice(2), car = CARS.find((c) => c.id === id);
if (!car) throw new Error(`cars: ${CARS.map((c) => c.id).join(', ')}`);
const move = rest.find((a) => MOVES[a]) ?? car.move, part = rest.find((a) => ['wake', 'shift', 'move', 'back', 'rest'].includes(a)), n = +(rest.find((a) => a > 0) ?? (part ? 12 : 24));
const s = score(move), from = part ? s[part] : 0, len = part ? { ...TIME, move: s.length }[part] : s.end, cols = Math.min(6, n), rows = Math.ceil(n / cols);
const stage = new Stage(car, car.bot), sheet = new Uint32Array(SIZE * SIZE * cols * rows).fill(stage.ladder.paper);
for (let i = 0; i < n; i++) {
  const p = stage.frame(from + (len * (i + 0.5)) / n, move), x = (i % cols) * SIZE, y = ((i / cols) | 0) * SIZE;
  for (let r = 0; r < SIZE; r++) sheet.set(p.subarray(r * SIZE, (r + 1) * SIZE), (y + r) * SIZE * cols + x);
}
const file = `sheet-${id}-${move}${part ? '-' + part : ''}.png`;
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE * cols}x${SIZE * rows}`, '-i', '-', '-frames:v', '1', file], { input: Buffer.from(sheet.buffer), stdio: ['pipe', 'inherit', 'inherit'] });
console.log(file);
