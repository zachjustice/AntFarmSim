module.exports = (test, assert) => {
  test('the note above a dancing ant has no spike', async ({ run }) => {
    const top = await run(() => {
      for (let i = 0; i < 10; i++) dig(-60 + i * 12, 330, 45, 1); rebuildNav(); rebuildRooms(); items = []; foods = []; parts = []; rooms = []; ants = [queen]; const a = newAnt('nurse', 0, 350, { age: 500, bub: 'n', bubT: 1.4 }); a.px = 0; a.py = 350; a.bubT = 1.4; cam.z = 2; cam.x = 0; cam.y = 330; aim(); for (let i = 0; i < 5; i++) render();
      /* highest yellow pixel, measured from the middle of the note head at y = 350 - 23 */
      const x0 = Math.round((3 - 6 - V.l) * V.k), w = Math.round(14 * V.k), y0 = Math.round((300 - V.t) * V.k), h = Math.round(30 * V.k), d = c.getImageData(x0, y0, w, h).data; for (let i = 0; i < d.length; i += 4) if (d[i] > 230 && d[i + 1] > 200 && d[i + 2] < 170 && d[i + 3] > 200) return 327 - (300 + (i / 4 / w | 0) / V.k); return -1;
    });
    assert.ok(top > 7 && top < 11, 'the stem should end about 10 above the head, got ' + top.toFixed(1));
  });
  test('scaffolding is planned again when a tunnel below the ladder is filled and dug again', async ({ run }) => {
    const r = await run(() => {
      const make = () => { for (let i = 0; i <= 24; i++) for (let j = 0; j <= 16; j++) dig(-160 + i * 5, 300 + j * 5, 30, 1); rebuildNav(); rebuildRooms() }; make(); let o = rooms.reduce((a, b) => b.nodes.length > a.nodes.length ? b : a); setRole(o, 'pantry', '');
      const lad = o.plan.filter(p => p.k === 2).sort((a, b) => b.y - a.y)[0], x = lad.x; for (let y = o.bb.b - 10; y < o.bb.b + 170; y += 4) dig(x, y, 13, 1); rebuildNav(); rebuildRooms(); const o2 = rooms.find(q => q.role === 'pantry');
      for (let k = 0; k < 200 && o2.plan.some(p => !p.done); k++) placeWood(o2.plan.find(p => !p.done)); const steps = () => { let n = 0; for (let j = Math.round((lad.y + 10) / C) + 2; j < GY; j++) { const m = nodeAt(x, 0) % GX + j * GX; if (f[m] <= 0) break; n += wood[m] ? 1 : 100 } return n };
      const full = steps(), y = o2.bb.b + 85; for (let d = -8; d <= 8; d += 4) fill(x + d, y, 12); rebuildNav(); rebuildRooms(); const inDirt = o2.plan.reduce((s, p) => s + p.nodes.filter(n => f[n] <= 0).length, 0); for (let d = -8; d <= 8; d += 4) dig(x + d, y, 12, 1); for (let i = 0; i < 40; i++) dig(x, y - 40 + i * 2, 13, 1); rebuildNav(); rebuildRooms();
      const o3 = rooms.find(q => q.role === 'pantry'), missing = o3.plan.reduce((s, p) => s + (p.done ? p.nodes.filter(n => !wood[n]).length : 0), 0); return { bottom: o2.bb.b, y, full, inDirt, missingButDone: missing };
    });
    assert.equal(r.inDirt, 0, 'planned spots inside dirt'); assert.equal(r.missingButDone, 0, 'missing ladder steps that count as built');
  });
};
