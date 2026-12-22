/* Real frames per second with the frame limit off, including the browser's own drawing work.
   Usage: node test/fps.js [folder ...] */
const lib = require('./lib'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, 'bench.js'), 'utf8');
const setup = eval('(' + src.match(/const setup = ([\s\S]*?\n});/)[1].replace(/;$/, '') + ')'), CASES = eval('(' + src.match(/const CASES = (.*);/)[1] + ')');
const flags = ['--disable-frame-rate-limit', '--disable-gpu-vsync'];
(async () => {
  const dirs = process.argv.slice(2); if (!dirs.length) dirs.push(path.join(__dirname, '..')); const rounds = +process.env.ROUNDS || 3, res = {}, b = await lib.launch(flags);
  for (let r = 0; r < rounds; r++) for (const d of dirs) { const s = await lib.serve(path.resolve(d)); for (const c in CASES) for (const view of ['still', 'scrolling']) {
    const { page, context, errors } = await lib.open(b, s.url, { seed: 7, manual: true }); await page.evaluate(setup, CASES[c]);
    const v = await page.evaluate(({ scroll }) => new Promise(done => { cam.x = 48; cam.y = 420; cam.z = 1; aim(); let n = 0, t0 = 0, last = 0; const go = window.realFrame, step = t => { if (n === 20) t0 = performance.now(); n++; const d = Math.min(.05, (t - last) / 1000 || .016); last = t; if (scroll) { cam.x = 48 + Math.sin(n / 60) * 300; cam.y = 420 + (1 - Math.cos(n / 60)) * 300; aim() } update(1 / 60); moveCam(d); render(); const e = performance.now() - t0; if (n > 20 && e > 2500) done((n - 21) / e * 1000); else go(step) }; go(step) }), { scroll: view === 'scrolling' });
    if (errors.length) console.log('page error', errors[0]); const k = c + ' ' + view; ((res[k] = res[k] || {})[d] = res[k][d] || []).push(v); await context.close() } s.close() }
  await b.close(); const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1]; console.log(`frames per second, no limit, median of ${rounds}`); console.log(''.padEnd(18), ...dirs.map(d => path.basename(path.resolve(d)).padStart(12)), dirs.length > 1 ? ' speedup' : '');
  for (const k in res) { const v = dirs.map(d => med(res[k][d])); console.log(k.padEnd(18), ...v.map(x => x.toFixed(0).padStart(12)), dirs.length > 1 ? (v[v.length - 1] / v[0]).toFixed(1).padStart(7) + 'x' : '') }
})().catch(e => { console.error(e); process.exit(1) });
