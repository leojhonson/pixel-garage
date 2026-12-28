// Some panels carry their colours as a drawing (a `plan`: point in, material out) that is asked again
// for every pixel. That is exact but slow, and a graphics card cannot run it. settle() asks once: it
// cuts each triangle along the lines of the drawing, so that every piece has one plain material.
import { BACKED, MAT } from './palette.js';

export function settle(mesh, fine = 0.012) {
  const { plan, lining } = mesh;
  if (!plan || !mesh.mat.some((m) => m >= BACKED)) return mesh;
  const pos = [...mesh.pos], nor = [...mesh.nor], idx = [], mat = [], cuts = new Map(), ink = [];
  const read = (m, x, y, z) => { const g = plan(x, y, z); return m === BACKED && g !== MAT.glass ? lining : g; };
  const at = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
  const colour = (v, m) => { const k = v * 2 + (m === BACKED ? 1 : 0); return (ink[k] ??= read(m, ...at(v))); };
  const between = (a, b, t) => {
    const v = pos.length / 3;
    for (let i = 0; i < 3; i++) { pos.push(pos[a * 3 + i] * (1 - t) + pos[b * 3 + i] * t); nor.push(nor[a * 3 + i] * (1 - t) + nor[b * 3 + i] * t); }
    return v;
  };
  /** One new point per edge, shared by both triangles that own the edge, so no crack can open. */
  const once = (a, b, what, make) => { if (a > b) [a, b] = [b, a]; const k = `${a} ${b} ${what}`; let v = cuts.get(k); if (v === undefined) cuts.set(k, (v = make(a, b))); return v; };
  const half = (a, b) => once(a, b, 'h', (p, q) => between(p, q, 0.5));
  const cross = (a, b, m) => once(a, b, m, (p, q) => {
    const A = at(p), B = at(q), c = colour(p, m); let lo = 0, hi = 1;
    for (let i = 0; i < 12; i++) { const t = (lo + hi) / 2; if (read(m, ...A.map((v, k) => v + (B[k] - v) * t)) === c) lo = t; else hi = t; }
    return between(p, q, (lo + hi) / 2);
  });
  const put = (a, b, c, g) => { idx.push(a, b, c); mat.push(g); };
  const work = (a, b, c, m) => {
    const A = at(a), B = at(b), C = at(c), side = Math.max(Math.hypot(...A.map((v, i) => v - B[i])), Math.hypot(...B.map((v, i) => v - C[i])), Math.hypot(...C.map((v, i) => v - A[i])));
    const ca = colour(a, m), cb = colour(b, m), cc = colour(c, m);
    if (side > fine) {
      // Look closely before calling it one colour: a seam can cross the middle and miss every corner.
      const n = Math.min(40, Math.ceil(side / (fine * 0.6))); let same = ca === cb && cb === cc;
      for (let i = 0; same && i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; if (read(m, A[0] * u + B[0] * v + C[0] * w, A[1] * u + B[1] * v + C[1] * w, A[2] * u + B[2] * v + C[2] * w) !== ca) { same = false; break; } }
      if (same) return put(a, b, c, ca);
      const d = half(a, b), e = half(b, c), f = half(c, a);
      work(a, d, f, m); work(d, b, e, m); work(f, e, c, m); return work(d, e, f, m);
    }
    if (ca === cb && cb === cc) return put(a, b, c, ca);
    // Two corners agree: cut the odd one off. Three colours meet: too small to matter, take the middle.
    const odd = cb === cc ? [a, b, c, ca, cb] : ca === cc ? [b, c, a, cb, cc] : ca === cb ? [c, a, b, cc, ca] : null;
    if (!odd) return put(a, b, c, read(m, ...A.map((v, i) => (v + B[i] + C[i]) / 3)));
    const [o, p, q, x, y] = odd, d = cross(o, p, m), e = cross(o, q, m);
    put(o, d, e, x); put(d, p, q, y); put(d, q, e, y);
  };
  for (let k = 0; k < mesh.mat.length; k++) {
    const m = mesh.mat[k], [a, b, c] = [mesh.idx[k * 3], mesh.idx[k * 3 + 1], mesh.idx[k * 3 + 2]];
    if (m >= BACKED) work(a, b, c, m); else put(a, b, c, m);
  }
  // Drop points nobody uses any more.
  const to = new Map(), P = [], N = [], I = idx.map((v) => { let w = to.get(v); if (w === undefined) { to.set(v, (w = to.size)); for (let i = 0; i < 3; i++) { P.push(pos[v * 3 + i]); N.push(nor[v * 3 + i]); } } return w; });
  return { pos: new Float32Array(P), nor: new Float32Array(N), idx: new Uint32Array(I), mat: new Uint8Array(mat) };
}
