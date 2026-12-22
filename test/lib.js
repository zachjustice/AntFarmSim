/* Shared test setup. Opens the game in headless Chrome with a fixed random seed and the main loop stopped. */
const fs = require('fs'), path = require('path'), http = require('http');
function playwright() { for (const p of ['playwright', 'playwright-core', process.env.PLAYWRIGHT, '/opt/npm-tools/node_modules/playwright']) if (p) try { return require(p) } catch { } throw Error('Playwright is not installed. Run: npm i --no-save playwright') }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
function serve(root) {
  return new Promise(done => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d) }) }); s.listen(0, () => done({ url: `http://localhost:${s.address().port}/`, close: () => s.close() })) });
}
async function launch(args = []) { const pw = playwright(), exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)); return pw.chromium.launch(exe ? { executablePath: exe, args } : { args }) }
/* live: keep the main loop running. seed: fixed random numbers */
async function open(browser, url, { width = 390, height = 780, seed = 1, live = false, manual = false, storage, context, dpr = 2 } = {}) {
  const cx = context || await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: true }), page = await cx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.stack || e).slice(0, 400))); await page.route('**/fonts.g*/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.addInitScript(({ seed, live, manual, storage }) => {
    let s = seed >>> 0; if (seed) Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
    if (manual) window.realFrame = window.requestAnimationFrame.bind(window); if (!live) window.requestAnimationFrame = () => 0; if (storage && !sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in storage) localStorage.setItem(k, storage[k]) }
  }, { seed, live, manual, storage });
  await page.goto(url); await page.waitForFunction(() => typeof ants !== 'undefined' && ants.length > 0); return { page, context: cx, errors };
}
module.exports = { serve, launch, open };
