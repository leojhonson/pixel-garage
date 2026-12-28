// The same picture as hero.js and raster.js, painted by a graphics card so that a page can play it
// live, on a phone too. Nothing new is decided here: every number below has its twin in those files.
//
// All meshes of a car lie in one long list of corners. Each corner knows its seat; each frame we only
// send one small table with the matrix of every seat, and the card does the rest in a handful of passes:
//   sun     depth as the sun sees it          under   how low the subject hangs over the ground
//   solid   depth, facing, material, seat     panes   the same for glass, kept on a sheet of its own
//   tone    brightness of every pixel         art     colours, edges, glass, garden: the finished picture
import { settle } from './settle.js';
import { inked } from './pack.js';
import { FINE, KINDS, MAT } from './palette.js';
import { SIZE, TIMES, YARD } from './stage.js';

const LINKS = 16, SUN = 900, UNDER = 96, GONE = [0, 0, 0, 900, 0, 0, 0, 900, 0, 0, 0, 900];
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform vec3 centre, up, eye, sun, sunX, sunY; uniform float scale, reach, sunScale;
`;
const CORNER = `${HEAD}
layout(location = 0) in ivec4 at; layout(location = 1) in ivec4 way;
uniform sampler2D seats;
out vec3 facing; flat out uvec2 tag;
vec3 world, turned;
void read() {
  vec4 a = texelFetch(seats, ivec2(0, at.w), 0), b = texelFetch(seats, ivec2(1, at.w), 0), c = texelFetch(seats, ivec2(2, at.w), 0);
  vec4 p = vec4(vec3(at.xyz) / 8192.0, 1.0); vec3 n = vec3(way.xyz) / 127.0;
  world = vec3(dot(a, p), dot(b, p), dot(c, p));
  turned = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n)) / max(1e-6, length(vec3(a.x, b.x, c.x)));
  tag = uvec2(uint(way.w) + 1u, uint(at.w) + 2u);
}
`;
const SUN_VERT = `${CORNER}
void main() {
  read(); facing = turned;
  vec3 p = world - vec3(0.0, 2.1, 0.0);
  gl_Position = way.w == ${MAT.glass} ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(dot(p, sunX) / reach, dot(p, sunY) / reach, -dot(p, sun) / 12.0, 1.0);
}`;
const VIEW_VERT = `${CORNER}
uniform int panes;
void main() {
  read(); facing = turned;
  vec3 p = world - centre; float half_ = ${(SIZE / 2).toFixed(1)};
  gl_Position = (way.w == ${MAT.glass}) != (panes == 1) ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(p.x * scale / half_, -dot(p, up) * scale / half_, -dot(p, eye) / 12.0, 1.0);
}`;
const UNDER_VERT = `${CORNER}
void main() { read(); facing = turned; gl_PointSize = 1.0; gl_Position = vec4(world.x / 3.2, world.z / 3.2, clamp((world.y + 1.0) / 5.0 - 1.0, -1.0, 1.0), 1.0); }`;
const BLANK = `${HEAD}
in vec3 facing; flat in uvec2 tag; void main() {}`;
const SOLID = `${HEAD}
in vec3 facing; flat in uvec2 tag; layout(location = 0) out vec4 way; layout(location = 1) out uvec4 what;
void main() { way = vec4(facing * 0.5 + 0.5, 1.0); what = uvec4(tag, 0u, 0u); }`;
const PANES = `${HEAD}
in vec3 facing; flat in uvec2 tag; layout(location = 0) out vec4 way;
void main() { way = vec4(facing * 0.5 + 0.5, 1.0); }`;
const SHEET = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }`;
const SHADE = `
uniform sampler2D sunNow, sunStill;
float far(float z) { return (0.5 - z) * 24.0; } // depth buffer back to metres, large is near
float block(ivec2 q) { return max(far(texelFetch(sunNow, q, 0).r), texelFetch(sunStill, q, 0).r); }
vec2 sunSpot(vec3 p) { p.y -= 2.1; return (vec2(dot(p, sunX), dot(p, sunY)) + reach) * sunScale; }
float soft(vec3 p, float bias) {
  vec2 q = sunSpot(p) - 0.5; ivec2 i = ivec2(floor(q)); vec2 f = q - floor(q);
  if (i.x < 0 || i.y < 0 || i.x >= ${SUN - 1} || i.y >= ${SUN - 1}) return 1.0;
  float d = dot(p - vec3(0.0, 2.1, 0.0), sun) + bias;
  return (block(i) > d ? 0.0 : (1.0 - f.x) * (1.0 - f.y)) + (block(i + ivec2(1, 0)) > d ? 0.0 : f.x * (1.0 - f.y)) + (block(i + ivec2(0, 1)) > d ? 0.0 : (1.0 - f.x) * f.y) + (block(i + ivec2(1, 1)) > d ? 0.0 : f.x * f.y);
}
bool shaded(vec3 p, float bias) {
  ivec2 i = ivec2(sunSpot(p)); if (i.x < 0 || i.y < 0 || i.x >= ${SUN} || i.y >= ${SUN}) return false;
  return block(i) > dot(p - vec3(0.0, 2.1, 0.0), sun) + bias;
}
float mirror(vec3 r) {
  if (r.y > 0.1) return (r.y > 0.75 ? 0.56 : 1.0 - (r.y - 0.1) * 0.66) * 0.86 + max(0.0, 1.0 - abs(r.y - 0.52) * 5.0) * max(0.0, r.z * 0.55 - r.x * 0.7) * 0.6;
  float a = atan(r.x, r.z), hedge = 0.08 + 0.035 * sin(a * 9.0) + 0.025 * sin(a * 23.0);
  if (r.y > hedge - 0.02) return 0.86;
  if (r.y > -0.1) return 0.07 + max(0.0, -0.02 - r.y) * 1.2;
  return r.y > -0.55 ? 0.44 + (r.y + 0.1) * 0.2 : 0.3;
}
vec3 spot(vec2 px, float size, float s, float d) { vec2 a = vec2(px.x - size * 0.5, size * 0.5 - px.y) / s; return centre + vec3(a.x, 0.0, 0.0) + a.y * up + d * eye; }
`;
const RING = Array.from({ length: 12 }, (_, i) => { const a = i * 2.39996, r = 2.2 + i * 1.35; return `ivec2(${Math.round(Math.cos(a) * r)}, ${Math.round(Math.sin(a) * r)})`; });
const TONE = `${HEAD}${SHADE}
uniform sampler2D ways, depth; uniform usampler2D whats; uniform int kind[48]; uniform float lamps, eyes;
out vec4 tone;
const ivec2 RING[12] = ivec2[12](${RING.join(', ')});
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy); int m = int(texelFetch(whats, o, 0).r);
  if (m == 0) discard;
  int k = kind[m - 1]; float d = far(texelFetch(depth, o, 0).r); vec3 n = texelFetch(ways, o, 0).xyz * 2.0 - 1.0;
  if (k == ${KINDS.glow}) { tone = vec4(m - 1 == ${MAT.eye} ? 0.32 + 0.4 * eyes + (n.y > 0.4 ? 0.12 : 0.0) : 0.3 + 0.68 * lamps, 1.0, 0.0, 1.0); return; }
  n = normalize(n + vec3(0.0, 1e-5, 0.0));
  vec3 p = spot(vec2(o) + 0.5, ${SIZE}.0, scale, d);
  float light = dot(n, sun); light = light > 0.0 ? light * soft(p + n * 0.03, 0.022 + 0.03 * (1.0 - light)) : 0.0;
  float shut = 0.0;
  for (int i = 0; i < 12; i++) {
    ivec2 q = o + RING[i]; if (q.x < 0 || q.y < 0 || q.x >= ${SIZE} || q.y >= ${SIZE}) continue;
    float g = far(texelFetch(depth, q, 0).r) - d;
    if (g > 0.03 && g < 0.9) shut += g < 0.12 ? g * 8.3 : 1.0 - (g - 0.12) * 0.7;
  }
  float open = 1.0 - min(0.82, shut * 0.088), vn = max(0.0, dot(n, eye));
  float t = (0.17 + 0.13 * n.y + 0.1 * n.z + (n.y < 0.0 ? -n.y * max(0.0, 0.16 - p.y * 0.06) : 0.0)) * open + light * 0.7;
  if (k > 0) {
    vec3 r = 2.0 * vn * n - eye; float hot = dot(r, sun), env = mirror(r) * (0.35 + 0.65 * open), rim = 1.0 - vn;
    if (k == 2) t = env * 0.88 + light * 0.16 - 0.02; else if (k == 1) t = t * 0.66 + env * 0.32; else t = t * 0.9 + env * (0.13 + 0.5 * rim * rim * rim) - 0.045;
    if (light > 0.0) t += k == 3 ? (hot > 0.985 ? 0.75 : hot > 0.93 ? (hot - 0.93) * 4.2 : 0.0) : hot > 0.95 ? 0.4 : hot > 0.86 ? (hot - 0.86) * 1.6 : 0.0;
  }
  tone = vec4(clamp(t, 0.0, 1.0), light > 0.03 ? 1.0 : 0.0, 0.0, 1.0);
}`;
const HANG = `${HEAD}
uniform sampler2D depth; out vec4 dim;
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy); float s = 0.0;
  for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++) { ivec2 q = o + ivec2(a, b); if (q.x >= 0 && q.y >= 0 && q.x < ${UNDER} && q.y < ${UNDER}) s += max(0.0, 1.0 - (texelFetch(depth, q, 0).r * 10.0 - 1.0) / 0.55); }
  dim = vec4(s / 25.0, 0.0, 0.0, 1.0);
}`;
const ART = `${HEAD}${SHADE}
uniform sampler2D ways, depth, tones, paneWays, paneDepth, rungs, hang, yardInk, yardNear, backs, fronts; uniform usampler2D whats, yardFlag;
uniform int kind[48]; uniform float yardScale; uniform vec3 paper;
out vec4 art;
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
ivec2 keep(ivec2 q) { return clamp(q, ivec2(0), ivec2(${SIZE - 1})); }
float nearAt(ivec2 q) { return far(texelFetch(depth, q, 0).r); }
uvec2 whatAt(ivec2 q) { return texelFetch(whats, q, 0).rg; }
vec3 wayAt(ivec2 q) { return texelFetch(ways, q, 0).xyz * 2.0 - 1.0; }
bool pane(ivec2 q) { return texelFetch(paneDepth, q, 0).r < 1.0; }
vec4 garden(ivec2 c) {
  vec4 b = texelFetch(backs, c, 0); if (b.a > 0.0) return b;
  uint f = texelFetch(yardFlag, c, 0).r; if ((f & 8u) == 0u) return vec4(0.0);
  vec3 p = spot(vec2(c) + 0.5, ${YARD}.0, yardScale, texelFetch(yardNear, c, 0).r);
  vec4 col = texelFetch(yardInk, c, 0); // three pictures in one sheet: lit, in shadow, right under the car
  if ((f & 1u) != 0u && shaded(p, 0.07)) col = texelFetch(yardInk, c + ivec2(0, ${YARD}), 0);
  if ((f & 2u) != 0u) { ivec2 q = ivec2(floor((p.xz + 3.2) * ${UNDER}.0 / 6.4)); if (q.x >= 0 && q.y >= 0 && q.x < ${UNDER} && q.y < ${UNDER} && texelFetch(hang, q, 0).r > 0.34) col = texelFetch(yardInk, c + ivec2(0, ${YARD * 2}), 0); }
  return vec4(col.rgb, 1.0);
}
void main() {
  ivec2 o = ivec2(gl_FragCoord.xy), c = o / ${TIMES}; vec4 top = texelFetch(fronts, o, 0);
  if (top.a > 0.0) { art = vec4(top.rgb, 1.0); return; }
  uvec2 w = whatAt(o); int m = int(w.r); bool any = pane(o);
  float front = (texelFetch(yardFlag, c, 0).r & 4u) != 0u ? texelFetch(yardNear, c, 0).r : -1e9, d = nearAt(o); bool seen = false; vec4 col = vec4(0.0);
  if (m > 0 && d > front) {
    seen = true; int k = kind[m - 1]; vec2 v = texelFetch(tones, o, 0).rg; float t = v.r;
    ivec2 L = keep(o - ivec2(1, 0)), R = keep(o + ivec2(1, 0)), U = keep(o - ivec2(0, 1)), D = keep(o + ivec2(0, 1));
    if (k != ${KINDS.glow}) {
      uvec2 l = whatAt(L), r = whatAt(R), u = whatAt(U), b = whatAt(D);
      if (l.r == 0u || r.r == 0u || u.r == 0u || b.r == 0u) t = v.g > 0.5 && (u.r == 0u || l.r == 0u) ? t * 0.72 : min(t * 0.4, 0.16);
      else {
        float g = max(max(nearAt(L), nearAt(R)), max(nearAt(U), nearAt(D))) - d;
        if (g > 0.1) t *= 0.5; else if (g > 0.03) t *= 0.72;
        else if (l.g != w.g || u.g != w.g) t *= 0.74;
        else { vec3 n = wayAt(o); if (b.g == w.g && n.y - wayAt(D).y > 0.3) t += 0.13; else if (l.g == w.g && wayAt(L).x - n.x < -0.3) t += 0.08; }
      }
    }
    float s = floor(t * ${FINE - 1}.0 + 0.5 + ((BAYER[(o.y & 3) * 4 + (o.x & 3)] + 0.5) / 16.0 - 0.5) * (k == 2 || k == ${KINDS.glow} ? 0.25 : 0.55));
    col = vec4(texelFetch(rungs, ivec2(int(clamp(s, 0.0, ${FINE - 1}.0)), m - 1), 0).rgb, 1.0);
  }
  if (!seen) col = garden(c);
  if (any) {
    float g = far(texelFetch(paneDepth, o, 0).r);
    if (g > front && (m == 0 || g > d)) {
      vec3 n = normalize(texelFetch(paneWays, o, 0).xyz * 2.0 - 1.0); float vn = max(0.0, dot(n, eye)); vec3 r = 2.0 * vn * n - eye;
      float env = mirror(r) * (r.y > 0.02 ? 1.0 : 0.35) * (0.16 + 0.75 * pow(1.0 - vn, 3.0)) + (dot(r, sun) > 0.975 ? 0.6 : 0.0), k = floor(min(1.0, env) * 10.0 + 0.5) / 10.0;
      float edge = !pane(keep(o - ivec2(1, 0))) || !pane(keep(o - ivec2(0, 1))) ? 0.7 : 1.0; vec3 back = mix(paper, col.rgb, col.a) * 255.0;
      col = vec4(min(vec3(255.0), back * 0.62 * edge * vec3(0.86, 0.96, 1.0) + k * vec3(225.0, 238.0, 236.0) + vec3(5.0, 10.0, 15.0)) / 255.0, 1.0);
    }
  }
  art = col;
}`;
// Blow the picture up to any size. Art pixels stay square and hard; only the last hair of an edge is blended.
const SHOW = `${HEAD}
uniform sampler2D art; uniform vec2 room; out vec4 screen;
void main() {
  vec2 p = vec2(gl_FragCoord.x, room.y - gl_FragCoord.y) / room * ${SIZE}.0, k = max(vec2(1.0), room / ${SIZE}.0), seam = floor(p + 0.5);
  screen = texture(art, (seam + clamp((p - seam) * k, -0.5, 0.5)) / ${SIZE}.0);
}`;

