// The closed car, large: film angle, side, rear quarter and front. node tools/car.mjs <car> <out.png> [zoom]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { assemble } from '../engine/coachwork.js';
import { Hero } from '../engine/hero.js';
import { pose, turn } from '../engine/math.js';
import { ladderTable } from '../engine/palette.js';
import { Picture } from '../engine/raster.js';
import { place } from '../engine/shift.js';
const [id, out = '/tmp/car.png', zoom = 1] = process.argv.slice(2), car = (await import(`../cars/${id}.js`)).default, list = assemble(car), lad = ladderTable(car.paint, car.trim);
const W = 720, H = 460, sheet = new Uint32Array(W * 2 * H * 2);
[[218, 24], [180, 4], [325, 24], [262, 14]].forEach(([heading, tilt], k) => {
  const yard = new Picture({ size: 240, scale: 52, tilt, centre: [0, 0.75, 0], shadow: 900 }), hero = new Hero(yard, 3);
  yard.clear(); hero.clear(); hero.lampGlow = 0.12;
  yard.still = { near: new Float32Array(240 * 240).fill(-1e9), prop: new Uint8Array(240 * 240) };
  list.forEach((p, i) => hero.draw(p.mesh, place(pose([0, 0, 0], turn(0, 0, heading)), { pose: p.home, off: p.off }), i + 2, p.mesh.plan));
  const o = hero.shade(lad, new Uint32Array(720 * 720).fill(0xffd6e6ef)), ox = (k & 1) * W, oy = (k >> 1) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sheet[(y + oy) * W * 2 + x + ox] = o[(y + 130) * 720 + x];
});
const raw = `/tmp/car-${process.pid}.rgba`; writeFileSync(raw, Buffer.from(sheet.buffer));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W * 2}x${H * 2}`, '-i', raw, '-vf', `scale=iw*${zoom}:ih*${zoom}:flags=neighbor`, '-frames:v', '1', out]);
console.log(out, list.map((p) => `${p.name}:${p.mesh.idx.length / 3}`).join(' '));
