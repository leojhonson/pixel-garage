// The playable page. Tap the car and it stands up; pick a move and it does it, then folds back by itself.
// Drag to turn it round, or pull the lever to work the change by hand.
import { CARS } from '../cars/index.js';
import { Card } from '../engine/card.js';
import { mix } from '../engine/math.js';
import { MOVES } from '../engine/moves.js';
import { unpack } from '../engine/pack.js';
import { RATE, streams } from '../engine/sound-kit.js';
import { lock, stuff } from '../engine/sound-machine.js';
import { SIZE, Stage, TIME } from '../engine/stage.js';

const $ = (id) => document.getElementById(id), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), START = 0.3; // the page skips the first quiet moment of a film
const stages = new Map(), names = Object.keys(MOVES), lever = $('lever');
let view = $('view'), painter = null, car = null, stage = null, phase = 'car', began = 0, move = null, next = null;
let hand = 0, goal = 0, spin = 0, whirl = 0, drag = null, seen = true, last = 0, away = 0;

// ---- Freight: cars and sounds travel inside this file, zipped ---------------
const bytes = (id) => Uint8Array.from(atob($(id).textContent.trim()), (c) => c.charCodeAt(0));
async function fetchStage(c) {
  if (!stages.has(c.id)) stages.set(c.id, (async () => {
    const flow = new Blob([bytes('cargo-' + c.id)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Stage(c, c.bot, unpack(new Uint8Array(await new Response(flow).arrayBuffer())));
  })());
  return stages.get(c.id);
}

// ---- Painters ---------------------------------------------------------------
/** The slow way, for browsers without WebGL 2: the films' own painter, straight onto a canvas. */
class Easel {
  constructor(canvas) { canvas.width = canvas.height = SIZE; this.c = canvas.getContext('2d'); this.image = this.c.createImageData(SIZE, SIZE); this.px = new Uint32Array(this.image.data.buffer); this.fixed = true; }
  load() {}
  paint(stage, m) { const o = stage.paint(m), clear = stage.ladder.paper; for (let i = 0; i < o.length; i++) this.px[i] = o[i] === clear ? 0 : o[i]; this.c.putImageData(this.image, 0, 0); }
}
function hire() {
  try { painter = new Card(view); } catch {
    // A canvas that has met WebGL cannot go back, so take a new one.
    const fresh = view.cloneNode(); view.replaceWith(fresh); view = fresh; painter = new Easel(view); wire();
  }
}

// ---- Sound --------------------------------------------------------------------
let audio = null, desk = null, mute = false, playing = [], ticks = null;
const clips = new Map();
function wakeSound() {
  const A = window.AudioContext ?? window.webkitAudioContext;
  if (!audio && A) { audio = new A(); desk = audio.createGain(); desk.connect(audio.destination); }
  audio?.resume?.();
}
const clip = (id) => { if (!clips.has(id)) clips.set(id, audio.decodeAudioData(bytes('sound-' + id).buffer)); return clips.get(id); };
/** Play a sound that belongs to a phase, caught up with the picture if it was not ready in time. */
async function play(id, from = 0) {
  if (!audio) return;
  const mine = { stop() { this.off = true; } }, start = began; playing.push(mine);
  try {
    const b = await clip(id), late = (performance.now() - start) / 1000 + from;
    if (mine.off || late > b.duration) return;
    const n = audio.createBufferSource(), g = audio.createGain();
    n.buffer = b; n.connect(g); g.connect(desk); n.start(0, late);
    mine.stop = () => { g.gain.setTargetAtTime(0, audio.currentTime, 0.05); n.stop(audio.currentTime + 0.4); };
  } catch { /* a page without sound still plays */ }
}
function hush() { for (const p of playing) p.stop(); playing = []; }
/** Under the lever every panel that lands gives its own small knock, worked out on the spot. */
function knock(part, back) {
  if (!audio || mute) return;
  const kind = stuff(part.name), key = kind + (part.size > 0.5);
  ticks ??= { made: new Map(), next: streams(5), at: 0 };
  if (audio.currentTime - ticks.at < 0.03) return;
  if (!ticks.made.has(key)) { const s = lock(kind, 0.4 + part.size * 0.5, part.size > 0.5 ? 0 : 1, ticks.next()), b = audio.createBuffer(1, s.length, RATE); b.copyToChannel(Float32Array.from(s), 0); ticks.made.set(key, b); }
  const n = audio.createBufferSource(), g = audio.createGain();
  ticks.at = audio.currentTime; n.buffer = ticks.made.get(key); n.playbackRate.value = back ? 0.92 : 1; g.gain.value = 0.12 + part.size * 0.25; n.connect(g); g.connect(desk); n.start();
}

// ---- What happens next ----------------------------------------------------------
const LENGTH = { wake: TIME.wake - START, shift: TIME.shift, back: TIME.back, rest: 0.95 };
function enter(p, now = performance.now()) {
  phase = p; began = now;
  if (p === 'wake') { hush(); play(car.id + '-open', START); }
  if (p === 'move') { hush(); play(move); }
  if (p === 'back') { hush(); play(car.id + '-home'); }
  say();
}
function advance(now) {
  const len = phase === 'move' ? MOVES[move].length : LENGTH[phase], due = began + len * 1000;
  if (len === undefined || now < due) return;
  const go = () => { move = next; next = null; enter('move', due); };
  if (phase === 'wake') enter('shift', due);
  else if (phase === 'shift') next ? go() : enter('stand', due);
  else if (phase === 'move') next ? go() : enter('back', due);
  else if (phase === 'back') enter('rest', due);
  else if (phase === 'rest') enter(next ? 'wake' : 'car', due);
}
function tap() {
  wakeSound();
  if (!stage) return;
  if (phase === 'car') enter('wake'); else if (phase === 'stand') enter('back');
}
function pick(m) {
  wakeSound();
  if (!stage) return;
  if (phase === 'stand') { move = m; enter('move'); return; }
  next = next === m ? null : m;
  if (phase === 'car') enter('wake'); else say();
}
const word = (m) => $(m).dataset.word;
function say() {
  const then = next ? ` ${word(next)} is next.` : '';
  $('status').textContent = { car: 'Tap the car, or pick a move. Drag to turn it.', wake: 'Starting up.', shift: 'Unfolding.', stand: 'Your turn: pick a move, or tap to fold it back.', move: `${move && word(move)}.`, back: 'Folding back.', rest: 'Folding back.', hand: 'You are working the change by hand.', settle: 'Letting it finish.' }[phase] + then;
  view.setAttribute('aria-label', phase === 'stand' ? `${car.name} as a robot. Fold it back into a car` : `${car.name}, a vintage-style car. Turn it into a robot`);
  for (const m of names) $(m).setAttribute('aria-pressed', String((phase === 'move' && move === m) || next === m));
  root.dataset.phase = phase;
}

async function choose(c) {
  hush();
  car = c; next = null; stage = null; phase = 'car'; spin = 0; whirl = 0; hand = 0; lever.value = 0;
  root.dataset.car = c.id;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--field').trim();
  $('name').textContent = c.name; $('about').textContent = c.about;
  for (const o of CARS) $('car-' + o.id).setAttribute('aria-pressed', String(o === c));
  for (const m of names) $(m).querySelector('img').src = $(`pose-${c.id}-${m}`).src;
  view.style.opacity = 0; say();
  const s = await fetchStage(c);
  if (car !== c) return;
  painter.load(s); stage = s; last = 0; draw.once = true;
  view.style.opacity = 1; $('still').hidden = true;
}

// ---- The picture ------------------------------------------------------------------
const paper = () => { const h = getComputedStyle(root).getPropertyValue('--field').trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
function draw(now) {
  requestAnimationFrame(draw);
  if (!stage || !seen) return;
  const step = Math.min(0.1, (now - (draw.at ?? now)) / 1000); draw.at = now;
  advance(now);
  const u = Math.max(0, now - began) / 1000, t = now / 1000;
  // Turned by hand it coasts on a little; when the show starts it comes round to face you again.
  if (!drag) { spin += whirl * step; whirl *= Math.exp(-3.5 * step); if (/wake|shift|move|back/.test(phase)) { whirl = 0; spin = ((((spin + 180) % 360) + 360) % 360) - 180; spin *= Math.exp(-3 * step); } }
  if (phase === 'settle') {
    slide(hand + Math.sign(goal - hand) * Math.min(Math.abs(goal - hand), step / (TIME.shift * 0.6)));
    if (hand === goal) { if (next && goal) { move = next; next = null; enter('move', now); } else enter(goal ? 'stand' : next ? 'wake' : 'car', now); }
  }
  // A parked car only has petals to show, so it is redrawn at a stroll.
  const idle = phase === 'car' && !drag && Math.abs(whirl) < 1;
  if (idle && !draw.once && now - last < (calm.matches ? 1000 : 60)) return;
  last = now; draw.once = false;
  const m = phase === 'car' || ((phase === 'hand' || phase === 'settle') && hand <= 0) ? stage.moment('rest', 9, null, t)
    : phase === 'wake' ? stage.moment('wake', u + START, null, t)
    : phase === 'hand' || phase === 'settle' ? stage.moment('shift', hand * TIME.shift, null, t) : stage.moment(phase, u, move, t);
  m.period = 14; m.spin = spin;
  if (!/hand|settle/.test(phase)) { hand = phase === 'shift' ? Math.min(1, u / TIME.shift) : phase === 'back' ? Math.max(0, 1 - u / TIME.back) : /stand|move/.test(phase) ? 1 : 0; lever.value = hand * 1000; }
  painter.paint(stage, m, paper());
}
/** Move the change to v and let every part that lands on the way be heard. */
function slide(v) {
  for (const p of stage.bot.list) if (!p.inside && !p.with) { const at = p.steps[p.steps.length - 1].to; if ((hand < at) !== (v < at)) knock(p, v < hand); }
  hand = v; lever.value = v * 1000;
}
function fit() {
  if (painter.fixed) return;
  const px = Math.round(Math.min(1620, view.clientWidth * (window.devicePixelRatio || 1)));
  if (px > 0 && px !== view.width) { view.width = view.height = px; draw.once = true; }
}

// ---- Hands on ------------------------------------------------------------------------
function wire() {
  view.onpointerdown = (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: e.timeStamp }; view.setPointerCapture?.(e.pointerId); wakeSound(); };
  view.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, k = 200 / view.clientWidth, dt = Math.max(8, e.timeStamp - drag.at) / 1000;
    drag.far += Math.abs(dx) + Math.abs(e.clientY - drag.y); if (drag.far > 8) { spin += dx * k; whirl = mix(whirl, (dx * k) / dt, 0.4); }
    drag.x = e.clientX; drag.y = e.clientY; drag.at = e.timeStamp;
  };
  view.onpointerup = (e) => { if (!drag) return; const d = drag; drag = null; if (d.far <= 8) { whirl = 0; tap(); } else if (e.timeStamp - d.at > 80) whirl = 0; };
  view.onpointercancel = () => { drag = null; };
  view.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); spin += e.key === 'ArrowLeft' ? -12 : 12; draw.once = true; }
  };
  if (window.ResizeObserver) new ResizeObserver(fit).observe(view);
}
lever.oninput = () => { wakeSound(); if (!stage) return; if (phase !== 'hand') { hush(); enter('hand'); } slide(lever.value / 1000); };
lever.onchange = () => { if (phase === 'hand') { goal = hand >= 0.5 ? 1 : 0; phase = 'settle'; say(); } };
for (const m of names) $(m).onclick = () => pick(m);
for (const c of CARS) $('car-' + c.id).onclick = () => { wakeSound(); if (c !== car) { choose(c); try { history.replaceState(null, '', '#' + c.id); } catch { /* not every frame allows it */ } } };
$('sound').onclick = () => { mute = !mute; wakeSound(); if (desk) desk.gain.setTargetAtTime(mute ? 0 : 1, audio.currentTime, 0.03); $('sound').setAttribute('aria-pressed', String(!mute)); $('sound').textContent = mute ? 'Sound off' : 'Sound on'; };
addEventListener('keydown', (e) => { if (e.target.closest?.('button, input, a') || e.ctrlKey || e.metaKey || e.altKey) return; const m = names[+e.key - 1]; if (m) pick(m); });
addEventListener('hashchange', () => { const c = CARS.find((o) => '#' + o.id === location.hash); if (c && c !== car) choose(c); });
// Hidden tab: stop the clock and the sound together, and take both up again where they stopped.
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = performance.now(); audio?.suspend?.(); } else if (away) { began += performance.now() - away; away = 0; audio?.resume?.(); } });
new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe($('stage'));

hire(); wire(); fit();
if (painter.fixed) root.dataset.slow = '';
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage = null; });
view.addEventListener('webglcontextrestored', () => { painter = new Card(view); stage = null; choose(car); });
choose(CARS.find((o) => '#' + o.id === location.hash) ?? CARS[0]).then(async () => { for (const c of CARS) { await new Promise((r) => setTimeout(r, 300)); await fetchStage(c); } });
requestAnimationFrame(draw);
