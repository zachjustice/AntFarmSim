/* Runs every test in test/cases. Usage: node test/run.js [folder of the game] [only tests containing this text] */
const { serve, launch, open } = require('./lib'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), only = process.argv[3] || '', cases = [], add = file => (name, opts, fn) => cases.push({ file, name, opts: fn ? opts : {}, fn: fn || opts }), home = process.env.CASES || path.join(__dirname, 'cases');
  for (const f of fs.readdirSync(home).sort()) if (f.endsWith('.js')) require(path.join(home, f))(add(f), assert);
  const s = await serve(dir), b = await launch(); let bad = 0, n = 0;
  for (const t of cases) {
    if (only && !(t.file + ' ' + t.name).includes(only)) continue; n++; let g, err; const more = [];
    try {
      g = await open(b, s.url, t.opts); const limit = new Promise((_, no) => setTimeout(() => no(Error('timed out')), t.opts.timeout || 60000).unref());
      await Promise.race([t.fn({ ...g, url: s.url, run: (fn, arg) => g.page.evaluate(fn, arg), open: async o => { const x = await open(b, s.url, o); more.push(x); return x } }), limit]);
      for (const x of [g, ...more]) if (x.errors.length && !t.opts.allowErrors) throw Error('page error: ' + x.errors[0]);
    } catch (e) { err = e }
    for (const x of [g, ...more]) if (x) await x.context.close().catch(() => { }); if (err) bad++;
    console.log((err ? 'FAIL ' : 'ok   ') + t.file.replace('.js', '') + ': ' + t.name + (err ? '\n       ' + String(err.message).split('\n').slice(0, 3).join('\n       ') : ''));
  }
  console.log(`\n${n - bad} passed, ${bad} failed (${path.basename(dir)})`); await b.close(); s.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
