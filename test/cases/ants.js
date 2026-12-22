/* Bugs in ants.js and loot.js. Each test sets the situation up directly, so it does not depend on the seed. */
module.exports = (test, assert) => {
  test('the queen settles and lays eggs when a tunnel goes down from the middle of her room', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 100; i++) update(1 / 30); let q = rolesOf('queen')[0]; const x = q.x, y = q.y;
      for (let k = 0; k < 60; k += 4) dig(x + k, y, 28); rebuildNav(); rebuildRooms(); q = rolesOf('queen')[0]; const mid = q.x;
      for (let k = y; k < y + 130; k += 4) dig(mid, k); rebuildNav(); rebuildRooms();
      const e0 = queen.st.eggs; let rested = 0; for (let i = 0; i < 30 * 180; i++) { queen.fed = 1; if (i % 900 === 0) dropFood(60, 'berry'); update(1 / 30); if (i > 1800 && queen.doing !== 'Walking to her room') rested++ }
      return { eggs: queen.st.eggs - e0, rested, doing: queen.doing, room: !!rolesOf('queen').length };
    });
    assert.ok(r.room, 'setup: she has a room'); assert.ok(r.rested > 0 && r.eggs > 2, 'in 3 minutes she laid ' + r.eggs + ' eggs and is still: ' + r.doing);
  });

  test('an ant in a pocket that only touches a tunnel at a corner gets out', async ({ run }) => {
    const r = await run(() => {
      const solid = n => f[n] <= 0; let at = -1;
      for (let j = 12; j < 60 && at < 0; j++) for (let i = 200 + WIDER; i < 440 + WIDER && at < 0; i++) {
        const n = j * GX + i; if (solid(n) || comp[n] !== mainComp) continue; let ok = 1;
        for (let y = 0; y <= 5; y++) for (let x = 0; x <= 5; x++) if ((x || y) && !solid(n + y * GX + x)) ok = 0;
        if (ok) at = n;
      }
      if (at < 0) return { setup: 0 };
      const pocket = []; for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) { const m = at + y * GX + x; f[m] = 1; pocket.push(m) } navDirty = roomsDirty = true; rebuildNav(); rebuildRooms();
      const a = ants.find(a => a.job !== 'queen'), n = pocket[10]; Object.assign(a, { x: nx(n), y: ny(n), px: nx(n), py: ny(n), e: 1, tired: 0, visit: null, carry: null }); a.brain = brain(a);
      let out = 0; for (let i = 0; i < 30 * 60; i++) { update(1 / 30); if (i % 15 === 0) { const s = nearNav(a.x, a.y), q = nearNav(queen.x, queen.y); if (s >= 0 && comp[s] === mainComp && route(s, q)) out = 1 } }
      return { setup: 1, out, doing: a.doing };
    });
    assert.equal(r.setup, 1, 'setup: found a place for the pocket'); assert.equal(r.out, 1, 'after 60 seconds the ant still has no way to the queen: ' + r.doing);
  });

  test('food carried to a pantry that was merged into another room is put in a room that exists', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 30; i++) update(1 / 30); const q = rolesOf('queen')[0], x = q.x, y = q.y; for (let k = 0; k <= 130; k += 4) dig(x + k, y, 10); dig(x + 130, y, 30); rebuildNav(); rebuildRooms();
      const p = rooms.reduce((a, b) => b.x > a.x ? b : a); if (p === q) return { setup: 0 }; for (const o of rooms) if (o.role === 'pantry') setRole(o, 'bunks', 'x'); setRole(p, 'pantry', 'near the entrance');
      const a = ants.find(a => a.job === 'forager'), n = surf(0); free(a); if (a.carry) gone(a.carry); Object.assign(a, { x: nx(n), y: ny(n), px: nx(n), py: ny(n), visit: null }); const it = item('food', a.x, a.y, { kind: 'berry', held: a }); items.push(it); a.carry = it; a.brain = brain(a);
      for (let i = 0; i < 45; i++) update(1 / 30); for (let k = 0; k <= 130; k += 4) dig(x + k, y, 32);   /* open the wall between the two rooms */
      let i = 0; for (; i < 30 * 60 && a.carry === it; i++) update(1 / 30);
      return { setup: 1, merged: !rooms.includes(p), carried: a.carry === it, room: it.room ? it.room.role : null, real: !it.room || rooms.includes(it.room) };
    });
    assert.equal(r.setup, 1); assert.ok(r.merged, 'setup: the pantry is gone'); assert.ok(!r.carried, 'setup: the food was put down'); assert.ok(r.real, 'the food was stored in a ' + r.room + ' that no longer exists');
  });

  const GARDEN = `(role => { for (let i = 0; i < 30; i++) update(1 / 30); dig(-90, 230, 44); for (let k = 0; k <= 1; k += .03) dig(lerp(-90, queen.x, k), lerp(230, queen.y, k)); rebuildNav(); rebuildRooms(); const o = rooms.find(o => o.id === roomOf[nodeAt(-90, 230)]); setRole(o, role, 'deep'); return o })`;
  test('a mushroom is free again when the gardener going to it dies', async ({ run }) => {
    const r = await run(make => {
      const o = eval(make)('garden'); if (!o || !o.shrooms.length || !o.reach) return { setup: 0 }; const a = ants.find(a => a.job === 'digger'); a.next = null; a.job = 'gardener';
      let held = 0; for (let i = 0; i < 3000 && !held; i++) { Object.assign(a, { e: 1, tired: 0, fun: 1, next: null, visit: null }); a.job = 'gardener'; update(1 / 30); held = o.shrooms.some(s => s.by === a) && !a.carry }
      a.age = 1e9; for (let i = 0; i < 60; i++) update(1 / 30);
      return { setup: 1, held, dead: !ants.includes(a), kept: o.shrooms.filter(s => s.by === a).length };
    }, GARDEN);
    assert.equal(r.setup, 1); assert.ok(r.held && r.dead, 'setup: the gardener died on the job'); assert.equal(r.kept, 0, 'a dead ant still has the mushroom reserved');
  });

  test('a picked mushroom is small again even if there was digging while it was being picked', async ({ run }) => {
    const r = await run(make => {
      const o = eval(make)('garden'); if (!o || !o.shrooms.length || !o.reach) return { setup: 0 }; const a = ants.find(a => a.job === 'digger'), keep = () => { for (const b of ants) if (b !== a && b.job === 'gardener') b.job = 'digger'; Object.assign(a, { e: 1, tired: 0, fun: 1, next: null, visit: null, job: 'gardener' }) };
      for (const s of o.shrooms) s.g = .1; const x = o.shrooms[0].x; o.shrooms[0].g = 1;
      foods = []; for (const i of items.slice()) if (i.type === 'food') gone(i); let s = null; for (let i = 0; i < 3000 && !s; i++) { keep(); update(1 / 30); s = a.act === 1 && o.shrooms.find(s => s.by === a) } if (!s || s.x !== x || !canStore()) return { setup: 0, s, x, can: canStore() };
      dig(200, 60, 10); let i = 0; for (; i < 1800 && !a.st.shrooms; i++) { keep(); update(1 / 30) }
      return { setup: 1, picked: a.st.shrooms, g: o.shrooms.find(s => s.x === x).g };
    }, GARDEN);
    assert.equal(r.setup, 1, 'setup'); assert.equal(r.picked, 1, 'setup: the mushroom was picked'); assert.ok(r.g < .5, 'the mushroom was picked but is still fully grown: ' + r.g);
  });

  test('two ants do not use a hobby seat for one after some digging', async ({ run }) => {
    const r = await run(make => {
      const o = eval(make)('hobby'); if (!o || !o.reach) return { setup: 0 }; const s = o.fun.find(s => SEATS[s.kind] === 1 && o.fun.filter(q => q.kind === s.kind).length === 1); if (!s) return { setup: 0 };
      const kind = s.kind, [a, b] = ants.filter(a => a.job === 'digger' || a.job === 'forager'), place = a => { free(a); if (a.carry) gone(a.carry); Object.assign(a, { x: nx(o.mid), y: ny(o.mid), px: nx(o.mid), py: ny(o.mid), fun: .1, hob: kind, visit: null, e: 1, tired: 0 }); a.brain = brain(a) };
      const others = () => { for (const c of ants) { c.visit = null; if (c !== a && c !== b) c.fun = 1 } }; b.fun = 1;
      place(a); let i = 0; for (; i < 300 && a.doing !== PLAYING[kind]; i++) { others(); b.fun = 1; update(1 / 30) } if (a.doing !== PLAYING[kind]) return { setup: 0 };
      dig(200, 60, 10); for (i = 0; i < 6; i++) { others(); b.fun = 1; update(1 / 30) } place(b); let both = 0; for (i = 0; i < 240; i++) { others(); update(1 / 30); if (a.doing === PLAYING[kind] && b.doing === PLAYING[kind]) both = 1 }
      return { setup: 1, both, kind };
    }, GARDEN);
    assert.equal(r.setup, 1); assert.equal(r.both, 0, 'two ants are at the only seat for ' + r.kind);
  });

  test('a new checkers player takes the empty side of the board', async ({ run }) => {
    const r = await run(make => {
      const o = eval(make)('hobby'); if (!o || !o.reach || !o.fun.length) return { setup: 0 }; o.fun = [o.fun[0]]; o.fun[0].kind = 'checkers'; const s = o.fun[0];
      const [a, b, c] = ants.filter(a => a.job === 'digger' || a.job === 'forager'), three = [a, b, c], play = a => a.at === s && a.doing === PLAYING.checkers, place = a => { free(a); if (a.carry) gone(a.carry); Object.assign(a, { x: nx(o.mid), y: ny(o.mid), px: nx(o.mid), py: ny(o.mid), fun: .1, hob: 'checkers', visit: null, e: 1, tired: 0 }); a.brain = brain(a) };
      const step = (n, on, until) => { for (let i = 0; i < n && !until(); i++) { for (const q of ants) { q.visit = null; if (!on.includes(q)) q.fun = 1 } update(1 / 30) } return until() };
      place(a); place(b); if (!step(300, [a, b], () => play(a) && play(b))) return { setup: 0 }; const first = a.x < b.x ? a : b, stay = first === a ? b : a;
      free(first); first.fun = 1; first.brain = brain(first); place(c); stay.fun = 0; if (!step(300, [stay, c], () => play(stay) && play(c))) return { setup: 0 };
      return { setup: 1, gap: Math.abs(stay.x - c.x) };
    }, GARDEN);
    assert.equal(r.setup, 1); assert.ok(r.gap > 10, 'both players stand on the same side, ' + r.gap + ' apart');
  });

  test('a beetle leaves in the end when the entrance it was going to is filled in', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 30; i++) update(1 / 30); for (let k = 0; k <= 1; k += .02) dig(lerp(190, queen.x, k), lerp(-3, queen.y, k)); for (let i = 0; i < 10; i++) update(1 / 30); const old = doors.find(d => d.x < 20), two = doors.length;
      const b = bug = { x: old.x + 140, dir: -1, ph: 0, scare: 0, seen: 0, flee: 0, t: 0 };   /* on its way from the right side to the left entrance */
      for (let y = 6; y < 45; y += 6) for (let x = -60; x <= -5; x += 6) fill(x, y, 14); for (let i = 0; i < 30 * 180 && bug === b; i++) { for (const a of ants) { if (a.job === 'guard') a.job = 'digger'; if (a.next === 'guard') a.next = null } update(1 / 30) }   /* no guard catches it */
      return { two, left: doors.length, there: bug === b, x: b.x, wish: wish() };
    });
    assert.equal(r.two, 2, 'setup: two entrances'); assert.equal(r.left, 1, 'setup: one entrance left'); assert.ok(!r.there, `after 3 minutes the beetle is still walking away at x ${Math.round(r.x)}, and the message is: ${r.wish}`);
  });

  test('the hungry message stops when the starving forager has eaten outside', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 8; i++) { const o = rolesOf('queen')[0], e = item('food', o.x, o.y, { kind: 'berry' }); items.push(e); put(o, e) } foods = []; const a = ants.find(a => a.job === 'forager'), n = surf(60); if (a.carry) gone(a.carry); free(a);
      Object.assign(a, { x: nx(n), y: ny(n), px: nx(n), py: ny(n), e: 1, starve: 40, tired: 0, fun: 1 }); dropFood(80, 'berry', { y: 0, falling: 0, known: 1 }); a.brain = brain(a); a.e = .5;
      let ate = 0; for (let i = 0; i < 1800 && !ate; i++) { for (const b of ants) { b.visit = null; b.next = null; if (b !== a) { b.e = 1; b.starve = 0 } } update(1 / 30); ate = a.carry && a.carry.type === 'food' && a.e >= .89 }
      return { ate: !!ate, e: a.e, starve: a.starve, wish: wish() };
    });
    assert.ok(r.ate, 'setup: the forager took a bite'); assert.notEqual(r.wish, 'The ants are hungry. Drop some food.');
  });

  test('a colony still gets food when the only food outside is too far away', async ({ run }) => {
    const r = await run(() => {
      for (let x = 60; x < 330; x += 4) dig(x, 190, 11); rebuildNav(); rebuildRooms(); foods = []; for (const i of items.slice()) if (i.type === 'food') gone(i);
      dropFood(560, 'berry', { y: 0, falling: 0 }); const far = foods[0].x; let got = 0; for (let i = 0; i < 30 * 300 && !got; i++) { update(1 / 30); got = items.some(i => i.type === 'food') }
      return { far, range: forageRange(), door: doors[0].x, got, wish: wish() };
    });
    assert.ok(r.far - r.door > r.range + 105, 'setup: the food is out of range'); assert.ok(r.got, 'no food at all in 5 minutes. Message: ' + r.wish);
  });

  test('ants do not take food from a pile that was removed', async ({ run }) => {
    const r = await run(() => {
      foods = []; dropFood(60, 'berry', { y: 0, falling: 0, known: 1 }); const q = foods[0]; let a = null; for (let i = 0; i < 3000 && !a; i++) { update(1 / 30); a = ants.find(b => b.goal === q) } if (!a || q.n !== q.max) return { setup: 0 };
      for (let i = 0; i < 40; i++) dropFood(-200, 'seed', { y: 0, falling: 0 }); const there = foods.includes(q), n = q.n; for (let i = 0; i < 900; i++) update(1 / 30);
      return { setup: 1, there, took: n - q.n };
    });
    assert.equal(r.setup, 1); assert.equal(r.there, false, 'setup: the pile was removed'); assert.equal(r.took, 0, 'ants took food from a pile that is gone');
  });

  test('larvae that are sealed off do not stop the queen from laying', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 30; i++) update(1 / 30); dig(-150, 230, 30); for (let k = 0; k < 140; k += 4) dig(queen.x + k, queen.y, 34); rebuildNav(); rebuildRooms(); for (const i of items.slice()) if (isBrood(i)) gone(i);
      for (let i = 0; i < 12; i++) items.push(item('larva', -160 + i * 2, 235, { fall: 1 })); const e0 = queen.st.eggs, cap = popCap() - ants.length, sealed = comp[nodeAt(-150, 230)] !== mainComp;
      for (let i = 0; i < 30 * 120; i++) { queen.fed = 1; update(1 / 30) } return { sealed, eggs: queen.st.eggs - e0, ants: ants.length, cap };
    });
    assert.ok(r.sealed && r.cap >= 14, 'setup: space for ' + r.cap + ', sealed ' + r.sealed); assert.ok(r.eggs > 0, 'the queen laid no eggs in 2 minutes with ' + r.ants + ' ants');
  });

  test('an ant does not pick up treasure that has fallen far away from it', async ({ run }) => {
    const r = await run(make => {
      const o = eval(make)('treasure'), q = rolesOf('queen')[0], x = q.x + 30, it = item('loot', x, q.y, { kind: 'coin', key: 'x', fall: 1, deep: 1, day: 1, by1: '' }); items.push(it); let a = null;
      for (let i = 0; i < 6000 && !a; i++) { update(1 / 30); if (it.held) dropHere(it.held); it.skip = 0; if (it.by && hyp(it.by, it) > 60) a = it.by; else if (it.by) free(it.by) } if (!a) return { setup: 0 };
      for (let y = it.y; y < it.y + 170; y += 4) dig(x, y); let gap = 0, fell = it.y; for (let i = 0; i < 3000 && !it.held; i++) { const d = new Map(ants.map(b => [b, hyp(b, it)])); update(1 / 30); if (it.held) gap = d.get(it.held) }
      return { setup: 1, fell: it.y - fell, gap, held: !!it.held };
    }, GARDEN);
    assert.equal(r.setup, 1); assert.ok(r.held, 'setup: it was picked up'); assert.ok(r.gap < 45, 'the ant picked it up from ' + Math.round(r.gap) + ' away');
  });

  test('the queen keeps a room when hers is split and she is in the smaller part', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 100; i++) update(1 / 30); const q = rolesOf('queen')[0], y = q.y; for (let k = 0; k < 90; k += 4) dig(q.x + k, y, 30); for (let i = 0; i < 20; i++) update(1 / 30);
      const wall = queen.px + 30; for (let k = y - 60; k < y + 60; k += 5) fill(wall, k, 11); packPockets(); rebuildRooms(); const own = rooms.find(o => o.id === roomOf[nodeAt(queen.x, queen.y)]), split = rooms.length > 2;
      let has = 0; for (let i = 0; i < 30 * 120; i++) { queen.fed = 1; if (i % 900 === 0) dropFood(0); update(1 / 30); if (rolesOf('queen').length) has = 1 }
      return { split: split && !!own, has, doing: queen.doing, rooms: rooms.map(o => o.role + (o.reach ? '' : ' (cut off)')).join(', ') };
    });
    assert.ok(r.split, 'setup: the room was split and she stands in a room'); assert.ok(r.has, `after 2 minutes she is still: ${r.doing}. Rooms: ${r.rooms}`);
  });

  test('ants get hungry when all the stored food is sealed off', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i < 30; i++) update(1 / 30); dig(-150, 230, 30); rebuildNav(); rebuildRooms(); for (const i of items.slice()) if (i.type === 'food') gone(i); for (let i = 0; i < 6; i++) items.push(item('food', -160 + i * 4, 235, { kind: 'berry', fall: 1 }));
      const sealed = comp[nodeAt(-150, 230)] !== mainComp; for (const a of ants) a.e = .4; let hungry = 0; for (let i = 0; i < 30 * 600; i++) { foods = []; update(1 / 30); if (wish() === 'The ants are hungry. Drop some food.') hungry = 1 }
      return { sealed, hungry, low: Math.min(...ants.map(a => a.e)), food: items.filter(i => i.type === 'food').length };
    });
    assert.ok(r.sealed && r.food === 6, 'setup: nobody ate'); assert.ok(r.hungry, 'after 10 minutes without food no ant is hungry. Lowest energy: ' + r.low.toFixed(2));
  });
};
