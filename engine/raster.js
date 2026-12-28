// The picture machine. Triangles go into small buffers (depth, facing, material, part), then one
// pass turns those buffers into pixel art. Plain JavaScript: the film and the page run this same
// file, so they cannot look different, and no graphics card is needed.
import { BACKED, MAT, PAINTED, STEPS } from './palette.js';

const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5));
const unit = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Picture {
  constructor({ size = 270, scale = 41, tilt = 24, centre = [0, 1.9, 0], light = [-0.62, 1.0, 0.72], shadow = 320, reach = 4.6 } = {}) {
    this.w = this.h = size;
    const e = (tilt * Math.PI) / 180, n = size * size;
    // Parallel view: no vanishing point, so a part keeps its size wherever it travels.
    this.right = [1, 0, 0];
    this.up = [0, Math.cos(e), -Math.sin(e)];
    this.eye = [0, Math.sin(e), Math.cos(e)]; // from the subject towards the viewer
    this.scale = scale;
    this.centre = centre;
    this.light = unit(light);
    this.lx = unit(cross([0, 1, 0], this.light));
    this.ly = cross(this.light, this.lx);
    this.sn = shadow;
    this.sk = shadow / (2 * reach);
    this.reach = reach;
    this.near = new Float32Array(n);
    this.nx = new Float32Array(n);
    this.ny = new Float32Array(n);
    this.nz = new Float32Array(n);
    this.mat = new Uint8Array(n);
    this.part = new Uint8Array(n);
    this.step = new Int8Array(n);
    this.last = new Int8Array(n);
    this.sunlit = new Uint8Array(n);
    this.dark = new Float32Array(shadow * shadow);
    this.out = new Uint32Array(n);
    this.glow = 1;
    this.lampGlow = 0;
    this.tmp = new Float32Array(9 * 8192 * 2);
  }
  project(p) {
    const c = this.centre, x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
    return [this.w / 2 + this.scale * x, this.h / 2 - this.scale * (y * this.up[1] + z * this.up[2]), y * this.eye[1] + z * this.eye[2]];
  }
  clear() {
    if (this.still) {
      this.out.set(this.still.out);
      this.near.set(this.still.near);
      this.mat.fill(0);
      this.dark.set(this.still.dark);
    } else {
      this.near.fill(-1e9);
      this.mat.fill(0);
      this.dark.fill(-1e9);
    }
    this.part.fill(0);
  }

  /** Draw one mesh with a 12-number matrix. `part` numbers let neighbouring pieces find their edges. */
  draw(mesh, M, part = 1, plan = null) {
    this.cast(mesh, M);
    const { w, h, near, nx, ny, nz, mat, scale: S, centre: c, up, eye } = this;
    const partOf = this.part, P = mesh.pos, N = mesh.nor, I = mesh.idx, T = mesh.mat, nv = P.length / 3;
    if (this.tmp.length < nv * 6) this.tmp = new Float32Array(nv * 6);
    const q = this.tmp;
    const nl = 1 / Math.hypot(M[0], M[4], M[8]);
    for (let i = 0, a = 0, b = 0; i < nv; i++, a += 3, b += 6) {
      const x = P[a], y = P[a + 1], z = P[a + 2];
      const X = M[0] * x + M[1] * y + M[2] * z + M[3] - c[0], Y = M[4] * x + M[5] * y + M[6] * z + M[7] - c[1], Z = M[8] * x + M[9] * y + M[10] * z + M[11] - c[2];
      q[b] = w / 2 + S * X;
      q[b + 1] = h / 2 - S * (Y * up[1] + Z * up[2]);
      q[b + 2] = Y * eye[1] + Z * eye[2];
      const u = N[a], v = N[a + 1], t = N[a + 2];
      q[b + 3] = (M[0] * u + M[1] * v + M[2] * t) * nl;
      q[b + 4] = (M[4] * u + M[5] * v + M[6] * t) * nl;
      q[b + 5] = (M[8] * u + M[9] * v + M[10] * t) * nl;
    }
    for (let i = 0, k = 0; i < I.length; i += 3, k++) {
      const ia = I[i], ib = I[i + 1], ic = I[i + 2], A = ia * 6, B = ib * 6, C = ic * 6;
      const ax = q[A], ay = q[A + 1], bx = q[B], by = q[B + 1], cx = q[C], cy = q[C + 1];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (area >= -1e-6) continue; // facing away
      let x0 = Math.ceil(Math.min(ax, bx, cx) - 0.5), x1 = Math.floor(Math.max(ax, bx, cx) - 0.5);
      let y0 = Math.ceil(Math.min(ay, by, cy) - 0.5), y1 = Math.floor(Math.max(ay, by, cy) - 0.5);
      if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= w) x1 = w - 1; if (y1 >= h) y1 = h - 1;
      if (x0 > x1 || y0 > y1) continue;
      const r = 1 / area, m = T[k];
      for (let y = y0; y <= y1; y++) {
        const py = y + 0.5;
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5;
          const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) * r;
          if (u < 0) continue;
          const v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) * r;
          if (v < 0) continue;
          const t = 1 - u - v;
          if (t < 0) continue;
          const d = u * q[A + 2] + v * q[B + 2] + t * q[C + 2], o = y * w + x;
          if (d <= near[o]) continue;
          near[o] = d;
          nx[o] = u * q[A + 3] + v * q[B + 3] + t * q[C + 3];
          ny[o] = u * q[A + 4] + v * q[B + 4] + t * q[C + 4];
          nz[o] = u * q[A + 5] + v * q[B + 5] + t * q[C + 5];
          partOf[o] = part;
          if (m !== PAINTED) mat[o] = m + 1;
          else {
            const a = ia * 3, b = ib * 3, e = ic * 3;
            mat[o] = 1 + plan(u * P[a] + v * P[b] + t * P[e], u * P[a + 1] + v * P[b + 1] + t * P[e + 1], u * P[a + 2] + v * P[b + 2] + t * P[e + 2]);
          }
        }
      }
    }
  }

  /** The same triangles seen from the sun, depth only. */
  cast(mesh, M) {
    const { sn, sk, dark, lx, ly, light: l, reach } = this;
    const P = mesh.pos, I = mesh.idx, nv = P.length / 3, cy = 2.1;
    if (this.tmp.length < nv * 6) this.tmp = new Float32Array(nv * 6);
    const q = this.tmp;
    for (let i = 0, a = 0; i < nv; i++, a += 3) {
      const x = P[a], y = P[a + 1], z = P[a + 2];
      const X = M[0] * x + M[1] * y + M[2] * z + M[3], Y = M[4] * x + M[5] * y + M[6] * z + M[7] - cy, Z = M[8] * x + M[9] * y + M[10] * z + M[11];
      q[a] = (X * lx[0] + Y * lx[1] + Z * lx[2] + reach) * sk;
      q[a + 1] = (X * ly[0] + Y * ly[1] + Z * ly[2] + reach) * sk;
      q[a + 2] = X * l[0] + Y * l[1] + Z * l[2];
    }
    // Windows let the sun through.
    const clear = (mesh.clear ??= Uint8Array.from(mesh.mat, (m, k) => { if (m < BACKED) return m === MAT.glass ? 1 : 0; const c = [0, 1, 2].map((q) => (P[I[k * 3] * 3 + q] + P[I[k * 3 + 1] * 3 + q] + P[I[k * 3 + 2] * 3 + q]) / 3); return mesh.plan && mesh.plan(...c) === MAT.glass ? 1 : 0; }));
    for (let i = 0; i < I.length; i += 3) {
      if (clear[i / 3]) continue;
      const A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3;
      const ax = q[A], ay = q[A + 1], bx = q[B], by = q[B + 1], cx = q[C], cz = q[C + 1];
      const area = (bx - ax) * (cz - ay) - (cx - ax) * (by - ay);
      if (area <= 1e-6) continue;
      let x0 = Math.ceil(Math.min(ax, bx, cx) - 0.5), x1 = Math.floor(Math.max(ax, bx, cx) - 0.5);
      let y0 = Math.ceil(Math.min(ay, by, cz) - 0.5), y1 = Math.floor(Math.max(ay, by, cz) - 0.5);
      if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= sn) x1 = sn - 1; if (y1 >= sn) y1 = sn - 1;
      const r = 1 / area;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const u = ((bx - px) * (cz - py) - (cx - px) * (by - py)) * r;
        if (u < 0) continue;
        const v = ((cx - px) * (ay - py) - (ax - px) * (cz - py)) * r;
        if (v < 0 || u + v > 1) continue;
        const d = u * q[A + 2] + v * q[B + 2] + (1 - u - v) * q[C + 2], o = y * sn + x;
        if (d > dark[o]) dark[o] = d;
      }
    }
  }
  shaded(X, Y, Z, bias = 0.06) {
    const { lx, ly, light: l, sk, sn, reach, dark } = this;
    Y -= 2.1;
    const u = ((X * lx[0] + Y * lx[1] + Z * lx[2] + reach) * sk) | 0, v = ((X * ly[0] + Y * ly[1] + Z * ly[2] + reach) * sk) | 0;
    if (u < 0 || v < 0 || u >= sn || v >= sn) return false;
    return dark[v * sn + u] > X * l[0] + Y * l[1] + Z * l[2] + bias;
  }
  /** The same question asked at four spots, for a shadow edge that is not a staircase. */
  soft(X, Y, Z, bias) {
    const { lx, ly, light: l, sk, sn, reach, dark } = this;
    Y -= 2.1;
    const u = (X * lx[0] + Y * lx[1] + Z * lx[2] + reach) * sk - 0.5, v = (X * ly[0] + Y * ly[1] + Z * ly[2] + reach) * sk - 0.5, iu = Math.floor(u), iv = Math.floor(v);
    if (iu < 0 || iv < 0 || iu >= sn - 1 || iv >= sn - 1) return 1;
    const d = X * l[0] + Y * l[1] + Z * l[2] + bias, o = iv * sn + iu, fu = u - iu, fv = v - iv;
    return (dark[o] > d ? 0 : (1 - fu) * (1 - fv)) + (dark[o + 1] > d ? 0 : fu * (1 - fv)) + (dark[o + sn] > d ? 0 : (1 - fu) * fv) + (dark[o + sn + 1] > d ? 0 : fu * fv);
  }
  /** World position of a pixel. */
  where(x, y, d) {
    const a = (x + 0.5 - this.w / 2) / this.scale, b = (this.h / 2 - y - 0.5) / this.scale, c = this.centre, u = this.up, e = this.eye;
    return [c[0] + a, c[1] + b * u[1] + d * e[1], c[2] + b * u[2] + d * e[2]];
  }

  /** Light every pixel, pick its step on the ladder, then work the edges like a pixel artist would. */
  shade(ladder, extra = null) {
    const { w, h, near, nx, ny, nz, mat, part, step, light: l, eye, out } = this;
    const { table, kind } = ladder, c = this.centre, up = this.up, S = this.scale;
    const n = w * h;
    for (let o = 0; o < n; o++) {
      const m = mat[o];
      if (!m) continue;
      const x = o % w, y = (o / w) | 0, k = kind[m - 1];
      if (k === 4) { step[o] = Math.round((m - 1 === MAT.eye ? this.glow * 0.68 : this.lampGlow) * 5.4 + 0.4 + (ny[o] > 0.3 ? 0.6 : 0)); if (step[o] > 6) step[o] = 6; continue; }
      let a = nx[o], b = ny[o], e = nz[o];
      const q = 1 / Math.sqrt(a * a + b * b + e * e || 1);
      a *= q; b *= q; e *= q;
      const px = (x + 0.5 - w / 2) / S, py = (h / 2 - y - 0.5) / S, d = near[o];
      const X = c[0] + px, Y = c[1] + py * up[1] + d * eye[1], Z = c[2] + py * up[2] + d * eye[2];
      let sun = a * l[0] + b * l[1] + e * l[2];
      if (sun > 0 && this.shaded(X + a * 0.05, Y + b * 0.05, Z + e * 0.05, 0.045)) sun = 0;
      if (sun < 0) sun = 0;
      this.sunlit[o] = sun > 0.04 ? 1 : 0;
      const sky = 0.2 + 0.1 * b + 0.11 * e + (Y < 0.9 && b < 0 ? 0.06 : 0);
      let t = sky + sun * 0.74;
      if (k) {
        // What the surface mirrors: bright sky above, a dark tree line, warm ground below.
        const vn = b * eye[1] + e * eye[2], rx = 2 * vn * a, ry = 2 * vn * b - eye[1], rz = 2 * vn * e - eye[2];
        const hot = rx * l[0] + ry * l[1] + rz * l[2];
        let env = ry > 0.62 ? 0.78 : ry > 0.3 ? 0.98 : ry > 0.1 ? 0.62 : ry > -0.12 ? 0.12 : ry > -0.5 ? 0.42 : 0.2;
        if (k === 2) t = m - 1 === MAT.glass ? env * 0.5 + sun * 0.12 : env * 0.8 + sun * 0.22;
        else if (k === 1) t = t * 0.62 + env * 0.34;
        else t = t * 0.84 + env * 0.17 - 0.07;
        if (k === 3 && t > 0.8) t = 0.8 + (t - 0.8) * 0.62;
        if (sun > 0 && hot > (k === 3 ? 0.955 : 0.93)) t = 1.1;
      }
      let s = Math.floor(t * STEPS + BAYER[(y & 3) * 4 + (x & 3)] * (k === 2 ? 0.08 : 0.2));
      if (extra) s += extra[o];
      step[o] = s < 0 ? 0 : s > 6 ? 6 : s;
    }
    // Edges. Outer rim: darkest steps. Something in front: one step of shade on what is behind.
    // A crease that turns towards the light: one step up.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x, m = mat[o];
      if (!m) continue;
      let s = step[o];
      const L = x > 0 ? o - 1 : o, R = x < w - 1 ? o + 1 : o, U = y > 0 ? o - w : o, D = y < h - 1 ? o + w : o;
      const d = near[o], glow = kind[m - 1] === 4;
      if (!mat[L] || !mat[R] || !mat[U] || !mat[D]) {
        if (!glow) s = !mat[U] || (!mat[L] && mat[D]) ? Math.min(s, Math.max(1, s - 2)) : 0;
      } else if (!glow) {
        const g = Math.max(near[L] - d, near[R] - d, near[U] - d, near[D] - d);
        if (g > 0.16) s -= 2;
        else if (g > 0.07) s -= 1;
        else if (part[L] !== part[o] || part[U] !== part[o]) s -= 1;
        else {
          const f = ny[o] - ny[D] ;
          if (part[D] === part[o] && f > 0.32 && Math.abs(near[D] - d) < 0.1) s += 1;
        }
      }
      s = s < 0 ? 0 : s > 6 ? 6 : s;
      this.last[o] = s;
      out[o] = table[(m - 1) * STEPS + s];
    }
  }
}
