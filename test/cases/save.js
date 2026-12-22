const same = (assert, a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
module.exports = (test, assert) => {
  test('scaffolding from a save made when the world was smaller is in the same place', async ({ run }) => {
    const r = await run(() => {
      for (let x = -200; x < -80; x += 6) dig(x, 400, 70, 1); for (let i = 0; i < 60; i++) dig(48 - i * 3.6, 190 + i * 3.4, 13, 1); rebuildNav(); rebuildRooms(); for (const o of rooms) if (!o.role) setRole(o, 'pantry', 'large enough');
      for (let k = 0; k < 60; k++) { const o = rooms.find(o => o.plan.some(p => !p.done)); if (!o) break; placeWood(o.plan.find(p => !p.done)) } const where = () => { const l = []; for (let n = 0; n < N; n++) if (wood[n]) l.push(nx(n) + ',' + ny(n) + ',' + wood[n]); return l }, a = where();
      /* write the scaffolding the way the first version did, with 641 columns */
      const d = JSON.parse(JSON.stringify(pack())), l = []; let last = 0; for (let n = 0; n < N; n++) if (wood[n]) { const k = (n / GX | 0) * 641 + n % GX - (GX - 641) / 2; l.push(k - last, wood[n]); last = k } d.wood = l; delete d.wide; restore(d); return { a, b: where() };
    });
    assert.ok(r.a.length > 50, 'setup'); assert.deepEqual(r.b, r.a);
  });

  /* the browser refuses large entries, as it does when its storage is full */
  const full = () => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(v).length > 1000) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, k, v) } };

  test('the menu says saves are blocked when the colony could not be saved', async ({ page, run }) => {
    await run(full); const r = await run(() => { listColonies(); return document.getElementById('saveNote').textContent });
    assert.match(r, /blocking saves/);
  });
  test('when storage is full, switching colonies keeps the latest state until the page is closed', async ({ run }) => {
    await run(full);
    const r = await run(() => { const id = colony.id; ants[0].name = 'Tester'; for (let i = 0; i < 40; i++) dig(60 + i * 4, 260, 13); update(1 / 30); saveNow(); const open = () => f.reduce((s, v) => s + (v > 0), 0), a = [ants[0].name, open()]; newColony(); openColony(id); return [a, [ants[0].name, open()]] });
    same(assert, r[1], r[0]);
  });
  test('an old v1 save is kept if the new save could not be written', async ({ page, run }) => {
    await page.addInitScript(() => {
      const digs = []; for (let i = 0; i <= 50; i++) digs.push(0, -3 + i * 4, 13); for (let i = 0; i < 10; i++) digs.push(-20 + i * 5, 200, 25);
      localStorage.clear(); localStorage.setItem('pocket-ant-farm-1', JSON.stringify({ v: 1, digs, mound: [], clock: 900, day: .3, rooms: [[0, 200, 'queen', 'deep and safe']], ants: [['queen', 0, 210, 999, 900, 1, .8, 'Queen Old'], ['nurse', 0, 200, 300, 900, 1, .8, 'Oldie']], items: [], foods: [] }));
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') };
    });
    await page.reload(); await page.waitForFunction(() => typeof ants !== 'undefined' && ants.length > 0);
    const r = await run(() => ({ loaded: ants.some(a => a.name === 'Oldie'), kept: !!localStorage.getItem('pocket-ant-farm-1') || Object.keys(localStorage).some(k => k.startsWith('antfarm:colony:')) }));
    same(assert, r, { loaded: true, kept: true });
  });
  test('opening a colony shows the part of the nest that was on screen when it was saved', async ({ run }) => {
    const [a, b] = await run(() => {
      const view = () => { moveCam(1 / 30); render(); return [V.l, V.t, V.s].map(v => Math.round(v * 10) / 10) }; cam.z = 1.5; cam.x = 60; cam.y = 420; aim(); cam.x = Math.round(cam.x); cam.y = Math.round(cam.y); aim();
      const x = view(), id = colony.id; saveNow(); newColony(); view(); openColony(id); return [x, view()];
    });
    same(assert, b, a);
  });
  test('a page reload shows the part of the nest that was on screen when it was saved', async ({ page, run }) => {
    const view = () => { moveCam(1 / 30); render(); return [V.l, V.t].map(v => Math.round(v / 2)) };
    await run(() => { cam.z = 1.5; cam.x = 60; cam.y = 420; aim() }); const a = await run(view);
    await page.reload(); await page.waitForFunction(() => typeof ants !== 'undefined' && ants.length > 0); same(assert, await run(view), a);
  });
  test('loading in a narrower window keeps ants on the surface and food where it was', { width: 780, height: 390 }, async ({ page, run }) => {
    const a = await run(() => { while (ants.length < 100) newAnt('forager', 0, -5, { age: 300 }); dropFood(600, 'melon', { falling: 0, y: 0 }); ants.slice(-6).forEach((a, i) => { a.x = a.px = 600 + i * 10; a.y = -5 }); for (let i = 0; i < 5; i++) update(1 / 30); const n = ants.filter(a => a.doing.startsWith('Digging out')).length; saveNow(); return [Math.round(foods.find(q => q.kind === 'melon').x), n] });
    same(assert, a, [600, 0]);
    await page.setViewportSize({ width: 390, height: 780 }); await page.reload(); await page.waitForFunction(() => typeof ants !== 'undefined' && ants.length > 0);
    const b = await run(() => { for (let i = 0; i < 10; i++) update(1 / 30); return [Math.round(foods.find(q => q.kind === 'melon').x), ants.filter(a => a.doing.startsWith('Digging out')).length] });
    same(assert, b, a);
  });
  test('rooms keep their roles after loading when two rooms touch', async ({ run }) => {
    const [a, b] = await run(() => {
      wipe(); for (const [x, y, r] of [[34, 228, 24], [37, 242, 19], [41, 263, 26], [-11, 211, 27]]) dig(x, y, r, 1); rebuildNav(); rebuildRooms(); newAnt('queen', 41, 263); rebuildNav();
      const R = ['queen', 'pantry', 'nursery', 'bunks']; rooms.forEach((o, i) => setRole(o, R[i], 'deep')); const s = () => rooms.map(o => o.role).join(), x = s(); restore(JSON.parse(JSON.stringify(pack()))); return [x, s()];
    });
    assert.ok(a.includes(',')); assert.equal(b, a);
  });
  test('treasure on a shelf is still on the shelf after loading', async ({ run }) => {
    const r = await run(() => {
      wipe(); for (const [x, y, r] of [[-89, 198, 24], [-114, 234, 33], [-68, 233, 16]]) dig(x, y, r, 1); rebuildNav(); rebuildRooms(); newAnt('queen', -114, 234); rebuildNav(); const o = rooms[0]; setRole(o, 'treasure', 'deep'); const free = roomLeft(o);
      for (let i = 0; i < free; i++) { const it = item('loot', o.x, o.y, { kind: 'bone', key: 'test' + i, deep: 1, day: 1, by1: '' }); items.push(it); put(o, it) } for (let i = 0; i < 60; i++) update(1 / 30);
      const n = () => items.filter(i => i.type === 'loot' && i.room).length, a = n(); restore(JSON.parse(JSON.stringify(pack()))); return { free, a, b: n() };
    });
    assert.ok(r.a > 0); assert.equal(r.b, r.a);
  });
  test('a room keeps its role if the game is saved during a stroke that fills the middle of the room', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 25; i++) dig(-150 + i * 5, 300, 34, 1); rebuildNav(); rebuildRooms(); const o = rooms.find(o => !o.role && o.y > 250); setRole(o, 'pantry', 'deep'); const d0 = JSON.parse(JSON.stringify(pack()));
      stroke = { fill: true, on: 0, at: { x: 200, y: 400 }, sky: 0, x: nx(o.mid), y: ny(o.mid) }; strokeOn({ x: nx(o.mid), y: ny(o.mid) }); const d = JSON.parse(JSON.stringify(pack()));
      strokeEnd(); for (let i = 0; i < 10; i++) update(1 / 30); const kept = rooms.filter(o => o.role === 'pantry').length; restore(d); return [kept, rooms.filter(o => o.role === 'pantry').length];
    });
    same(assert, r, [1, 1]);
  });
  test('a hobby room has the same hobbies after loading', async ({ run }) => {
    const [a, b] = await run(() => {
      for (let i = 0; i < 25; i++) dig(-150 + i * 5, 400, 30, 1); rebuildNav(); rebuildRooms(); for (let i = 0; i < 25; i++) dig(-150 + i * 5, 280, 30, 1); rebuildNav(); rebuildRooms();
      const o = rooms.find(o => !o.role && o.y > 350); setRole(o, 'hobby', 'large enough'); const s = () => rooms.find(o => o.role === 'hobby').fun.map(q => q.kind + ' at ' + Math.round(q.x)).join(), x = s(); restore(JSON.parse(JSON.stringify(pack()))); return [x, s()];
    });
    assert.ok(a.length); assert.equal(b, a);
  });
  test('mushrooms are as grown after loading as they were before', async ({ run }) => {
    const [a, b] = await run(() => {
      for (let i = 0; i < 25; i++) dig(-150 + i * 5, 400, 30, 1); rebuildNav(); rebuildRooms(); const o = rooms.find(o => !o.role && o.y > 350); setRole(o, 'garden', 'deep'); for (const s of o.shrooms) s.g = 1;
      const s = () => rooms.find(o => o.role === 'garden').shrooms.filter(q => q.g > .9).length, x = s(); restore(JSON.parse(JSON.stringify(pack()))); return [x, s()];
    });
    assert.ok(a > 0); assert.equal(b, a);
  });
  test('a new colony does not get the name of another colony', async ({ run }) => {
    const r = await run(() => { for (let i = 0; i < 16; i++) newColony(); const e = index().list.find(c => c.name === 'Colony 15'); deleteColony(e.id); newColony(); return index().list.map(c => c.name) });
    assert.equal(new Set(r).size, r.length, 'two colonies are called ' + r.filter((n, i) => r.indexOf(n) !== i));
  });
};
