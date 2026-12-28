// Modelling a car takes a second or two, too long for a page. So the finished parts are packed once,
// at build time, into a few hundred kilobytes: positions to a tenth of a millimetre, facings to a byte.
// Neighbouring numbers are stored as differences, which is what makes the zip step work so well.
import { settle } from './settle.js';

const FINE = 8192, zig = (v) => (v << 1) ^ (v >> 31), zag = (v) => (v >>> 1) ^ -(v & 1);

/** Give each corner its material: corners on a border are split. Points come out in the order triangles meet them. */
export function inked(mesh) {
  const { idx, mat } = mesh, first = new Map(), from = [], ink = [], out = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) { const k = idx[i] * 256 + mat[(i / 3) | 0]; let v = first.get(k); if (v === undefined) { first.set(k, (v = from.length)); from.push(idx[i]); ink.push(mat[(i / 3) | 0]); } out[i] = v; }
  return { from, ink, idx: out };
}

export function pack(parts) {
  const meshes = [], ids = new Map(), planes = [[], [], [], []]; // low bytes, high bytes, facings and materials, triangles
  const head = parts.map(({ mesh, ...rest }) => {
    if (!ids.has(mesh)) {
      const m = settle(mesh), { from, ink, idx } = inked(m), last = [0, 0, 0, 0, 0, 0, 0];
      ids.set(mesh, meshes.push([from.length, idx.length / 3]) - 1);
      for (let k = 0; k < 3; k++) for (const v of from) { const q = Math.round(m.pos[v * 3 + k] * FINE), d = zig(q - last[k]); last[k] = q; planes[0].push(d & 255); planes[1].push(d >> 8); if (d > 65535) throw new Error('part too large to pack'); }
      for (let k = 0; k < 3; k++) for (const v of from) { const q = Math.max(-127, Math.min(127, Math.round(m.nor[v * 3 + k] * 127))); planes[2].push((q - last[k + 3]) & 255); last[k + 3] = q; }
      for (const g of ink) { planes[2].push((g - last[6]) & 255); last[6] = g; }
      let top = 0; for (const v of idx) { let d = top - v; if (d < 0) throw new Error('triangle order'); if (d === 0) top++; do { planes[3].push((d & 127) | (d > 127 ? 128 : 0)); d >>>= 7; } while (d); }
    }
    return { ...rest, mesh: ids.get(mesh) };
  });
  const text = new TextEncoder().encode(JSON.stringify({ parts: head, meshes, sizes: planes.map((p) => p.length) })), size = new Uint8Array(new Uint32Array([text.length]).buffer);
  return concat([size, text, ...planes]);
}
function concat(list) { const out = new Uint8Array(list.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of list) { out.set(p, o); o += p.length; } return out; }

export function unpack(bytes) {
  const size = new Uint32Array(bytes.slice(0, 4).buffer)[0], { parts, meshes, sizes } = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  const at = []; let o = 4 + size; for (const n of sizes) { at.push(o); o += n; }
  const made = meshes.map(([n, t]) => {
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ink = new Uint8Array(n), idx = new Uint32Array(t * 3), mat = new Uint8Array(t);
    for (let k = 0; k < 3; k++) for (let i = 0, v = 0; i < n; i++) { v += zag(bytes[at[0]++] | (bytes[at[1]++] << 8)); pos[i * 3 + k] = v / FINE; }
    for (let k = 0; k < 3; k++) for (let i = 0, v = 0; i < n; i++) { v = (v + bytes[at[2]++]) & 255; nor[i * 3 + k] = ((v << 24) >> 24) / 127; }
    for (let i = 0, v = 0; i < n; i++) ink[i] = v = (v + bytes[at[2]++]) & 255;
    for (let i = 0, top = 0; i < t * 3; i++) { let d = 0, s = 0, b; do { b = bytes[at[3]++]; d |= (b & 127) << s; s += 7; } while (b > 127); idx[i] = top - d; if (d === 0) top++; }
    for (let i = 0; i < t; i++) mat[i] = ink[idx[i * 3]];
    return { pos, nor, idx, mat };
  });
  return parts.map((p) => ({ ...p, mesh: made[p.mesh] }));
}
