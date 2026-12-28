// Contact sheet of frames. node tools/look.mjs <car> <move> <times> [cols] [zoom] [out.png] [crop x,y,w,h]
// times: seconds; or s0.25 = 25 % through the shift, b0.25 = through the way back, m1.2 = 1.2 s into the move
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { Stage, SIZE, TIME, score } from '../engine/stage.js';
const [id, move, ts, cols = 4, zoom = 1, out = '/tmp/look.png', crop] = process.argv.slice(2);
const car = (await import(`../cars/${id}.js`)).default, bot = (await import(`../bots/${id}.js`)).default;
let t0 = performance.now(); const st = new Stage(car, bot), s = score(move); const setup = performance.now() - t0;
const list = ts.split(',').map((x) => (x[0] === 'm' ? s.move + +x.slice(1) : x[0] === 's' ? s.shift + +x.slice(1) * TIME.shift : x[0] === 'b' ? s.back + +x.slice(1) * TIME.back : +x));
const [cx, cy, cw, ch] = crop ? crop.split(',').map(Number) : [0, 0, SIZE, SIZE], C = +cols, R = Math.ceil(list.length / C), big = new Uint32Array(cw * C * ch * R).fill(0xffd6e6ef);
t0 = performance.now();
list.forEach((t, k) => { const o = st.frame(t, move), ox = (k % C) * cw, oy = ((k / C) | 0) * ch; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) big[(y + oy) * cw * C + x + ox] = o[(y + cy) * SIZE + x + cx]; });
console.log(`setup ${setup | 0} ms, ${((performance.now() - t0) / list.length) | 0} ms a frame`);
const raw = `/tmp/look-${process.pid}.rgba`; writeFileSync(raw, Buffer.from(big.buffer));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw * C}x${ch * R}`, '-i', raw, '-vf', `scale=iw*${zoom}:ih*${zoom}:flags=${+zoom < 1 ? 'area' : 'neighbor'}`, '-frames:v', '1', out]);