export class Card {
  /** Throws when the browser has no WebGL 2; the page then falls back to Stage.paint(). */
  constructor(canvas) {
    const g = (this.g = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' }));
    if (!g) throw new Error('no WebGL 2');
    this.canvas = canvas; this.loaded = new Map();
    const program = (vert, frag) => {
      const p = g.createProgram(), parts = [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]].map(([type, text]) => { const s = g.createShader(type); g.shaderSource(s, text); g.compileShader(s); g.attachShader(p, s); return s; });
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(parts.map((s) => g.getShaderInfoLog(s)).join('\n') + g.getProgramInfoLog(p));
      const where = new Map();
      return { p, u: (n) => { if (!where.has(n)) where.set(n, g.getUniformLocation(p, n)); return where.get(n); } };
    };
    this.pass = { sun: program(SUN_VERT, BLANK), under: program(UNDER_VERT, BLANK), solid: program(VIEW_VERT, SOLID), panes: program(VIEW_VERT, PANES), tone: program(SHEET, TONE), hang: program(SHEET, HANG), art: program(SHEET, ART), show: program(SHEET, SHOW) };
    const depth = (n) => this.sheet(n, n, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT);
    const t = (this.t = {
      sunNow: depth(SUN), under: depth(UNDER), depth: depth(SIZE), paneDepth: depth(SIZE),
      ways: this.sheet(SIZE, SIZE, g.RGB10_A2, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV), paneWays: this.sheet(SIZE, SIZE, g.RGB10_A2, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV),
      whats: this.sheet(SIZE, SIZE, g.RG8UI, g.RG_INTEGER, g.UNSIGNED_BYTE), tones: this.sheet(SIZE, SIZE, g.RG8, g.RG, g.UNSIGNED_BYTE), hang: this.sheet(UNDER, UNDER, g.R8, g.RED, g.UNSIGNED_BYTE),
      art: this.sheet(SIZE, SIZE, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, null, g.LINEAR),
      backs: this.sheet(YARD, YARD, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE), fronts: this.sheet(SIZE, SIZE, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE),
    });
    const target = (colours, deep) => {
      const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
      colours.forEach((c, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, c, 0));
      if (deep) g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, deep, 0);
      g.drawBuffers(colours.length ? colours.map((_, i) => g.COLOR_ATTACHMENT0 + i) : [g.NONE]);
      if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('this graphics card cannot hold the picture');
      return f;
    };
    this.f = { sun: target([], t.sunNow), under: target([], t.under), solid: target([t.ways, t.whats], t.depth), panes: target([t.paneWays], t.paneDepth), tone: target([t.tones]), hang: target([t.hang]), art: target([t.art]) };
    this.bare = g.createVertexArray();
    // Dust, steam and sparks are few and simple: they are drawn by the same code as in the films and laid on top.
    this.back = new Uint32Array(YARD * YARD); this.front = new Uint32Array(SIZE * SIZE); this.used = [true, true];
  }
  sheet(w, h, inner, format, type, data = null, filter) {
    const { g } = this, t = g.createTexture(); filter ??= g.NEAREST;
    g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage2D(g.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, filter], [g.TEXTURE_MAG_FILTER, filter], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    return t;
  }
  /** Send a car to the card once. A mesh used twice, like a wheel, simply gets two seats. */
  load(stage) {
    if (this.loaded.has(stage)) return this.loaded.get(stage);
    const { g } = this, { bot, yard, ladder } = stage, { still } = yard, seats = new Map(), jobs = []; let count = 0, corners = 0, tris = 0;
    const seat = (mesh, n = 1) => { const m = inked(settle(mesh)), src = settle(mesh); for (let i = 0; i < n; i++) { if (!seats.has(mesh)) seats.set(mesh, []); seats.get(mesh).push(count); jobs.push([src, m, count++]); corners += m.from.length; tris += m.idx.length; } };
    for (const p of bot.list) seat(p.mesh);
    for (const b of Object.values(bot.bones)) seat(b.mesh, b === bot.bones.spine ? 2 : 1);
    seat(bot.link, LINKS);
    const data = new ArrayBuffer(corners * 12), S = new Int16Array(data), B = new Int8Array(data), idx = new Uint32Array(tris), q = (v) => Math.max(-127, Math.min(127, Math.round(v * 127))); let v0 = 0, t0 = 0;
    for (const [src, m, n] of jobs) {
      m.from.forEach((v, i) => { const s = (v0 + i) * 6, b = (v0 + i) * 12; for (let k = 0; k < 3; k++) { S[s + k] = Math.round(src.pos[v * 3 + k] * 8192); B[b + 8 + k] = q(src.nor[v * 3 + k]); } S[s + 3] = n; B[b + 11] = m.ink[i]; });
      for (let i = 0; i < m.idx.length; i++) idx[t0 + i] = m.idx[i] + v0;
      v0 += m.from.length; t0 += m.idx.length;
    }
    const vao = g.createVertexArray(); g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, S, g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, idx, g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribIPointer(0, 4, g.SHORT, 12, 0);
    g.enableVertexAttribArray(1); g.vertexAttribIPointer(1, 4, g.BYTE, 12, 8);
    g.bindVertexArray(null);
    // Garden, one byte of facts per pixel: 1 in the sun, 2 floor, 4 a thing that can stand in front, 8 not paper.
    const n = YARD * YARD, flag = new Uint8Array(n), near = new Float32Array(n), ink = new Uint32Array(n * 3);
    [still.out, still.shade, still.dim].forEach((a, i) => ink.set(a, n * i));
    for (const o of still.sun) flag[o] |= 1; for (const o of still.spots) flag[o] |= 2;
    for (let o = 0; o < n; o++) { if (still.prop[o]) flag[o] |= 4; if (still.near[o] > -1e8) flag[o] |= 8; near[o] = Math.max(-1e6, still.near[o]); }
    const kind = new Int32Array(48); ladder.kind.forEach((k, i) => (kind[i] = k));
    const rows = ladder.fine.length / FINE, table = new Float32Array(count * 12), me = {
      vao, tris, corners, count, seats, kind, table, seatSheet: this.sheet(3, count, g.RGBA32F, g.RGBA, g.FLOAT, table),
      yardInk: this.sheet(YARD, YARD * 3, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(ink.buffer)), yardNear: this.sheet(YARD, YARD, g.R32F, g.RED, g.FLOAT, near), yardFlag: this.sheet(YARD, YARD, g.R8UI, g.RED_INTEGER, g.UNSIGNED_BYTE, flag),
      sunStill: this.sheet(SUN, SUN, g.R32F, g.RED, g.FLOAT, still.dark.map((v) => Math.max(-1e6, v))), rungs: this.sheet(FINE, rows, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(ladder.fine.buffer)),
    };
    this.loaded.set(stage, me);
    return me;
  }
  /** Start a pass: where it paints, with which program, reading which sheets. */
  begin(name, size, sheets = {}) {
    const { g, pass, f, yard } = this, { p, u } = pass[name];
    g.bindFramebuffer(g.FRAMEBUFFER, f[name] ?? null); g.viewport(0, 0, size, size); g.useProgram(p);
    let i = 0; for (const [k, t] of Object.entries(sheets)) { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u(k), i++); }
    g.uniform3fv(u('centre'), yard.centre); g.uniform3fv(u('up'), yard.up); g.uniform3fv(u('eye'), yard.eye); g.uniform3fv(u('sun'), yard.light); g.uniform3fv(u('sunX'), yard.lx); g.uniform3fv(u('sunY'), yard.ly);
    g.uniform1f(u('scale'), yard.scale * TIMES); g.uniform1f(u('reach'), yard.reach); g.uniform1f(u('sunScale'), yard.sk);
    return u;
  }
  /** Paint one moment. `paper` is the page's own colour, seen through windows; the picture's paper stays clear. */
  paint(stage, m, paper = [0.937, 0.902, 0.839]) {
    const { g, t } = this, me = this.load(stage), yard = (this.yard = stage.yard), s = stage.scene(m), { table, seats } = me, next = new Map();
    for (let i = 0; i < me.count; i++) table.set(GONE, i * 12);
    for (const d of s.draws) { const k = next.get(d.mesh) ?? 0, n = seats.get(d.mesh)[k]; next.set(d.mesh, k + 1); if (n !== undefined) table.set(d.M, n * 12); }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, me.seatSheet); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 3, me.count, g.RGBA, g.FLOAT, table);
    this.lay(stage, s, m);

    const corners = { seats: me.seatSheet }, solid = () => g.drawElements(g.TRIANGLES, me.tris, g.UNSIGNED_INT, 0), sheet = () => g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindVertexArray(me.vao); g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.depthMask(true); g.disable(g.BLEND); g.enable(g.CULL_FACE); g.cullFace(g.BACK);
    const none = [0, 0, 0, 0], deep = () => g.clearBufferfv(g.DEPTH, 0, [1]);
    this.begin('sun', SUN, corners); g.frontFace(g.CCW); deep(); solid();
    let u = this.begin('solid', SIZE, corners); g.frontFace(g.CW); g.uniform1i(u('panes'), 0); g.clearBufferfv(g.COLOR, 0, none); g.clearBufferuiv(g.COLOR, 1, none); deep(); solid();
    u = this.begin('panes', SIZE, corners); g.uniform1i(u('panes'), 1); g.clearBufferfv(g.COLOR, 0, none); deep(); solid();
    this.begin('under', UNDER, corners); deep(); g.drawArrays(g.POINTS, 0, me.corners);

    g.bindVertexArray(this.bare); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE);
    this.begin('hang', UNDER, { depth: t.under }); sheet();
    u = this.begin('tone', SIZE, { sunNow: t.sunNow, sunStill: me.sunStill, ways: t.ways, depth: t.depth, whats: t.whats }); g.uniform1iv(u('kind'), me.kind); g.uniform1f(u('lamps'), s.lamps); g.uniform1f(u('eyes'), s.eyes); sheet();
    u = this.begin('art', SIZE, { sunNow: t.sunNow, sunStill: me.sunStill, ways: t.ways, depth: t.depth, whats: t.whats, tones: t.tones, paneWays: t.paneWays, paneDepth: t.paneDepth, rungs: me.rungs, hang: t.hang, yardInk: me.yardInk, yardNear: me.yardNear, yardFlag: me.yardFlag, backs: t.backs, fronts: t.fronts });
    g.uniform1iv(u('kind'), me.kind); g.uniform1f(u('yardScale'), yard.scale); g.uniform3fv(u('paper'), paper); sheet();
    u = this.begin('show', this.canvas.width, { art: t.art }); g.uniform2f(u('room'), this.canvas.width, this.canvas.height); sheet();
  }
  /** Bring the two loose sheets up to date, and only when there is something on them. */
  lay(stage, s, m) {
    const { g, t, back, front, used } = this, { yard } = stage, view = (k, out) => ({ w: YARD * k, h: YARD * k, scale: yard.scale * k, out, project: (p) => { const q = yard.project(p); return [q[0] * k, q[1] * k, q[2]]; } });
    const send = (tex, n, a) => { g.bindTexture(g.TEXTURE_2D, tex); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, n, n, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(a.buffer)); };
    const far = !!stage.car.setting.petals || s.puffs.length > 0, near = s.puffs.length + s.fog.length + s.sparks.length > 0;
    if (far || used[0]) { back.fill(0); if (far) stage.behind(view(1, back), s, m); send(t.backs, YARD, back); }
    if (near || used[1]) { front.fill(0); if (near) stage.before(view(1, back), view(TIMES, front), s); send(t.fronts, SIZE, front); }
    this.used = [far, near];
  }
}
