// The size of a car and of every part on it, measured from the finished model, not copied from a note.
// node tools/numbers.mjs [car ...]        all four when you name none
// node tools/numbers.mjs rosso --at 1.1   also a slice through the body 1.1 m in front of the middle
// node tools/numbers.mjs rosso --page     also what the page gets: settled, packed, zipped
import { deflateRawSync } from 'node:zlib';
import { assemble, bodyField, coachwork } from '../engine/coachwork.js';
import { pack, inked } from '../engine/pack.js';
import { place } from '../engine/shift.js';
import { settle } from '../engine/settle.js';
import { skin } from '../engine/solids.js';
import { pose } from '../engine/math.js';

const args = process.argv.slice(2), at = args.includes('--at') ? +args.splice(args.indexOf('--at'), 2)[1] : null, page = args.includes('--page'), ids = args.filter((a) => /^[a-z]+$/.test(a));
const m = (v) => v.toFixed(3) + ' m', tris = (mesh) => mesh.idx.length / 3, sum = (list) => list.reduce((a, b) => a + b, 0);

/** Lowest and highest corner of a list of [mesh, matrix]. */
function reach(list) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const [{ pos }, M] of list) for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) {
    const v = M ? M[k * 4] * pos[i] + M[k * 4 + 1] * pos[i + 1] + M[k * 4 + 2] * pos[i + 2] + M[k * 4 + 3] : pos[i + k];
    lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
  }
  return { lo, hi, size: hi.map((v, k) => v - lo[k]) };
}
/** The skin before any cut, asked for in the same box and with the same cell as coachwork.js does. */
function whole(car, field) {
  const c = car.inlays ? car.cell ?? 0.03 : 0.04, up = (v) => Math.ceil(v / c) * c;
  const [lo, hi] = car.inlays ? [[-up(2.5), 0.1, -up(1.08)], [up(2.5), 1.48, up(1.08)]] : [[-2.56, 0.04, -1.08], [2.56, 1.68, 1.08]];
  const s = skin(field, lo, hi, c, true), n = lo.map((v, k) => Math.ceil((hi[k] - v) / c - 1e-6));
  return { cell: c, n, corners: s.pos.length / 3, tris: s.idx.length / 3 };
}
/** Walk inwards until the body is met. */
const walk = (f, p, d) => { let t = 0; while (t < 3 && f(...p.map((v, k) => v + d[k] * t)) > 0) t += 0.0005; return t < 3 ? p.map((v, k) => v + d[k] * t) : null; };

for (const id of ids.length ? ids : ['verde', 'crema', 'rosso', 'azzurro']) {
  const car = (await import(`../cars/${id}.js`)).default, w = car.wheels, field = bodyField(car), bare = coachwork(car).parts, list = assemble(car);
  const body = reach(Object.values(bare).map((p) => [p])), all = reach(list.map((p) => [p.mesh, place(pose(), { pose: p.home, off: p.off })])), lid = bare.bonnet ? reach([[bare.bonnet]]).size[0] : 0, s = whole(car, field);
  const panels = list.filter((p) => p.off), loose = list.filter((p) => !p.off), track = 2 * list.find((p) => p.name === 'wheelFL').home.p[2];
  console.log(`${car.name}
  length     ${m(body.size[0])} body, ${m(all.size[0])} with bumpers and pipes
  width      ${m(body.size[2])} body, ${m(all.size[2])} with everything
  roof       ${m(body.hi[1])} above the ground, underside at ${m(body.lo[1])}
  wheelbase  ${m(w.front - w.rear)}, wheels ${m(w.r * 2)} across in arches of ${m(w.arch * 2)}, front pair ${m(track)} apart
  bonnet     ${m(lid)} long, ${(100 * lid / body.size[0]).toFixed(0)} % of the body
  skin       ${s.n.join(' x ')} cells of ${s.cell * 100} cm, ${s.corners} corners, ${s.tris} triangles before the first cut
  panels     ${panels.length}, triangles as cut and with what is bolted on:`);
  for (const p of panels) console.log(`    ${p.name.padEnd(9)}${String(tris(bare[p.name])).padStart(6)}${String(tris(p.mesh)).padStart(7)}`);
  console.log(`  loose      ${loose.length}: ${loose.map((p) => `${p.name} ${tris(p.mesh)}`).join(', ')}
  total      ${list.length} parts, ${sum(list.map((p) => tris(p.mesh)))} triangles`);
  if (at !== null) {
    const top = walk(field, [at, 1.7, 0], [0, -1, 0]); let wide = [0, 0];
    for (let y = 0.1; y < 1.5; y += 0.005) { const p = walk(field, [at, y, 1.2], [0, 0, -1]); if (p && p[2] > wide[0]) wide = [p[2], y]; }
    console.log(`  at x = ${at}  ${top ? `top of the centre line ${m(top[1])}, half width ${m(wide[0])} at height ${m(wide[1])}` : 'no body here'}`);
  }
  if (page) {
    const flat = [...new Set(list.map((p) => p.mesh))].map((q) => inked(settle(q))), box = pack(list);
    console.log(`  page       ${flat.length} different meshes, ${sum(flat.map((q) => q.from.length))} corners, ${sum(flat.map((q) => q.idx.length / 3))} triangles; ${(box.length / 1024).toFixed(0)} KB packed, ${(deflateRawSync(box, { level: 9 }).length / 1024).toFixed(0)} KB zipped`);
  }
}
