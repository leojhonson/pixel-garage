#!/usr/bin/env node
// Put the whole toy into one file, index.html, that opens anywhere and loads nothing but its fonts.
// Three kinds of freight go in: the code, the finished cars (see pack.js) and the sound of every act.
//   node scripts/build-page.mjs          builds what is missing, reuses the rest from .cache
//   node scripts/build-page.mjs --fresh  builds everything again
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { deflateRawSync } from 'node:zlib';
import { CARS } from '../cars/index.js';
import { assemble } from '../engine/coachwork.js';
import { MOVES } from '../engine/moves.js';
import { pack, unpack } from '../engine/pack.js';
import { SIZE, Stage, TIME } from '../engine/stage.js';
import { actSound, wav } from '../engine/synth.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cache = resolve(root, '.cache');

/** One car's freight: the packed model, three sounds, the parked still, a thumbnail and four portraits. */
function freight(car) {
  const box = pack(assemble(car)), stage = new Stage(car, car.bot, unpack(box)), save = (n, d) => writeFileSync(resolve(cache, n), d);
  const mp3 = (name, move, part) => save(`sound-${name}`, execFileSync('ffmpeg', ['-v', 'error', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', '-f', 'mp3', '-'], { input: wav(actSound(stage, move, part)), maxBuffer: 1 << 26 }));
  if (process.env.PICTURES !== 'only') {
  save(`cargo-${car.id}`, deflateRawSync(box, { level: 9 }));
  for (const [part, name] of [['open', `${car.id}-open`], ['home', `${car.id}-home`]]) mp3(name, car.move, part);
  for (const m of Object.keys(MOVES)) if (car === (CARS.find((c) => c.move === m) ?? CARS[0])) mp3(m, m, 'move'); // recorded by the car whose film it is, or by the first
  }
  // Pictures: the garden's paper, or everything but the subject, becomes clear.
  const picture = (m, wide, frame) => {
    const { yard, hero } = stage, full = stage.paint({ sparks: [], puffs: [], steam: [], heading: 0, ride: 0, time: 0, stance: null, ...m });
    let src = full.map((v) => (v === stage.ladder.paper ? 0 : v)), box = [0, 0, SIZE, SIZE];
    if (frame) {
      const s = yard.still;
      yard.still = { ...s, near: new Float32Array(s.near.length).fill(-1e9), prop: new Uint8Array(s.prop.length) };
      src = hero.shade(stage.ladder, new Uint32Array(SIZE * SIZE)).slice(); yard.still = s;
      let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0; src.forEach((v, o) => { if (v) { const x = o % SIZE, y = (o / SIZE) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
      box = frame(x0 - 4, y0 - 4, x1 - x0 + 9, y1 - y0 + 9);
    }
    const [x, y, w, h] = box.map(Math.round), out = new Uint32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < SIZE && y + j >= 0 && y + j < SIZE) out[j * w + i] = src[(y + j) * SIZE + x + i];
    return execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-frames:v', '1', ...(w > wide ? ['-vf', `premultiply=inplace=1,scale=${wide}:-1:flags=area,unpremultiply=inplace=1`] : []), '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', '-f', 'webp', '-'], { input: Buffer.from(out.buffer) });
  };
  const parked = { t: 0, lamps: 0.12 };
  if (car === CARS[0]) save('still', picture(parked, SIZE));
  save(`thumb-${car.id}`, picture(parked, 260, (x, y, w, h) => [x, y, w, h]));
  if (car.id === 'rosso') for (const at of STEPS) save(`step-${at}`, picture(stage.moment('shift', at * TIME.shift, null, 0), 460, () => [38, 34, 460, 460]));
  for (const move of Object.keys(MOVES)) { const at = PORTRAIT[move] ?? { t: MOVES[move].length / 2 }, r = MOVES[move].at(stage.bot.rest, at.t); save(`pose-${car.id}-${move}`, picture({ t: 1, lamps: 1, stance: r.stance, heading: r.heading ?? 0 }, 200, (x, y, w) => { const side = Math.max(270, Math.min(330, w)); return [x + w / 2 - side / 2 + (at.aside ?? 0), y, side, side]; })); }
}
/** The moments of the change that the page explains, as shares of it. */
const STEPS = [0.03, 0.17, 0.3, 0.42, 0.62, 0.78, 1];
/** The moment of each move that says it best, in seconds, and which way to slide the frame to keep the hand in it. */
const PORTRAIT = { hi: { t: 1.55 }, love: { t: 2.6 }, dance: { t: 2.25 }, salute: { t: 2.0 } };

/** Modules stay readable: each becomes a small function that returns what the file exports. */
function bundle(entry) {
  const done = new Map(), parts = [];
  const add = (file) => {
    if (done.has(file)) return done.get(file);
    let code = readFileSync(file, 'utf8');
    const id = 'm' + done.size, out = [];
    done.set(file, id);
    const need = (from) => add(resolve(dirname(file), from));
    code = code.replace(/^import \* as (\w+) from '([^']+)';$/gm, (_, a, f) => `const ${a} = ${need(f)};`)
      .replace(/^import \{([^}]+)\} from '([^']+)';$/gm, (_, a, f) => `const {${a.replace(/ as /g, ': ')}} = ${need(f)};`)
      .replace(/^import (\w+) from '([^']+)';$/gm, (_, a, f) => `const ${a} = ${need(f)}.default;`)
      .replace(/^export \{([^}]+)\} from '([^']+)';$/gm, (_, a, f) => { const from = need(f); out.push(...a.split(',').map((s) => { const [x, y = x] = s.trim().split(' as '); return `${y}: ${from}.${x}`; })); return ''; })
      .replace(/^export default /gm, () => (out.push('default: main'), 'const main = '))
      .replace(/^export \{([^}]+)\};$/gm, (_, a) => (out.push(...a.split(',').map((s) => s.trim().split(' as ').reverse().join(': '))), ''))
      .replace(/^export ((?:const|class|function\*?) (\w+))/gm, (_, a, n) => (out.push(n), a));
    if (/^(import|export) /m.test(code)) throw new Error(`cannot bundle ${file}`);
    parts.push(`// ${file.slice(root.length + 1)}\nconst ${id} = (() => {\n${code.trim()}\nreturn { ${out.join(', ')} };\n})();`);
    return id;
  };
  add(entry);
  return parts;
}

