#!/usr/bin/env node
// Render films. Usage: node scripts/film.mjs all | <car> [move] [--fps 60] [--zoom 2] [--out films] [--tag -draft]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { CARS } from '../cars/index.js';
import { MOVES } from '../engine/moves.js';
import { SIZE, Stage, score } from '../engine/stage.js';
import { filmSound, wav } from '../engine/synth.js';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const fps = +opt('fps', 60), zoom = +opt('zoom', 2), out = opt('out', 'films'), tag = opt('tag', '');
const [who = 'all', what] = args;
const jobs = who === 'all' ? CARS : CARS.filter((c) => c.id === who);
if (!jobs.length || (what && !MOVES[what])) { console.error(`cars: ${CARS.map((c) => c.id).join(', ')}   moves: ${Object.keys(MOVES).join(', ')}`); process.exit(1); }
mkdirSync(out, { recursive: true });

for (const car of jobs) {
  const move = what ?? car.move, stage = new Stage(car, car.bot), end = score(move).end, frames = Math.round(end * fps), file = `${out}/${car.id}-${move}${tag}.mp4`, tmp = `${out}/.${car.id}-${move}.wav`;
  // A film played once must start and stop in silence; 25 ms is too short to notice in a loop.
  const sound = filmSound(stage, move), edge = 1100;
  for (const c of [sound.l, sound.r]) for (let i = 0; i < c.length; i++) c[i] *= 0.93 * Math.min(1, i / edge, (c.length - 1 - i) / edge);
  writeFileSync(tmp, wav(sound));
  const side = SIZE * zoom;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE}x${SIZE}`, '-r', fps, '-i', '-', '-i', tmp,
    '-vf', `scale=${side}:${side}:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-tune', 'animation', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', (frames / fps).toFixed(4), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < frames; i++) {
    const p = stage.frame(i / fps, move);
    if (!ff.stdin.write(Buffer.from(p.slice().buffer))) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await once(ff, 'close');
  unlinkSync(tmp);
  if (code) process.exit(code);
  console.log(`${file}  ${frames} frames, ${end.toFixed(2)} s`);
}
