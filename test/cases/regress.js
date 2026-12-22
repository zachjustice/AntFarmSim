module.exports = (test, assert) => {
  /* pixel change in the picture made of all canvases */
  const shot = async page => (await page.screenshot()).toString('base64');
  test('digging near the surface shows while the view is still', async ({ run, page }) => {
    const r = await run(async () => {
      for (let i = 0; i < 40; i++) { update(1 / 30); render() }
      const cvs = [...document.querySelectorAll('canvas')].filter(q => q.id === 'farm' || q.id === 'back');
      const X = 90, Y = 100, at = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); for (const k of [document.getElementById('back'), cv]) if (k) q.drawImage(k, 0, 0); return [...q.getImageData((X - V.l) * V.k, (Y - V.t) * V.k, 1, 1).data] };
      const inview = X > V.l && X < V.r && Y > V.t && Y < V.b, a = at(); for (let i = 0; i < 8; i++) dig(X, Y - 10 + i * 3, 18, 1);
      for (let i = 0; i < 60; i++) { update(1 / 30); render() } const b = at(); cam.x += 3; aim(); render(); const c2 = document.createElement('canvas'); return { top: V.t, inview, a, b, moved: at() };
    });
    assert.ok(r.inview); assert.notDeepEqual(r.a, r.b, 'pixel in the new hole did not change: ' + JSON.stringify(r));
  });
  test('a room has all its spots when a small wide spot is next to it', async ({ run }) => {
    const r = await run(() => {
      /* reference: the old rule. Every spot covered by a circle in the core */
      const ref = () => { const { i0, i1, j1 } = navBox(), seen = new Set(), out = []; for (let j = 5; j <= j1; j++) for (let s = j * GX + i0; s <= j * GX + i1; s++) { if (dt[s] < CORE || seen.has(s)) continue; const core = [s]; seen.add(s); for (let h = 0; h < core.length; h++) for (const e of D8) { const m = core[h] + e.d; if (m >= GX * 5 && dt[m] >= CORE && !seen.has(m)) { seen.add(m); core.push(m) } } const set = new Set(); for (const n of core) { const d = dt[n], k = Math.floor(d); for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) if (a * a + b * b <= d * d) { const m = n + b * GX + a; if (m >= 0 && nav[m]) set.add(m) } } if (set.size >= ROOM_MIN) out.push(set) } return out };
      let bad = 0, worst = null, tries = 0, lostRooms = 0;
      for (let k = 0; k < 150; k++) {
        wipeAll(); const x = -100, y = 300; dig(x, y, 23.5 + Math.random() * 2, 1); const an = Math.random() * 6.28, d = 30 + Math.random() * 25; dig(x + Math.cos(an) * d, y + Math.sin(an) * d, 30, 1);
        rebuildNav(); rebuildRooms(); const w = ref(); tries++; if (w.length !== rooms.length) { lostRooms++; continue } let miss = 0; w.forEach((s, i) => { miss += s.size - new Set(rooms[i].nodes).size }); if (miss) { bad++; if (!worst || miss > worst) worst = miss }
      }
      function wipeAll() { f.fill(-6); rooms = []; roomOf.fill(0) }
      return { tries, bad, worst, lostRooms };
    });
    assert.equal(r.bad + r.lostRooms, 0, JSON.stringify(r));
  });
  test('hobby things stay on the floor when the floor is dug lower', async ({ run }) => {
    const r = await run(() => {
      for (let i = 0; i <= 20; i++) dig(-60 - i * 5, 300, 32, 1); rebuildNav(); rebuildRooms(); const o = rooms.find(o => Math.hypot(o.x + 110, o.y - 300) < 30); setRole(o, 'hobby', ''); const gap = () => o.fun.map(s => { let y = s.y - 3; while (sample(f, s.x, y) > 0) y++; return Math.round(y - s.y) });
      const before = gap(); for (let i = 0; i <= 20; i++) dig(-60 - i * 5, 310, 32, 1); rebuildNav(); rebuildRooms(); return { before, after: gap(), role: o.role };
    });
    assert.ok(r.after.length && r.after.every(v => Math.abs(v) <= 4), 'distance to the floor: ' + JSON.stringify(r));
  });
};
