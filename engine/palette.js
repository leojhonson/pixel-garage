// Every surface owns a short ladder of colours, dark to light. Shade leans cool, light leans warm.
// Only glass mixes colours freely; everything else stays on these ladders, which holds the look together.

export const PAPER = '#efe6d6';
const LADDERS = {
  under: ['matte', '#12131c', '#1a1c28', '#242736', '#303546', '#404758', '#545d6d', '#717a86'],
  steel: ['metal', '#1b1e2c', '#2d3245', '#474e63', '#687182', '#8d97a2', '#b7bfc2', '#e4e6dd'],
  chrome: ['mirror', '#1d2136', '#39415c', '#64708a', '#96a5b6', '#c5d0d4', '#ebefe8', '#fffdf3'],
  rubber: ['matte', '#121119', '#1a1922', '#24232d', '#302f39', '#403f48', '#55545a', '#74716f'],
  glass: ['mirror', '#141c2b', '#1d2c3e', '#2c4456', '#456774', '#6d949a', '#a9c9c5', '#eef7ea'],
  tan: ['matte', '#3a1f24', '#5a2f2a', '#814633', '#a8633f', '#c78451', '#dfa76d', '#f2cd98'],
  cocoa: ['matte', '#1b151b', '#2a2024', '#3c2e2f', '#53403c', '#6d564c', '#8b7060', '#ad917c'],
  brass: ['metal', '#3b2321', '#663f27', '#94622d', '#c08a3a', '#dcb158', '#f1d589', '#fff4cd'],
  red: ['paint', '#3d0f22', '#661627', '#94202b', '#c23532', '#de5a42', '#f08b63', '#ffc79a'],
  amber: ['paint', '#5a2417', '#8c3a17', '#bd5a1a', '#e07f24', '#f3a53f', '#fcc970', '#fff0b8'],
  grille: ['matte', '#0d0e15', '#12131b', '#191a24', '#22242f', '#2d303c', '#3b3f4c', '#50545f'],
  ivory: ['matte', '#5b4a4c', '#867064', '#ab947d', '#c9b498', '#e0cfb1', '#f0e4c9', '#fdf7e4'],
  wood: ['matte', '#2d171b', '#4a2621', '#6b3a28', '#8c5230', '#ab6e3d', '#c78f57', '#e0b57d'],
  lamp: ['glow', '#7d8794', '#a5aeb2', '#c9cdc4', '#e6e2cd', '#fbefc4', '#fff8da', '#ffffff'],
  eye: ['glow', '#0f3a4a', '#176478', '#219bb0', '#3fd0db', '#83f0ec', '#c9fff4', '#ffffff'],
  leather: ['matte', '#2b0f1a', '#451622', '#64202a', '#853033', '#a5463f', '#c46a55', '#e2a083'],
  white: ['matte', '#5d6072', '#83879a', '#a9adb8', '#c8cac9', '#e0dfd6', '#f1eee2', '#fffdf4'],
  black: ['paint', '#0b0c14', '#11131d', '#191c28', '#252a38', '#39404f', '#5f6a78', '#b9c4c6'],
  gunmetal: ['metal', '#141723', '#1f2433', '#2f3647', '#454e60', '#626d7c', '#8b979f', '#c9d1cf'],
  bronze: ['metal', '#2a1a1c', '#472b25', '#6b4230', '#93603f', '#b98456', '#dcb07c', '#f8e3b5'],
  copper: ['metal', '#33161c', '#5a2624', '#873c2c', '#b45a3a', '#d6815a', '#efb18c', '#ffe2c8'],
  mirrorglass: ['mirror', '#2a3550', '#47587a', '#6b83a3', '#97b1c6', '#c4d8de', '#e8f1ec', '#ffffff'],
  hose: ['matte', '#1a1118', '#2b1a20', '#40262a', '#583634', '#744b43', '#946657', '#b98b76'],
  lens: ['mirror', '#5b6a80', '#7f92a4', '#a4b8c2', '#c6d5d6', '#e2eae3', '#f7f8ec', '#ffffff'],
  // Places
  stone: ['matte', '#54506a', '#77708a', '#9a8f98', '#b9aba2', '#d2c3ae', '#e4d6bd', '#f2e7cf'],
  mortar: ['matte', '#4a465e', '#625b6e', '#7d7277', '#998b82', '#b0a08d', '#c4b49c', '#d6c7ae'],
  moss: ['matte', '#2c3a43', '#3a5148', '#50694a', '#6d844e', '#8f9f58', '#b3b86c', '#d5d18d'],
  olive: ['matte', '#273a42', '#36524b', '#4c6d54', '#6b8a61', '#8ea574', '#b3c08f', '#d9dab4'],
  bark: ['matte', '#33283b', '#493a49', '#645053', '#836c61', '#a28a73', '#bea68a', '#d8c4a5'],
  clay: ['matte', '#4f2a36', '#74393a', '#9c4f40', '#bf6b4d', '#d88b63', '#e9ae84', '#f6d0aa'],
  lilac: ['matte', '#3a3163', '#54447f', '#735e9c', '#947cb6', '#b39dcc', '#d0bfde', '#eadff0'],
  rose: ['matte', '#5c1f4a', '#862a5c', '#b33b6e', '#d65a83', '#ea829b', '#f6adb5', '#fdd8d2'],
};
// Car paint is filled in per car.
const PAINT = {
  green: ['#050f14', '#07191a', '#0a2822', '#0f3b2c', '#1b563c', '#4f8a66', '#dfeecb'],
  cream: ['#5c4d50', '#857063', '#ad9478', '#cdb692', '#e4d2ac', '#f4e8c9', '#fffbef'],
  maroon: ['#14060f', '#260916', '#3c0c1c', '#560f22', '#74182a', '#a54048', '#f2bda6'],
  silver: ['#212a42', '#35435f', '#50647f', '#728a9f', '#9ab1bf', '#c8d8da', '#fafcf3'],
};

