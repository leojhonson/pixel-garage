// Which part is under a pixel? node tools/pick.mjs <car> <move> <seconds> x,y [x,y ...]   (540 px grid)
import { Stage } from '../engine/stage.js'; import { arrange } from '../engine/shift.js';
const [id, move, t, ...pts] = process.argv.slice(2), car = (await import(`../cars/${id}.js`)).default, bot = (await import(`../bots/${id}.js`)).default, st = new Stage(car, bot);
const names = ['', '']; const d = st.hero.draw.bind(st.hero); st.hero.draw = (m, M, n, p) => { names[n] = m; return d(m, M, n, p); };
st.frame(+t, move); const who = (m) => st.bot.list.find((p) => p.mesh === m)?.name ?? Object.keys(st.bot.bones).find((k) => st.bot.bones[k].mesh === m) ?? 'other';
for (const p of pts) { const [x, y] = p.split(',').map(Number); console.log(p, st.hero.part[y * 540 + x] ? who(names[st.hero.part[y * 540 + x]]) : '-'); }
