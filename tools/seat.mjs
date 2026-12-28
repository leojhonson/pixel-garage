// The robot, large, from four sides, at any point of the shift.
// node tools/seat.mjs <car> <out.png> [t=1] [views: film,front,side,rear,left,top] [only a,b,c | -a,b,c] [zoom]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { Hero } from '../engine/hero.js';
import { pose, turn } from '../engine/math.js';
import { ladderTable } from '../engine/palette.js';
import { Picture } from '../engine/raster.js';
import { arrange, build, place } from '../engine/shift.js';
const VIEW = { film: [254, 24], start: [218, 24], front: [270, 6], side: [180, 4], left: [0, 4], rear: [60, 14], top: [270, 80], quarter: [300, 20] };
const [id, out = '/tmp/seat.png', ts = '1', views = 'film,front,side,rear', only = '', zoom = 1] = process.argv.slice(2);
const car = (await import(`../cars/${id}.js`)).default, seat = (await import(`../bots/${id}.js`)).default, bot = build(car, seat), lad = ladderTable(car.paint, car.trim);
const T = ts.split(',').map(Number), V = views.split(','), W = 660, H = 690, sheet = new Uint32Array(W * V.length * H * T.length);
const less = only[0] === '-', pick = only.replace(/^-/, '').split(',').filter(Boolean);
T.forEach((t, r) => V.forEach((v, k) => {
  const [heading, tilt] = VIEW[v], yard = new Picture({ size: 230, scale: 46, tilt, centre: [0, 2.12, 0], shadow: 900 }), hero = new Hero(yard, 3), n = 230;
  yard.clear(); hero.clear(); hero.lampGlow = 1; hero.glow = 1;
  yard.still = { near: new Float32Array(n * n).fill(-1e9), prop: new Uint8Array(n * n) };
  const root = pose([0, 0, 0], turn(0, 0, heading)); let i = 2;
  for (const it of arrange(bot, t, bot.rest).items) { if (it.shut >= 1) continue; const nm = it.name ?? 'bones'; if (pick.length && pick.some((p) => nm.startsWith(p)) === less) continue; hero.draw(it.mesh, place(root, it), i, it.plan); i = i > 250 ? 2 : i + 1; }
  const base = new Uint32Array(hero.w * hero.h).fill(0xffc4d4dc); hero.shade(lad, base);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sheet[(r * H + y) * W * V.length + k * W + x] = hero.out[y * hero.w + x + 15];
}));
writeFileSync('/tmp/seat' + process.pid, Buffer.from(sheet.buffer));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W * V.length}x${H * T.length}`, '-i', '/tmp/seat' + process.pid, '-vf', `scale=iw*${zoom}:-1:flags=area`, '-frames:v', '1', out]);
