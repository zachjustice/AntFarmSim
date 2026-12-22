/* How many ants fit in a 30 fps frame. Usage: node test/limit.js [folder] [ants,ants,...] [view,view,...]
   It fills the world with rooms, puts in the ants, lets them work, then measures real frames with the frame limit off. */
const lib = require('./lib'), path = require('path');
const SIZE = (process.env.SIZE || "1480,1890").split(",").map(Number);
const VIEWS = { phone: [390, 844, 1], phoneFar: [390, 844, .42], desk: [1440, 900, 1], deskFar: [1440, 900, .42] };
const setup = async ({ pop, dense, size }) => {
  const line = (a, b, c, d, r = 13) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 5) || 1; for (let i = 0; i <= n; i++) dig(lerp(a, c, i / n), lerp(b, d, i / n), r, 1) }, jobs = ['pantry', 'nursery', 'bunks', 'hobby', 'garden', 'trash', 'guards', 'pantry', 'nursery', 'bunks', 'treasure', 'hobby'];
  const R = Math.min(-X0 - 120, size[0]), gap = 150, last = Math.min(Y0 + GY * C - 120, size[1]); ext.l = -R; ext.r = R; ext.b = last; growWorld();
  let j = 0; for (let y = 240; y < last; y += gap, j++) { line(-R, y, R, y); for (const x of [-R * .66, 48, R * .66]) line(x, y > 240 ? y - gap : 180, x, y); for (let x = -R + 60 + j % 2 * 40; x < R - 60; x += dense) { line(x, y, x, y + 50); line(x - 38, y + 70, x + 38, y + 70, 29) } }
  for (const x of [-900, 700]) line(x, 240, x, -3);
  peak = pop; navDirty = true; rebuildNav(); rebuildRooms(); let k = 0; for (const o of rooms) if (!o.role) setRole(o, jobs[k++ % jobs.length], 'large enough');
  const kinds = ['nurse', 'digger', 'forager', 'forager', 'cleaner', 'gardener', 'guard', 'forager']; while (ants.length < pop) { const n = tunnels[Math.random() * tunnels.length | 0]; newAnt(kinds[ants.length % 8], nx(n), ny(n), { age: Math.random() * 1700, name: 'Ant ' + ants.length }) }
  rebuildNav(); rebuildRooms(); for (const o of rolesOf('pantry')) for (let i = 0; i < 40; i++) { const it = item('food', o.x, o.y, { kind: 'berry' }); items.push(it); if (!put(o, it)) { gone(it); break } } queen.fed = 1;
  for (const o of rolesOf('nursery')) for (let i = 0; i < 12; i++) { const it = item(['egg', 'larva', 'pupa'][i % 3], o.x, o.y, { t: Math.random() * 15 }); items.push(it); if (!put(o, it)) { gone(it); break } }
  for (let i = 0; i < 20; i++) dropFood(Math.random() * 1800 - 900); const t = performance.now(); let n = 0; while (n < 600 && (n < 90 || performance.now() - t < 20000)) { update(1 / 30); n++ } hud(); return { settled, cap: 8 + settled / 48 | 0, rooms: rooms.length, items: items.length, warm: n };
};
const measure = ({ z, secs }) => new Promise(done => {
  cam.x = 48; cam.y = 700; cam.z = z; cam.zoomed = -1e9; aim(); let n = 0, t0, up = 0, dr = 0, stuck = 0, last = 0; const go = window.realFrame, ups = [], frames = [];
  const step = () => { const a = performance.now(); if (n === 12) { t0 = a; up = dr = 0 } update(1 / 30); const b = performance.now(); if (n % 12 === 0) hud(); render(); const c1 = performance.now(); up += b - a; dr += c1 - b; if (n > 12) { ups.push(b - a); frames.push(a - last) } last = a; n++; if (n > 40 && c1 - t0 > secs * 1000) { ups.sort((p, q) => p - q); frames.sort((p, q) => p - q); const v = ants.filter(a => a.px > V.l && a.px < V.r && a.py > V.t && a.py < V.b).length; done({ frame: (c1 - t0) / (n - 12), p95: frames[frames.length * .95 | 0], update: up / (n - 12), up95: ups[ups.length * .95 | 0], draw: dr / (n - 12), seen: v, ants: ants.length, idle: ants.filter(a => a.doing === 'Waiting').length }) } else go(step) }; go(step);
});
module.exports = { setup, measure, VIEWS, SIZE };
if (require.main === module) (async () => {
  const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), pops = (process.argv[3] || '500,1000,2000,4000').split(',').map(Number), views = (process.argv[4] || Object.keys(VIEWS).join()).split(','), dpr = +process.env.DPR || 2, secs = +process.env.SECS || 3;
  const s = await lib.serve(dir), b = await lib.launch(['--disable-frame-rate-limit', '--disable-gpu-vsync', ...(process.env.FLAGS || '').split(' ').filter(Boolean)]);
  console.log('ants  view       fps   frame   p95  update  up95   draw   on screen  (ms)');
  for (const pop of pops) for (const v of views) {
    const [width, height, z] = VIEWS[v], { page, context, errors } = await lib.open(b, s.url, { seed: 7, manual: true, width, height, dpr }); page.setDefaultTimeout(300000);
    if (process.env.THROTTLE) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.THROTTLE });
    const w = await page.evaluate(setup, { pop, dense: +process.env.DENSE || 130, size: SIZE }); if (process.env.INFO) console.log(w);
    const m = await page.evaluate(measure, { z, secs }); if (errors.length) console.log('page error', errors[0]);
    console.log(String(pop).padEnd(6) + v.padEnd(9), (1000 / m.frame).toFixed(0).padStart(4), ...[m.frame, m.p95, m.update, m.up95, m.draw].map(x => x.toFixed(1).padStart(6)), String(m.seen).padStart(9)); await context.close();
  }
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1) });
