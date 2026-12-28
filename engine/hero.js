// The subject's own picture. The garden is drawn in big square pixels (raster.js); the car and the
// robot are drawn here on a grid three times finer, lit more carefully, then laid over the garden.
// Same idea underneath: triangles fill small buffers, one pass turns the buffers into colour.
import { BACKED, FINE, MAT, PAINTED } from './palette.js';

const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5));
const GLASS = MAT.glass;
const TOP = FINE - 1;
/** Soft spiral of neighbours for contact shade: [dx, dy]. */
const RING = [];
for (let i = 0; i < 12; i++) { const a = i * 2.39996, r = 2.2 + i * 1.35; RING.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]); }

export class Hero {
  /** `yard` is the garden's Picture: we share its view and its sun. `times` is how much finer we are. */
  constructor(yard, times = 3) {
    this.yard = yard;
    this.times = times;
    const w = (this.w = this.h = yard.w * times), n = w * w;
    this.scale = yard.scale * times;
    this.near = new Float32Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.nz = new Float32Array(n);
    this.mat = new Uint8Array(n); this.part = new Uint8Array(n);
    // A second sheet for glass, so that seats and wheel rim show through the windows.
    this.gnear = new Float32Array(n); this.gx = new Float32Array(n); this.gy = new Float32Array(n); this.gz = new Float32Array(n); this.gmat = new Uint8Array(n);
    this.val = new Float32Array(n); // brightness before it is snapped to a rung
    this.lit = new Uint8Array(n);
    this.out = new Uint32Array(n);
    this.q = new Float32Array(6 * 16384);
    this.glow = 1; this.lampGlow = 0;
    // Seen from above: how low the subject hangs over each spot of ground. Gives the soft dark under a car.
    this.un = 96; this.under = new Float32Array(this.un * this.un);
    this.box = [w, w, 0, 0];
  }
  clear() {
    this.near.fill(-1e9); this.gnear.fill(-1e9); this.mat.fill(0); this.gmat.fill(0); this.part.fill(0); this.under.fill(9);
    this.box = [this.w, this.w, 0, 0];
  }
  project(p) { const q = this.yard.project(p); return [q[0] * this.times, q[1] * this.times, q[2]]; }

