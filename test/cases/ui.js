/* helpers: compare two screenshots inside the page */
const shot = async page => (await page.screenshot({ scale: 'css' })).toString('base64');
const diff = (page, a, b, box) => page.evaluate(async ([a, b, box]) => {
  const get = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const q = k.getContext('2d'); q.drawImage(i, 0, 0); return q.getImageData(0, 0, k.width, k.height) };
  const A = await get(a), B = await get(b), [l, t, r, d] = box || [0, 0, A.width, A.height]; let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (let y = t; y < d; y++) for (let x = l; x < r; x++) { const i = (y * A.width + x) * 4; if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 45) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } }
  return { n, x0, x1, y0, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}, [a, b, box]);
const touch = async (context, page) => { const cd = await context.newCDPSession(page); return (type, ...p) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y, id]) => ({ x, y, id })) }) };
const middle = () => { const p = toWorld(innerWidth / 2, innerHeight / 2); return { x: p.x, y: p.y, z: V.s } };
const near = (assert, a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: expected about ${Math.round(b)}, got ${Math.round(a)}`);

module.exports = (test, assert) => {
  test('after a reload the view is where the player left it', async ({ page, run }) => {
    await page.mouse.move(200, 400); await page.mouse.wheel(60, 380); await page.waitForTimeout(150); const a = await run(middle);
    await page.reload(); await page.waitForFunction(() => typeof ants !== 'undefined' && ants.length > 0); await run(() => { moveCam(1 / 30); render() });
    const b = await run(middle); near(assert, b.y, a.y, 4, 'height of the view after the reload'); near(assert, b.x, a.x, 4, 'side position of the view');
  });
  test('opening another colony from the menu shows its own saved view and the first scroll does not jump', async ({ page, run }) => {
    await page.mouse.move(200, 400); await page.mouse.wheel(0, 380); await page.waitForTimeout(150); const a = await run(middle);
    await page.click('#menuBtn'); await page.waitForTimeout(400); await page.click('#fresh'); await page.waitForTimeout(400); await page.click('#menuBtn'); await page.waitForTimeout(400); await page.click('#colonies li:not(.here) .visit'); await page.waitForTimeout(400);
    await run(() => { moveCam(1 / 30); render() }); const b = await run(middle); near(assert, b.y, a.y, 4, 'height of the view in the first colony');
  });
  test('the view does not jump when one of three fingers lifts', async ({ page, run, context }) => {
    const t = await touch(context, page); await run(() => { setMode('move', 1); cam.y = 500; aim() });
    await t('touchStart', [100, 300, 1]); await t('touchStart', [100, 300, 1], [300, 300, 2]); await t('touchStart', [100, 300, 1], [300, 300, 2], [260, 600, 3]); const a = await run(middle);
    await t('touchEnd', [100, 300, 1]); await t('touchMove', [301, 300, 2], [260, 601, 3]); assert.equal(await run(() => pts.size), 2, 'setup: two fingers are left'); const b = await run(middle); await t('touchEnd');
    near(assert, b.z * 100, a.z * 100, 5, 'zoom in percent'); near(assert, b.y, a.y, 8, 'height of the view');
  });
  for (const [name, width, height] of [['a phone', 390, 780], ['a phone held sideways', 844, 390], ['a computer', 1440, 800]]) test('there is open sky below the buttons when scrolled to the top on ' + name, { width, height }, async ({ page, run }) => {
    await page.mouse.move(200, 300);
    for (const z of [.42, 1, 2.4]) {
      await run(z => { cam.z = z; cam.y = 500; aim() }, z); for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -1000); await page.waitForTimeout(100);
      const r = await run(() => { day = .5; render(); hud(); const p = [...bc.getImageData(bk.width >> 1, 2, 1, 1).data]; return { gap: -V.t * V.s - $('wish').getBoundingClientRect().bottom, blue: p[2] > p[0] } });
      assert.ok(r.gap >= height * .3, `at zoom ${z} there are only ${Math.round(r.gap)} pixels between the buttons and the ground`); assert.ok(r.blue, `at zoom ${z} the top of the screen is not sky`);
    }
  });
  test('the food marker follows the mouse when the wheel scrolls the view', async ({ page, run }) => {
    await run(() => tidyHints()); await page.waitForTimeout(600); await page.mouse.move(120, 130); await page.mouse.move(121, 130); await page.waitForTimeout(50); await page.mouse.wheel(60, 0); await page.waitForTimeout(150);
    await run(() => render()); const a = await shot(page); await page.mouse.move(700, 700); await run(() => { hover = null; render() }); const b = await shot(page), d = await diff(page, a, b, [0, 95, 390, 200]);
    assert.ok(d.n > 30, 'a marker should be on screen'); near(assert, d.x, 121, 8, 'the marker is at the mouse');
  });
  test('the food marker goes away when the wheel moves the ground away from the mouse', async ({ page, run }) => {
    await run(() => tidyHints()); await page.waitForTimeout(600); const y = await run(() => Math.round(-V.t * V.s) - 13); await page.mouse.move(120, y); await page.mouse.move(121, y); await page.waitForTimeout(50); await page.mouse.wheel(0, 60); await page.waitForTimeout(150);
    await run(() => render()); const a = await shot(page); await page.dispatchEvent('#farm', 'pointerleave'); await run(() => render()); const b = await shot(page), d = await diff(page, a, b);
    assert.equal(d.n, 0, 'the mouse is over dirt, but the food marker is still drawn above the ground');
  });
  test('when zoomed out, food lands where the marker is shown', { width: 1280, height: 800 }, async ({ page, run }) => {
    await run(() => tidyHints()); await page.waitForTimeout(600); await page.mouse.move(640, 400); await page.keyboard.down('Control'); for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 100); await page.keyboard.up('Control'); await page.waitForTimeout(150);
    const y = await run(() => { render(); return Math.round((-20 - V.t) * V.s) }); const b = await shot(page);
    await page.mouse.move(1150, y); await page.mouse.down(); await run(() => render()); const a = await shot(page), d = await diff(page, a, b); await page.mouse.up();
    const x = await run(() => { for (let i = 0; i < 90; i++) update(1 / 30); const q = foods[foods.length - 1]; return (q.x - V.l) * V.s });
    assert.ok(d.n > 20, 'a marker should be on screen'); near(assert, x, d.x, 6, 'screen position of the food, compared with the marker');
  });
  test('when zoomed out, a click in the dirt does not dig a hole somewhere else', { width: 1280, height: 800 }, async ({ page, run }) => {
    await page.mouse.move(640, 400); await page.keyboard.down('Control'); for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 100); await page.keyboard.up('Control'); await page.waitForTimeout(150);
    await run(() => { window.was = f.slice() }); await page.mouse.click(1200, 400); const r = await run(() => { let n = 0, x = 0; for (let i = 0; i < N; i++) if (f[i] > 0 && was[i] <= 0) { n++; x += nx(i) } return { n, x: (x / n - V.l) * V.s } });
    if (r.n) near(assert, r.x, 1200, 40, 'screen position of the hole after a click at 1200');
  });
  test('the hints go away when the view is scrolled with two fingers', async ({ page, run, context }) => {
    const t = await touch(context, page); await t('touchStart', [120, 500, 1]); await t('touchStart', [120, 500, 1], [260, 500, 2]); for (let i = 1; i <= 10; i++) await t('touchMove', [120, 500 - i * 40, 1], [260, 500 - i * 40, 2]); await t('touchEnd'); await page.waitForTimeout(600);
    assert.ok(await run(() => V.t > 50), 'setup: the view moved down'); assert.equal(await page.locator('#hFood').isVisible(), false, 'the hint about tapping above the ground is still shown, with no ground on screen');
  });
  test('the view stays on the queen after the crown button is pressed during a fling', async ({ page, run }) => {
    await page.click('[data-mode=move]'); await run(() => { cam.y = 500; aim() }); await page.mouse.move(300, 420); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(300 - i * 30, 420 - i * 5); await page.mouse.up();
    await page.click('[data-mode=dig]'); await page.click('#home');
    const r = await run(() => { const far = () => { const p = toWorld(innerWidth / 2, innerHeight / 2); return Math.hypot(p.x - queen.px, p.y - queen.py) }; let best = 1e9; for (let i = 0; i < 90; i++) { moveCam(1 / 30); best = Math.min(best, far()) } for (let i = 0; i < 60; i++) moveCam(1 / 30); return { best, end: far() } });
    assert.ok(r.best < 40, 'the view should reach the queen'); near(assert, r.end, r.best, 8, 'distance from the queen after the flight');
  });
  test('an arrow key scrolls while the view is moving to the queen', async ({ page, run }) => {
    await run(() => { cam.y = 700; cam.x = 0; aim() }); await page.click('#home'); await run(() => { for (let i = 0; i < 3; i++) moveCam(1 / 30) }); const a = await run(middle); await page.keyboard.press('ArrowDown');
    const b = await run(() => { for (let i = 0; i < 3; i++) moveCam(1 / 30); return toWorld(0, innerHeight / 2) }); assert.ok(b.y > a.y, `the view should move down after ArrowDown, but it went from ${Math.round(a.y)} to ${Math.round(b.y)}`);
  });
  test('when zoomed out, scrolling down does not move the view sideways', { width: 1280, height: 800 }, async ({ page, run }) => {
    await page.mouse.move(640, 400); await page.keyboard.down('Control'); for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 100); await page.keyboard.up('Control'); await page.waitForTimeout(100);
    await page.mouse.move(850, 300); await page.mouse.down(); await page.mouse.move(990, 310, { steps: 8 }); await page.mouse.up(); await run(() => { for (let i = 0; i < 30; i++) { update(1 / 30); moveCam(1 / 30) } }); const a = await run(middle);
    await page.mouse.wheel(0, 10); await page.waitForTimeout(100); const b = await run(middle); near(assert, (b.x - a.x) * b.z, 0, 3, 'sideways jump in pixels');
  });
  test('the picture fits the window after it was resized while a name was being typed', async ({ page, run }) => {
    await page.click('[data-mode=move]'); const p = await run(() => { const a = queen; return { x: (a.px + a.ux * 7 - V.l) * V.s, y: (a.py + a.uy * 7 - V.t) * V.s } }); await page.mouse.click(p.x, p.y); await page.click('#antName');
    await page.setViewportSize({ width: 390, height: 520 }); await page.waitForTimeout(150); await page.click('#cardShut'); await page.waitForTimeout(150);
    await run(() => { closeCard(); $('toast').classList.remove('on'); for (let i = 0; i < 30; i++) render() }); await page.waitForTimeout(400); const a = await shot(page); await run(() => { dispatchEvent(new Event('resize')); for (let i = 0; i < 30; i++) render() }); const b = await shot(page), d = await diff(page, a, b);
    assert.ok(d.n < 200, `the picture is stretched: ${d.n} pixels change when the size is read again`);
  });
  test('shift and the wheel scroll sideways when the browser reports a sideways wheel', async ({ page, run }) => {
    await page.mouse.move(200, 400); await run(() => { document.addEventListener('wheel', e => { window.sent = e.deltaX }, true) }); const a = await run(middle); await page.keyboard.down('Shift'); await page.mouse.wheel(50, 0); await page.keyboard.up('Shift'); await page.waitForTimeout(100); const b = await run(middle), sent = await run(() => window.sent); assert.ok(sent > 0); near(assert, b.x - a.x, sent / a.z, 2, 'sideways scroll');
  });
  test('on a phone held sideways the tool buttons do not cover the ant card', { width: 844, height: 390 }, async ({ page }) => {
    await page.click('[data-mode=move]'); await page.click('#home'); const c = await page.locator('#card').boundingBox(), t = await page.locator('#tools .modes').boundingBox();
    const w = Math.min(c.x + c.width, t.x + t.width) - Math.max(c.x, t.x), h = Math.min(c.y + c.height, t.y + t.height) - Math.max(c.y, t.y); assert.ok(w <= 0 || h <= 0, `they overlap by ${Math.round(w)} x ${Math.round(h)} pixels`);
  });
  test('a long colony name fits inside the message that says it was opened', { width: 360, height: 640 }, async ({ page, run }) => {
    await page.click('#menuBtn'); await page.waitForTimeout(400); await page.fill('#colName', 'WWWWWWWWWWWWWWWWWWWWWWWW'); await page.click('#fresh'); await page.waitForTimeout(400); await page.click('#menuBtn'); await page.waitForTimeout(400); await page.click('#colonies li:not(.here) .visit'); await page.waitForTimeout(100);
    const r = await run(() => { const g = document.createRange(); g.selectNodeContents($('toast')); return { text: g.getBoundingClientRect().right, box: $('toast').getBoundingClientRect().right, say: $('toast').textContent } }); assert.ok(r.say.startsWith('Opened')); assert.ok(r.text <= r.box + 1, `the text ends at ${Math.round(r.text)}, the box at ${Math.round(r.box)}`);
  });
  test('the message that a named ant died can be seen while another ant card is open', async ({ page, run }) => {
    await page.click('[data-mode=move]'); await page.click('#home'); await run(() => { for (let i = 0; i < 60; i++) moveCam(1 / 30); const a = ants.find(a => a !== queen && !a.carry); a.name = 'Rose'; a.mine = 1; a.age = 9999; update(1 / 30); render() });
    assert.equal(await run(() => $('toast').textContent.startsWith('Rose died')), true); await page.waitForTimeout(400); const a = await shot(page); await run(() => $('toast').style.visibility = 'hidden'); await page.waitForTimeout(100); const b = await shot(page), d = await diff(page, a, b); assert.ok(d.n > 1500, `the message is behind the card, only ${d.n} pixels of it show`);
  });
  test('a tap that closes the menu does not dig when the finger moves a few pixels', async ({ page, run, context }) => {
    await run(() => { cam.y = 500; aim() }); await page.click('#menuBtn'); await page.waitForTimeout(400); const t = await touch(context, page), sum = () => run(() => f.reduce((s, v) => s + (v > 0), 0)), a = await sum();
    await t('touchStart', [200, 90, 1]); await t('touchMove', [204, 94, 1]); await t('touchMove', [205, 95, 1]); await t('touchEnd'); assert.equal(await run(() => $('menu').classList.contains('open')), false); assert.equal(await sum(), a, 'dirt was dug');
  });
  test('Escape closes the ant card while the name field is focused', async ({ page }) => {
    await page.click('[data-mode=move]'); await page.click('#home'); await page.click('#antName'); await page.keyboard.press('Escape'); assert.equal(await page.locator('#card').isVisible(), false);
  });
  test('the delete button is announced as a confirm button after the first press', async ({ page, run }) => {
    await page.click('#menuBtn'); await page.waitForTimeout(400); await page.click('.bin'); assert.match(await run(() => { const b = document.querySelector('.bin'); return b.getAttribute('aria-label') || b.textContent }), /confirm/i);
  });
  test('opening another colony closes a card that was opened with the keyboard behind the menu', async ({ page, run }) => {
    await page.click('#menuBtn'); await page.waitForTimeout(400); await page.click('#fresh'); await page.click('[data-mode=move]'); await page.click('#menuBtn'); await page.waitForTimeout(400); await page.focus('#home'); await page.keyboard.press('Enter'); assert.equal(await page.locator('#card').isVisible(), true, 'setup');
    await page.click('#colonies li:not(.here) .visit'); await page.waitForTimeout(100); const r = await run(() => { hud(); return { open: !$('card').hidden, name: $('antName').value, queen: queen.name } }); assert.ok(!r.open || r.name === r.queen, `the card still shows ${r.name} from the other colony`);
  });
};