if (!isMainThread) freight(CARS.find((c) => c.id === workerData));
else {
  mkdirSync(cache, { recursive: true });
  const fresh = process.argv.includes('--fresh'), todo = CARS.filter((c) => fresh || !existsSync(resolve(cache, `pose-${c.id}-salute`)));
  if (todo.length && spawnSync('ffmpeg', ['-version']).error) throw new Error('ffmpeg is needed for the sound and the stills');
  await Promise.all(todo.map((c) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: c.id }).on('error', no).on('exit', ok))));
  const load = (n) => readFileSync(resolve(cache, n)), webp = (n) => `data:image/webp;base64,${load(n).toString('base64')}`, words = { hi: 'Hi', love: 'Love', dance: 'Dance', salute: 'Salute' }, word = (m) => words[m] ?? m[0].toUpperCase() + m.slice(1);
  const parts = bundle(resolve(root, 'page/app.js')), repo = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).repository;
  const cargo = [...CARS.flatMap((c) => [`cargo-${c.id}`, `sound-${c.id}-open`, `sound-${c.id}-home`]), ...Object.keys(MOVES).map((m) => `sound-${m}`)];
  const fill = {
    CARS: CARS.map((c, i) => `<button id="car-${c.id}" type="button" aria-pressed="${!i}"><img alt="" src="${webp(`thumb-${c.id}`)}">${c.name}</button>`).join('\n'),
    MOVES: Object.keys(MOVES).map((m) => `<button id="${m}" type="button" aria-pressed="false" data-word="${word(m)}"><img alt="" src="${webp(`pose-${CARS[0].id}-${m}`)}">${word(m)}</button>`).join('\n'),
    POSES: CARS.flatMap((c) => Object.keys(MOVES).map((m) => `<img id="pose-${c.id}-${m}" alt="" src="${webp(`pose-${c.id}-${m}`)}">`)).join('\n'),
    CARGO: cargo.map((n) => `<script type="text/plain" id="${n}">${load(n).toString('base64')}</script>`).join('\n'),
    STILL: webp('still'), REPO: repo, SCRIPT: parts.join('\n').replace(/<\/script/gi, '<\\/script'),
  };
  const html = readFileSync(resolve(root, 'page/template.html'), 'utf8').replace(/<!--STEP ([\d.]+)-->/g, (_, at) => webp(`step-${at}`)).replace(/<!--([A-Z]+)-->/g, (_, k) => fill[k]);
  writeFileSync(resolve(root, 'index.html'), html);
  console.log(`index.html  ${(html.length / 1048576).toFixed(1)} MB, ${parts.length} modules, links to ${repo}`);
}
