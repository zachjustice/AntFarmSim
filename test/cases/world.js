const same = (assert, a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
module.exports = (test, assert) => {
  test('updating the paths near a new hole gives the same result as updating all of them', async ({ run }) => {
    const r = await run(() => {
      for (let x = -700; x < 700; x += 5) { dig(x, 300, 13, 1); dig(x, 700, 13, 1) } for (let y = 300; y < 700; y += 5) dig(500, y, 13, 1); for (let x = -600; x < 500; x += 120) for (let y = 330; y < 400; y += 6) dig(x, y, 18, 1); rebuildNav(); rebuildRooms();
      const bad = [], look = () => { const same = new Map(); let c = 0; const cs = new Int32Array(N); for (let n = 0; n < N; n++) if (comp[n]) { if (!same.has(comp[n])) same.set(comp[n], ++c); cs[n] = same.get(comp[n]) } return { dt: dt.slice(), nav: nav.slice(), W: W.slice(), cs, main: same.get(mainComp), doors: JSON.stringify(doors), rooms: rooms.map(o => o.core.length + ':' + o.nodes.length + ':' + o.sig).sort().join() } };
      let part = 0; const all = navAll; let full = 0; navAll = (...a) => { full++; return all(...a) };
      for (let k = 0; k < 40; k++) {
        const x = rnd(-500, 450), y = rnd(330, 720), dx = rnd(-6, 6), dy = rnd(-6, 6), m = k % 5 === 4 ? 26 : 13; for (let i = 0; i < 14; i++) dig(x + dx * i, y + dy * i, m, 1);
        const was = full; rebuildNav(); if (full === was) part++; rebuildRooms(); const a = look(); dug.all = true; rebuildNav(); const b = look(); for (const q in a) if (typeof a[q] === 'object' ? a[q].some((v, i) => Math.abs(v - b[q][i]) > 1e-4) : a[q] !== b[q]) bad.push(k + ' ' + q);
        if (k % 10 === 9) { const ids = rooms.map(o => o.sig).sort().join(); rooms = []; rebuildRooms(); if (rooms.map(o => o.sig).sort().join() !== ids) bad.push(k + ' all rooms') }
      }
      return { bad, part };
    });
    assert.ok(r.part > 20, 'setup: only ' + r.part + ' updates were partial'); assert.deepEqual(r.bad, []);
  });
  test('a very wide window does not let the player dig or drop food outside the world', { width: 2560, height: 650 }, async ({ run }) => {
    const r = await run(() => { mode = 'dig'; stroke = { fill: false, on: 0, at: { x: 200, y: 400 }, sky: 0, x: -5000, y: 300 }; const n = () => f.reduce((s, v) => s + (v > 0), 0), a = n(); strokeOn({ x: -5000, y: 300 }); const dug = n() - a; strokeEnd(); dropFood(-5000, 'berry'); update(1 / 30); return { dug: dug > 0, food: foods[foods.length - 1].x >= X0 } });
    same(assert, r, { dug: true, food: true });
  });
  test('an empty room says the number of ants that is really needed', async ({ run }) => {
    const r = await run(() => {
      const line = (x0, y0, x1, y1, r) => { for (let i = 0; i <= 60; i++) dig(lerp(x0, x1, i / 60), lerp(y0, y1, i / 60), r, 1) }; line(56, 190, -150, 330, 13); line(-150, 330, 0, 330, 40); line(0, 330, 150, 450, 13); line(150, 450, 0, 480, 34); line(0, 480, -100, 600, 13); line(-100, 600, 100, 620, 34); line(100, 620, 200, 720, 13); line(200, 720, 0, 750, 34); rebuildNav(); rebuildRooms();
      const out = []; for (const o of rooms.filter(o => o.joined && !o.reach)) { const need = o.need, was = peak; let k = was; while (!o.reach && k < 500) { peak = ++k; territory() } out.push([need, k]); peak = was; territory() } return out;
    });
    assert.ok(r.length > 0, 'there should be an empty room'); for (const [said, real] of r) assert.equal(said, real, `the room says ${said} ants but opens at ${real}`);
  });
  test('an ant does not store something in a room that was filled in while it was on the way', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 30; i++) dig(-98 - i * 5, 112 + i * 3, 13, 1); for (let i = 0; i < 20; i++) for (const y of [215, 230, 245]) dig(-250 - i * 5, y, 26, 1); for (let i = 0; i < 20; i++) dig(-240 - i * 6, 258, 13, 1); peak = 60; rebuildNav(); rebuildRooms();
      const o = rooms.find(o => o.x < -250); setRole(o, 'treasure', 'deep'); foods = []; rebuildNav(); const a = ants.find(a => a.job === 'digger'); if (a.carry) gone(a.carry); a.x = a.px = -345; a.y = a.py = 262; a.e = a.fun = 1; a.tired = 0; a.visit = null; a.brain = brain(a);
      const it = item('loot', a.x, a.y, { kind: 'bone', key: 't', deep: 1, day: 1, by1: '' }); it.held = a; a.carry = it; items.push(it); const start = roomLeft(o); update(1 / 30); update(1 / 30);
      for (let y = 180; y <= 244; y += 8) for (let i = 0; i < 26; i++) fill(-225 - i * 6, y, 12); navT = 0; for (let i = 0; i < 30 * 20; i++) update(1 / 30);
      return { start: start > 0, gone: !rooms.includes(o), stored: !!it.room && !rooms.includes(it.room) };
    });
    same(assert, r, { start: true, gone: true, stored: false });
  });
  test('two ants do not take the same hobby seat after the player digs somewhere else', async ({ run }) => {
    const go = digging => run(digging => {
      begin(); for (let i = 0; i < 12; i++) dig(-84 - i * 6, 114 + i * 8, 13, 1); for (let i = 0; i < 20; i++) dig(-150 - i * 4, 220, 28, 1); rebuildNav(); rebuildRooms(); while (ants.length < 40) newAnt('forager', -150, 215, { age: 300 }); peak = 60; rebuildNav();
      const o = rooms.find(o => !o.role); setRole(o, 'hobby', 'large enough'); let worst = 0, seats = {}; for (const s of o.fun) seats[s.kind] = (seats[s.kind] || 0) + SEATS[s.kind];
      for (let i = 0; i < 1500; i++) { for (const a of ants) if (a.fun < .9 || i === 0) a.fun = Math.min(a.fun, .2); if (digging && i % 90 === 0) dig(200 + i / 10, 300, 13); update(1 / 30); for (const k in seats) worst = Math.max(worst, ants.filter(a => a.doing === PLAYING[k]).length - seats[k]) } return worst;
    }, digging);
    assert.ok(await go(false) <= 0, 'without digging'); assert.equal(Math.max(0, await go(true)), 0, 'more ants are playing than there are seats');
  });
  test('a picked mushroom is gone even if the player digs somewhere else while it is picked', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 12; i++) dig(-84 - i * 6, 114 + i * 8, 13, 1); for (let i = 0; i < 20; i++) dig(-150 - i * 4, 220, 28, 1); rebuildNav(); rebuildRooms(); peak = 60; const o = rooms.find(o => !o.role); setRole(o, 'garden', 'deep'); rebuildNav();
      foods = []; for (const it of items.filter(i => i.type === 'food')) gone(it); const a = newAnt('gardener', o.x, o.y, { age: 500, fun: 1, tired: 0, e: 1 }); for (const s of o.shrooms) s.g = 1;
      let dug = 0; for (let i = 0; i < 900 && !(a.carry && a.carry.kind === 'shroom'); i++) { if (a.act === 1 && a.doing.startsWith('Tending') && !dug) { dug = 1; dig(250, 300, 13) } a.job = 'gardener'; a.next = null; a.visit = null; update(1 / 30) }
      return { dug, picked: !!a.carry, left: o.shrooms.filter(s => s.g > .9).length - o.shrooms.length };
    });
    same(assert, r, { dug: 1, picked: true, left: -1 });
  });
  test('the only room left becomes the room for the queen, even if it is the treasure room', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 12; i++) dig(-84 - i * 6, 114 + i * 8, 13, 1); for (let i = 0; i < 20; i++) dig(-150 - i * 4, 220, 28, 1); rebuildNav(); rebuildRooms(); peak = 60; rebuildNav(); setRole(rooms.find(o => !o.role && o.y > 200), 'treasure', 'deep');
      Object.assign(queen, { x: -190, y: 225, px: -190, py: 225 }); queen.brain = brain(queen); for (let i = 0; i <= 20; i++) for (const y of [165, 185, 205]) fill(15 + i * 5, y, 16); for (let i = 0; i <= 10; i++) for (const y of [92, 112, 132]) fill(-112 + i * 4, y, 12); packPockets(); for (let i = 0; i < 12; i++) dig(-84 - i * 6, 114 + i * 8, 13); caveIn({ l: -170, r: -70, t: 90, b: 220 });
      for (let i = 0; i < 30 * 120; i++) { if (i % 900 === 0) dropFood(-40); update(1 / 30) } return rooms.map(o => o.role + (o.reach ? '' : ' (not in use)'));
    });
    assert.equal(r.length, 1, 'the test needs one room: ' + r); same(assert, r, ['queen']);
  });
  test('something an ant carried when it was buried does not stay stuck in the dirt', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 80; i++) dig(-98, 112 + i * 4, 13, 1); for (let i = 0; i < 20; i++) dig(150 + i * 3, 190, 26, 1); for (let i = 0; i < 20; i++) dig(90 + i * 4, 190, 13, 1); peak = 60; rebuildNav(); rebuildRooms(); setRole(rooms.find(o => !o.role && o.x > 120), 'treasure', 'deep');
      const things = ants.filter(a => a.job !== 'queen').slice(0, 5).map((a, i) => { if (a.carry) gone(a.carry); a.x = a.px = -98; a.y = a.py = 350 + i * 12; a.brain = brain(a); const it = item('loot', a.x, a.y, { kind: 'bone', key: 't' + i, deep: 1, day: 1, by1: '' }); it.held = a; a.carry = it; items.push(it); return it });
      for (let i = 0; i < 15; i++) update(1 / 30); for (let y = 270; y < 450; y += 12) for (let x = -130; x < -60; x += 6) fill(x, y, 14); packPockets(); for (let i = 0; i < 30 * 120; i++) update(1 / 30);
      return things.filter(it => !it.room && !it.held && sample(f, it.x, it.y) <= 0 && nearNav(it.x, it.y) < 0).map(it => [Math.round(it.x), Math.round(it.y)]);
    });
    same(assert, r, []);
  });
  test('scaffolding that does not fit is removed when a room becomes the room for the queen', async ({ run }) => {
    const r = await run(() => {
      wipe(); for (const q of [[0, 200, 27], [6, 259, 30], [27, 193, 34], [-9, 287, 39], [28, 215, 22], [-37, 292, 29], [0, 230, 24], [0, 260, 24], [0, 305, 24]]) dig(...q, 1); rebuildNav(); rebuildRooms(); newAnt('queen', 0, 300); rebuildNav(); const o = rooms[0]; setRole(o, 'bunks', 'large enough');
      const build = () => { for (let p; (p = o.plan.find(p => !p.done));) placeWood(p) }, count = () => wood.reduce((s, v) => s + (v > 0), 0); build(); const before = count(); setRole(o, 'queen', 'deep'); build(); for (let i = 0; i < 30; i++) update(1 / 30); const a = count(), fits = new Set(o.plan.flatMap(p => p.nodes)).size; return { before: before > 0, extra: a - fits };
    });
    same(assert, r, { before: true, extra: 0 });
  });
  test('a ladder has no missing steps after the player fills part of a room', async ({ run }) => {
    const r = await run(() => {
      wipe(); const D = [[0, 200, 23], [-9, 195, 33], [44, 321, 31], [-29, 304, 26], [24, 266, 27], [44, 306, 27]]; for (const q of D) dig(...q, 1); for (let y = 200; y < 320; y += 15) dig(0, y, 24, 1); rebuildNav(); rebuildRooms(); newAnt('queen', 0, 200); rebuildNav(); rooms.forEach(o => setRole(o, 'bunks', 'large enough'));
      const build = () => { for (let p; (p = rooms.flatMap(o => o.plan).find(p => !p.done));) placeWood(p) }, all = () => { const r = []; for (let n = 0; n < N; n++) if (wood[n]) r.push(nx(n) + ',' + ny(n) + (wood[n] === 1 ? ' floor' : ' ladder')); return r.join(' ') };
      build(); queen.px = 9999; fill(15, 285, 14); rebuildNav(); rebuildRooms(); for (const o of rooms) if (!o.role) setRole(o, 'bunks', 'large enough'); build(); const a = all(); wood.fill(0); rooms.forEach(fitOut); build(); const b = all().split(' ').join(' '), A = a.match(/\S+ \S+/g), B2 = b.match(/\S+ \S+/g); return { built: A.length > 10, wrong: A.filter(v => !B2.includes(v)) };
    });
    same(assert, r, { built: true, wrong: [] });
  });
};
