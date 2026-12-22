/* Speed test. Usage: node test/bench.js [folder ...]. Compares any number of copies of the game. */
const { serve, launch, open } = require('./lib'), path = require('path');
/* build the same nest every time: a main shaft, long side tunnels, and rooms below them */
const setup = ({ floors, rooms: per, pop }) => {
  const line = (a, b, c, d, r = 13) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 5); for (let i = 0; i <= n; i++) { const x = lerp(a, c, i / n), y = lerp(b, d, i / n), e = Math.sin(i / n * Math.PI) ** .5; dig(x + (a === c ? Math.sin(y / 31) * 11 * e : 0), y + (b === d && n > 20 ? Math.sin(x / 43) * 15 * e : 0), r, 1) } }, half = per * 100;
  for (let j = 0; j < floors; j++) { const y = 260 + j * 200; line(48, j ? y - 200 : 180, 48, y); if (per) line(-half - 60, y, half + 60, y); for (let i = 0; i < per; i++) { const x = -half + i * 200 + 110; line(x, y, x, y + 70); line(x - 28, y + 90, x + 28, y + 90, j % 2 ? 34 : 28) } }
  peak = pop; navDirty = true; rebuildNav(); rebuildRooms(); const jobs = ['pantry', 'nursery', 'bunks', 'hobby', 'garden', 'trash', 'guards', 'treasure']; rooms.forEach((o, i) => { if (!o.role) setRole(o, jobs[i % 8], 'large enough') });
  const kinds = ['nurse', 'digger', 'forager', 'forager', 'cleaner', 'gardener', 'guard']; while (ants.length < pop) { const n = tunnels[ants.length * 37 % tunnels.length]; newAnt(kinds[ants.length % 7], nx(n), ny(n), { age: ants.length * 3 % 1500 }) }
  rebuildNav(); rebuildRooms(); for (const o of rolesOf('pantry')) for (let i = 0; i < 14; i++) { const it = item('food', o.x, o.y, { kind: 'berry' }); items.push(it); if (!put(o, it)) gone(it) }
  for (let i = 0; i < 300; i++) update(1 / 30); hud();
};
const measure = async ({ ticks }) => {
  const now = () => performance.now(), stat = l => { l.sort((a, b) => a - b); return { avg: l.reduce((a, b) => a + b, 0) / l.length, p95: l[l.length * .95 | 0], max: l[l.length - 1] } }, out = {}, many = (n, fn) => { const l = []; for (let i = 0; i < n; i++) { const t = now(); fn(i); l.push(now() - t) } return stat(l) };
  out.update = many(ticks, i => { if (i % 900 === 0) dropFood((i * 7 % 300) - 150) || 0; update(1 / 60) });
  /* drawing is measured in real frames. In a plain loop the browser falls behind and the numbers mean nothing */
  const frames = (n, fn) => new Promise(done => { const l = []; let i = 0; const go = () => { const t = now(); fn(i); if (i > 15) l.push(now() - t); if (++i < n) realFrame(go); else done(stat(l)) }; realFrame(go) });
  cam.zoomed = -1e9; for (const [name, z] of [['draw', 1], ['drawFar', .42]]) { cam.x = 48; cam.y = 420; cam.z = z; aim(); out[name] = await frames(75, () => render()) }
  out.scroll = await frames(75, i => { cam.z = 1; cam.x = 48 + i * 9; cam.y = 420 + i * 9; aim(); render() });
  /* the longest single update after digging: this is the pause a player can feel */
  const pause = []; for (let r = 0; r < 6; r++) { for (let i = 0; i < 12; i++) dig(70 + r * 9, 200 + i * 4, 13 + r * .5, 1) || dig(70 + r * 9, 150 + i * 3, 14 + r, 1); let worst = 0; for (let i = 0; i < 200; i++) { const t = now(); update(1 / 60); worst = Math.max(worst, now() - t) } pause.push(worst) } out.pause = stat(pause);
  out.dig = many(12, i => { dig(60 + i * 3, 215, 13, 1) || dig(60 + i * 3, 215 - i, 14, 1); navDirty = true; rebuildNav() }); out.rooms = many(6, () => { roomsDirty = true; rebuildRooms() });
  out.hud = many(30, () => hud()); out.save = many(10, () => saveNow()); out.pop = ants.length; return out;
};
const CASES = { small: { floors: 0, rooms: 0, pop: 10, ticks: 1800 }, medium: { floors: 3, rooms: 6, pop: 120, ticks: 1800 }, large: { floors: 8, rooms: 11, pop: 500, ticks: 1200 } };
(async () => {
  const dirs = process.argv.slice(2); if (!dirs.length) dirs.push(path.join(__dirname, '..')); const b = await launch(), res = {}, rounds = +process.env.ROUNDS || 3;
  for (let r = 0; r < rounds; r++) for (const d of dirs) { const s = await serve(path.resolve(d)); for (const c in CASES) { const { page, context, errors } = await open(b, s.url, { seed: 7, manual: true }); await page.evaluate(setup, CASES[c]); const m = await page.evaluate(measure, CASES[c]); if (errors.length) console.log('page error', d, c, errors[0]); ((res[c] = res[c] || {})[d] = res[c][d] || []).push(m); await context.close() } s.close() }
  await b.close(); const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
  for (const c in res) { console.log(`\n${c} (${CASES[c].pop} ants), milliseconds, median of ${rounds}`); console.log('what'.padEnd(14), ...dirs.map(d => path.basename(path.resolve(d)).slice(-16).padStart(16)), dirs.length > 1 ? '   speedup' : ''); for (const k of ['update', 'draw', 'drawFar', 'scroll', 'pause', 'dig', 'rooms', 'hud', 'save']) for (const q of k === 'update' ? ['avg', 'p95', 'max'] : ['avg']) { const v = dirs.map(d => med(res[c][d].map(m => m[k][q]))); console.log((k + ' ' + q).padEnd(14), ...v.map(x => x.toFixed(3).padStart(16)), dirs.length > 1 ? (v[0] / v[v.length - 1]).toFixed(1).padStart(8) + 'x' : '') } }
})().catch(e => { console.error(e); process.exit(1) });