const rgb = (h) => { const n = parseInt(h.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
export const colour = rgb;

export const MAT = {};
const names = [...Object.keys(LADDERS), 'body', 'trim', 'seam'];
names.forEach((n, i) => (MAT[n] = i));
export const PAINTED = 255; // looked up in the car's own paint plan
export const BACKED = 254; // the inside of a painted panel: glass where the outside is glass, lining elsewhere
export const KINDS = { matte: 0, metal: 1, mirror: 2, paint: 3, glow: 4 };
export const STEPS = 7;

/** One flat table per car: material number * 7 + step gives a packed colour. */
export function ladderTable(paint, trim = 'ivory') {
  const table = new Uint32Array(names.length * STEPS), kind = new Uint8Array(names.length);
  const put = (n, k, list) => { kind[MAT[n]] = KINDS[k]; list.forEach((c, i) => (table[MAT[n] * STEPS + i] = rgb(c))); };
  for (const [n, [k, ...list]] of Object.entries(LADDERS)) put(n, k, list);
  const p = PAINT[paint];
  put('body', 'paint', p);
  if (PAINT[trim]) put('trim', 'paint', PAINT[trim]);
  else put('trim', LADDERS[trim][0], LADDERS[trim].slice(1));
  put('seam', 'matte', [p[0], p[0], p[0], p[1], p[1], p[1], p[2]]);
  return { table, kind, paper: rgb(PAPER), fine: finer(table) };
}
/** The subject uses the same ladders with extra rungs between them; the garden keeps the seven. */
export const FINE = 19;
function finer(table) {
  const n = table.length / STEPS, out = new Uint32Array(n * FINE), lin = (v) => Math.pow(v / 255, 2.0), back = (v) => Math.round(Math.pow(v, 0.5) * 255);
  for (let m = 0; m < n; m++) for (let i = 0; i < FINE; i++) {
    const u = (i / (FINE - 1)) * (STEPS - 1), a = Math.min(STEPS - 2, Math.floor(u)), f = u - a, p = table[m * STEPS + a], q = table[m * STEPS + a + 1];
    let c = 255 << 24;
    for (let s = 0; s < 24; s += 8) c |= back(lin((p >> s) & 255) * (1 - f) + lin((q >> s) & 255) * f) << s;
    out[m * FINE + i] = c >>> 0;
  }
  return out;
}
