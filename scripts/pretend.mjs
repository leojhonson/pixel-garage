// A pretend browser, just big enough to run index.html without one: elements, a clock we turn by hand,
// silent sound, and a graphics card that nods at everything (or, given `gl`, whatever you want to record).
import { readFileSync } from 'node:fs';

export function open(file, { width = 540, dpr = 2, gl = null, webgl = true } = {}) {
  const html = readFileSync(file, 'utf8'), at = html.lastIndexOf('<script>'), script = html.slice(at + 8, html.lastIndexOf('</script>'));
  const css = Object.fromEntries([...html.matchAll(/:root(?:\[data-car=(\w+)\])?\{[^}]*?--field:(#\w{6})/g)].map((m) => [m[1] ?? 'verde', m[2]]));
  let clock = 0, frame = null; const timers = [], els = new Map(), heard = [], drawn = { gpu: 0, cpu: 0 }, wins = {}, docs = {}, meta = { content: '' };
  const nod = new Proxy({}, { get: (_, n) => (typeof n !== 'string' ? undefined : /^[A-Z0-9_]+$/.test(n) ? 1 : /^(getProgramParameter|checkFramebufferStatus)$/.test(n) ? () => 1 : n === 'drawElements' ? () => { drawn.gpu++; } : () => ({})) }), card = gl ?? nod;
  const make = (name) => {
    const text = html.match(new RegExp(`id="${name}"[^>]*>([^<]*)<`))?.[1] ?? '', word = html.match(new RegExp(`id="${name}"[^>]*data-word="([^"]*)"`))?.[1], attrs = {};
    const e = { id: name, hidden: false, width: 540, height: 540, clientWidth: width, clientHeight: width, style: {}, dataset: { word }, src: '', value: 0, textContent: text, attrs, listeners: {}, setAttribute: (k, v) => (attrs[k] = v), addEventListener: (k, f) => (e.listeners[k] = f), setPointerCapture() {}, replaceWith: (n) => els.set(name, n), cloneNode: () => make(name) };
    e.getContext = (kind) => (kind === 'webgl2' ? (webgl ? card : null) : { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: (im) => { drawn.cpu++; e.last = im; } });
    e.querySelector = (q) => (e['_' + q] ??= make(name + ' ' + q));
    return e;
  };
  const get = (name) => { if (!html.includes(`id="${name}"`)) throw new Error('the page has no #' + name); if (!els.has(name)) els.set(name, make(name)); return els.get(name); };
  const rootEl = make('html'), document = { hidden: false, documentElement: rootEl, getElementById: get, querySelector: () => meta, addEventListener: (k, f) => (docs[k] = f) };
  class Watch { constructor(f) { this.f = f; } observe() {} }
  class AudioContext {
    get currentTime() { return clock / 1000; } resume() {} suspend() {} destination = {};
    createGain() { return { gain: { value: 1, setTargetAtTime() {} }, connect() {} }; }
    createBuffer(n, len, rate) { return { duration: len / rate, copyToChannel() {} }; }
    async decodeAudioData(b) { return { duration: b.byteLength / 16000, bytes: b.byteLength }; }
    createBufferSource() { return { playbackRate: { value: 1 }, connect() {}, start(_, late) { heard.push({ at: clock / 1000, late, bytes: this.buffer.bytes, tap: !this.buffer.bytes }); }, stop() {} }; }
  }
  const world = { document, window: { AudioContext, ResizeObserver: Watch, devicePixelRatio: dpr }, ResizeObserver: Watch, IntersectionObserver: Watch, performance: { now: () => clock }, requestAnimationFrame: (f) => (frame = f), setTimeout: (f, ms = 0) => timers.push([clock + ms, f]), matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ getPropertyValue: () => css[rootEl.dataset.car ?? 'verde'] }), addEventListener: (k, f) => (wins[k] = f), location: { hash: '' }, history: { replaceState() {} } };
  new Function(...Object.keys(world), `'use strict';${script}`)(...Object.values(world));
  const breath = () => new Promise((r) => setImmediate(r));
  return {
    $: get, heard, drawn, root: rootEl, wins, docs, world, now: () => clock / 1000,
    /** Let the page live for some seconds, a picture every `step` ms. */
    async run(secs, step = 50) { for (const end = clock + secs * 1000 - 1; clock < end;) { clock += step; for (let i = timers.length - 1; i >= 0; i--) if (timers[i][0] <= clock) timers.splice(i, 1)[0][1](); const f = frame; frame = null; f?.(clock); await breath(); } },
    /** Wait for real work (unzipping a car) while the pretend clock stands still. */
    async until(ok, ms = 20000) { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) throw new Error('waited too long'); await new Promise((r) => setTimeout(r, 10)); await this.run(0.02, 20); } },
  };
}
