/* large colonies */
module.exports = (test, assert) => {
  const fill = n => { for (let x = -500; x < 500; x += 6) { dig(x, 260, 13, 1); dig(x, 420, 13, 1) } for (let y = 190; y < 420; y += 6) dig(48, y, 13, 1); for (let x = -450; x < 500; x += 90) for (const y of [300, 460]) dig(x, y, 30, 1); rebuildNav(); peak = n; rebuildRooms(); const jobs = ['nurse', 'digger', 'forager', 'cleaner', 'gardener', 'guard']; while (ants.length < n) { const p = tunnels[ants.length * 97 % tunnels.length]; newAnt(jobs[ants.length % 6], nx(p), ny(p), { age: ants.length * 7 % 1500 }) } for (let i = 0; i < 60; i++) update(1 / 30) };
  test('a crowd looks the same as ants drawn one at a time', async ({ run }) => {
    await run(fill, 700); const r = await run(() => {
      const out = {}; for (const z of [.45, 1, 1.8]) {
        cam.x = 0; cam.y = 300; cam.z = z; cam.zoomed = -1e9; aim(); const shot = at => { crowdAt = () => at; for (let i = 0; i < 12; i++) render(); const was = many; return [was, c.getImageData(0, 0, cv.width, cv.height).data] }, [m1, a] = shot(1e9), [m2, b] = shot(1); let bad = 0, ink = 0;
        /* compare average colors of 8 x 8 blocks, because turned pictures differ by a fraction of a pixel */
        for (let y = 0; y + 8 <= cv.height; y += 8) for (let x = 0; x + 8 <= cv.width; x += 8) { let d = 0, k = 0; for (let q = 0; q < 3; q++) { let s = 0, t = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const n = ((y + j) * cv.width + x + i) * 4; s += a[n + q] * a[n + 3]; t += b[n + q] * b[n + 3]; k += a[n + 3] } d = Math.max(d, Math.abs(s - t) / 16320) } if (k > 2000) ink++; if (d > 45) bad++ } out[z] = [m1, m2, ink, bad];
      } return out;
    });
    for (const z in r) { const [m1, m2, ink, bad] = r[z]; assert.ok(!m1 && m2 && ink > 300, 'setup: ' + r[z]); assert.ok(bad < ink * .08, `at zoom ${z}, ${bad} of ${ink} blocks look different`) }
  });
  test('ants that come into view are standing on something', async ({ run }) => {
    await run(fill, 1500); const r = await run(() => {
      cam.z = 1.6; cam.y = -1e4; aim(); for (let i = 0; i < 90; i++) update(1 / 30); const away = ants.filter(a => a.far).length; cam.y = 420; aim(); update(1 / 30); let n = 0, bad = 0;
      for (const a of ants) if (a.x > V.l && a.x < V.r && a.y > V.t && a.y < V.b && !a.carry) { n++; if (a.far || !wood[nodeAt(a.x, a.y)] && sample(f, a.px - a.ux * 6, a.py - a.uy * 6) > 1.5) bad++ } return { away, n, bad };
    });
    assert.ok(r.away > 500 && r.n > 50, 'setup: ' + JSON.stringify(r)); assert.ok(r.bad <= r.n * .05, `${r.bad} of ${r.n} ants are floating or did not get a turn`);
  });
  test('a big colony keeps working when nobody is looking at it', { timeout: 120000 }, async ({ run }) => {
    await run(fill, 2500); const r = await run(() => {
      cam.y = -1e4; aim(); peak = 2500; for (const o of rolesOf('queen')) for (let i = 0; i < 6; i++) { const it = item('food', o.x, o.y, { kind: 'berry' }); items.push(it); put(o, it) } const at = new Map(ants.map(a => [a, a.x + ',' + a.y])), done = () => ants.reduce((s, a) => s + a.st.food + a.st.fed + a.st.dirt, 0), d0 = done();
      for (let i = 0; i < 30 * 90; i++) { if (i % 300 === 0) dropFood(rnd(-200, 200)); update(1 / 30) } const still = ants.filter(a => at.get(a) === a.x + ',' + a.y).length; return { still, n: ants.length, work: done() - d0, bad: ants.filter(a => !isFinite(a.x + a.y + a.px + a.py + a.e)).length, wrong: items.filter((it, i) => it.dead || it.held && it.held.carry !== it).length, used: rooms.filter(o => o.used !== o.items.filter(Boolean).length).length };
    });
    assert.equal(r.bad, 0); assert.equal(r.wrong, 0, 'items that are gone or lost'); assert.equal(r.used, 0, 'rooms with a wrong item count'); assert.ok(r.still < r.n * .02, `${r.still} of ${r.n} ants never moved`); assert.ok(r.work > 20, 'only ' + r.work + ' jobs were done');
  });
};