  /** Draw one mesh with a 12-number matrix. */
  draw(mesh, M, part = 1, plan = null) {
    this.yard.cast(mesh, M);
    const { w, h, near, nx, ny, nz, mat, scale: S, box, un, under, gnear, gx, gy, gz, gmat } = this, { centre: c, up, eye } = this.yard;
    const partOf = this.part, P = mesh.pos, N = mesh.nor, I = mesh.idx, T = mesh.mat, nv = P.length / 3;
    if (this.q.length < nv * 6) this.q = new Float32Array(nv * 6);
    const q = this.q, nl = 1 / Math.hypot(M[0], M[4], M[8]);
    for (let i = 0, a = 0, b = 0; i < nv; i++, a += 3, b += 6) {
      const x = P[a], y = P[a + 1], z = P[a + 2];
      const wx = M[0] * x + M[1] * y + M[2] * z + M[3], wy = M[4] * x + M[5] * y + M[6] * z + M[7], wz = M[8] * x + M[9] * y + M[10] * z + M[11];
      const ui = ((wx + 3.2) * un / 6.4) | 0, uj = ((wz + 3.2) * un / 6.4) | 0;
      if (ui >= 0 && uj >= 0 && ui < un && uj < un && wy < under[uj * un + ui]) under[uj * un + ui] = wy;
      const X = wx - c[0], Y = wy - c[1], Z = wz - c[2];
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
      let x0 = Math.ceil((ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx) - 0.5), x1 = Math.floor((ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx) - 0.5);
      let y0 = Math.ceil((ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy) - 0.5), y1 = Math.floor((ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy) - 0.5);
      if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= w) x1 = w - 1; if (y1 >= h) y1 = h - 1;
      if (x0 > x1 || y0 > y1) continue;
      if (x0 < box[0]) box[0] = x0; if (y0 < box[1]) box[1] = y0; if (x1 > box[2]) box[2] = x1; if (y1 > box[3]) box[3] = y1;
      const r = 1 / area, m = T[k];
      // Weights change by a constant from pixel to pixel, so step them instead of working them out.
      const ux = (by - cy) * r, uy = (cx - bx) * r, vx = (cy - ay) * r, vy = (ax - cx) * r;
      let u0 = ((bx - x0 - 0.5) * (cy - y0 - 0.5) - (cx - x0 - 0.5) * (by - y0 - 0.5)) * r, v0 = ((cx - x0 - 0.5) * (ay - y0 - 0.5) - (ax - x0 - 0.5) * (cy - y0 - 0.5)) * r;
      for (let y = y0; y <= y1; y++, u0 += uy, v0 += vy) {
        let u = u0, v = v0, o = y * w + x0;
        for (let x = x0; x <= x1; x++, o++, u += ux, v += vx) {
          const t = 1 - u - v;
          if (u < -1e-6 || v < -1e-6 || t < -1e-6) continue;
          const d = u * q[A + 2] + v * q[B + 2] + t * q[C + 2];
          if (d <= near[o]) continue;
          let g = m;
          if (m >= BACKED) {
            const a = ia * 3, b = ib * 3, e = ic * 3;
            g = plan(u * P[a] + v * P[b] + t * P[e], u * P[a + 1] + v * P[b + 1] + t * P[e + 1], u * P[a + 2] + v * P[b + 2] + t * P[e + 2]);
            if (m === BACKED && g !== GLASS) g = mesh.lining;
          }
          if (g === GLASS) {
            if (d <= gnear[o]) continue;
            gnear[o] = d; gmat[o] = 1;
            gx[o] = u * q[A + 3] + v * q[B + 3] + t * q[C + 3]; gy[o] = u * q[A + 4] + v * q[B + 4] + t * q[C + 4]; gz[o] = u * q[A + 5] + v * q[B + 5] + t * q[C + 5];
            continue;
          }
          near[o] = d; mat[o] = g + 1; partOf[o] = part;
          nx[o] = u * q[A + 3] + v * q[B + 3] + t * q[C + 3]; ny[o] = u * q[A + 4] + v * q[B + 4] + t * q[C + 4]; nz[o] = u * q[A + 5] + v * q[B + 5] + t * q[C + 5];
        }
      }
    }
  }

  /** What a shiny surface sees in direction r: open sky, a pale horizon, a dark hedge, warm paving. */
  world(x, y, z) {
    if (y > 0.1) { const s = y > 0.75 ? 0.56 : 1 - (y - 0.1) * 0.66, b = Math.max(0, 1 - Math.abs(y - 0.52) * 5) * Math.max(0, -x * 0.7 + z * 0.55); return s * 0.86 + b * 0.6; }
    const hedge = 0.08 + 0.035 * Math.sin(Math.atan2(x, z) * 9) + 0.025 * Math.sin(Math.atan2(x, z) * 23);
    if (y > hedge - 0.02) return 0.86;
    if (y > -0.1) return 0.07 + Math.max(0, -0.02 - y) * 1.2;
    return y > -0.55 ? 0.44 + (y + 0.1) * 0.2 : 0.3;
  }

  /** Light the buffers and lay the result over `base`, the garden already enlarged to our size. */
  shade(ladder, base) {
    const { w, h, near, nx, ny, nz, mat, part, val, lit, out, yard, box, gnear, gmat, gx, gy, gz } = this, { light: l, eye, centre: c, up } = yard, S = this.scale;
    const { fine, kind } = ladder, still = yard.still.near, prop = yard.still.prop, T = this.times, W = yard.w;
    out.set(base);
    const X0 = Math.max(0, box[0] - 1), Y0 = Math.max(0, box[1] - 1), X1 = Math.min(w - 1, box[2] + 1), Y1 = Math.min(h - 1, box[3] + 1);
    const EYE = MAT.eye;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const o = y * w + x, m = mat[o];
      if (!m) continue;
      const k = kind[m - 1], d = near[o];
      if (k === 4) { val[o] = m - 1 === EYE ? 0.32 + 0.4 * this.glow + (ny[o] > 0.4 ? 0.12 : 0) : 0.3 + 0.68 * this.lampGlow; lit[o] = 1; continue; }
      let a = nx[o], b = ny[o], e = nz[o];
      const q = 1 / Math.sqrt(a * a + b * b + e * e || 1);
      a *= q; b *= q; e *= q;
      const px = (x + 0.5 - w / 2) / S, py = (h / 2 - y - 0.5) / S;
      const X = c[0] + px, Y = c[1] + py * up[1] + d * eye[1], Z = c[2] + py * up[2] + d * eye[2];
      let sun = a * l[0] + b * l[1] + e * l[2];
      if (sun > 0) sun *= yard.soft(X + a * 0.03, Y + b * 0.03, Z + e * 0.03, 0.022 + 0.03 * (1 - sun)); else sun = 0;
      lit[o] = sun > 0.03 ? 1 : 0;
      // Contact shade: neighbours that stand in front of this spot shut out part of the sky.
      let shut = 0;
      for (let i = 0; i < 12; i++) {
        const xx = x + RING[i][0], yy = y + RING[i][1];
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const g = near[yy * w + xx] - d;
        if (g > 0.03 && g < 0.9) shut += g < 0.12 ? g * 8.3 : 1 - (g - 0.12) * 0.7;
      }
      const open = 1 - Math.min(0.82, shut * 0.088);
      const vn = Math.max(0, b * eye[1] + e * eye[2]);
      const sky = 0.17 + 0.13 * b + 0.1 * e + (b < 0 ? -b * Math.max(0, 0.16 - Y * 0.06) : 0);
      let t = sky * open + sun * 0.7;
      if (k) {
        const rx = 2 * vn * a, ry = 2 * vn * b - eye[1], rz = 2 * vn * e - eye[2], hot = rx * l[0] + ry * l[1] + rz * l[2];
        const env = this.world(rx, ry, rz) * (0.35 + 0.65 * open), rim = 1 - vn;
        if (k === 2) t = env * 0.88 + sun * 0.16 - 0.02;
        else if (k === 1) t = t * 0.66 + env * 0.32;
        else { const f = 0.13 + 0.5 * rim * rim * rim; t = t * 0.9 + env * f - 0.045; }
        if (sun > 0) t += k === 3 ? (hot > 0.985 ? 0.75 : hot > 0.93 ? (hot - 0.93) * 4.2 : 0) : hot > 0.95 ? 0.4 : hot > 0.86 ? (hot - 0.86) * 1.6 : 0;
      }
      val[o] = t < 0 ? 0 : t > 1 ? 1 : t;
    }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const o = y * w + x, m = mat[o], cell = ((y / T) | 0) * W + ((x / T) | 0), front = prop[cell] ? still[cell] : -1e9;
      let col = 0, seen = false;
      if (m && near[o] > front) {
        seen = true;
        let t = val[o];
        const k = kind[m - 1], d = near[o], L = x > 0 ? o - 1 : o, R = x < w - 1 ? o + 1 : o, U = y > 0 ? o - w : o, D = y < h - 1 ? o + w : o;
        if (k !== 4) {
          if (!mat[L] || !mat[R] || !mat[U] || !mat[D]) t = lit[o] && (!mat[U] || !mat[L]) ? t * 0.72 : Math.min(t * 0.4, 0.16);
          else {
            const g = Math.max(near[L] - d, near[R] - d, near[U] - d, near[D] - d);
            if (g > 0.1) t *= 0.5; else if (g > 0.03) t *= 0.72;
            else if (part[L] !== part[o] || part[U] !== part[o]) t *= 0.74;
            else {
              // An edge that turns up to the light catches it.
              const f = ny[o] - ny[D], s = nx[L] - nx[o];
              if (part[D] === part[o] && f > 0.3) t += 0.13;
              else if (part[L] === part[o] && s < -0.3) t += 0.08;
            }
          }
        }
        let s = Math.floor(t * TOP + 0.5 + BAYER[(y & 3) * 4 + (x & 3)] * (k === 2 || k === 4 ? 0.25 : 0.55));
        s = s < 0 ? 0 : s > TOP ? TOP : s;
        col = fine[(m - 1) * FINE + s];
      }
      if (gmat[o] && gnear[o] > front && (!m || gnear[o] > near[o])) {
        // Glass: a dark tint over what is behind it, and the world mirrored on top.
        let a = gx[o], b = gy[o], e = gz[o];
        const q = 1 / Math.sqrt(a * a + b * b + e * e || 1);
        a *= q; b *= q; e *= q;
        const vn = Math.max(0, b * eye[1] + e * eye[2]), rx = 2 * vn * a, ry = 2 * vn * b - eye[1], rz = 2 * vn * e - eye[2], f = 0.16 + 0.75 * Math.pow(1 - vn, 3);
        // Two slanted bands of sky, the way glass is always drawn.
        const band = ry > 0.02 ? 1 : 0.35, hot = rx * l[0] + ry * l[1] + rz * l[2] > 0.975 ? 0.6 : 0;
        const env = this.world(rx, ry, rz) * band * f + hot, k = Math.floor(Math.min(1, env) * 10 + 0.5) / 10, back = seen ? col : out[o];
        const edge = !gmat[x > 0 ? o - 1 : o] || !gmat[y > 0 ? o - w : o] ? 0.7 : 1, tr = 0.62 * edge;
        const R = (back & 255) * tr * 0.86 + k * 225 + 5, G = ((back >> 8) & 255) * tr * 0.96 + k * 238 + 10, B = ((back >> 16) & 255) * tr + k * 236 + 15;
        col = ((255 << 24) | (Math.min(255, B) << 16) | (Math.min(255, G) << 8) | Math.min(255, R)) >>> 0;
        seen = true;
      }
      if (seen) out[o] = col;
    }
    return out;
  }
}
