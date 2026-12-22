module.exports = (test, assert) => {
  test('a new colony runs for 5 minutes', async ({ run }) => {
    const r = await run(() => { for (let i = 0; i < 9000; i++) { if (i % 900 === 0) dropFood(100); update(1 / 30) } render(); hud(); return { ants: ants.length, bad: ants.filter(a => !isFinite(a.px + a.py + a.x + a.y)).length } });
    assert.equal(r.bad, 0); assert.ok(r.ants > 10, 'the colony should grow, got ' + r.ants);
  });
  test('a colony is the same after saving and loading', async ({ run }) => {
    const [a, b] = await run(() => { for (let i = 0; i < 60; i++) dig(48 + i * 2, 190 + i * 2, 16); for (let i = 0; i < 6000; i++) update(1 / 30); const sum = () => ({ ants: ants.map(a => a.name + a.job).join(), rooms: rooms.map(o => o.role).join(), loot: items.filter(i => i.type === 'loot').length, open: f.reduce((s, v) => s + (v > 0), 0) }); const x = sum(); restore(JSON.parse(JSON.stringify(pack()))); return [x, sum()] });
    assert.deepEqual(b, a);
  });
};
