/* Treasure: things buried in the soil that drop into the tunnel when you dig them up. */

const disc = (q, x, y, r, col) => { q.fillStyle = col; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill() };
const FIND = {
  bone: { n: 'Old bone', say: 'Too big for soup. The cleaners have asked about it twice.', draw(q) { q.strokeStyle = '#f6ead2'; q.lineWidth = 5; q.beginPath(); q.moveTo(-12, 0); q.lineTo(12, 0); q.stroke(); for (const [a, b] of [[-14, -3], [-14, 3], [14, -3], [14, 3]]) disc(q, a, b, 4, '#f6ead2') } },
  button: { n: 'Blue button', say: 'Came off a coat about four hundred ants tall. Four holes, no explanation.', draw(q) { disc(q, 0, 0, 9, '#4fb6c9'); q.strokeStyle = '#2f8ea3'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, 6.3, 0, TAU); q.stroke(); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) disc(q, a, b, 1.1, INK) } },
  brick: { n: 'Toy brick', say: 'Clicks onto other bricks. The ants have only found one, so this is a theory.', draw(q) { q.fillStyle = '#ee8a86'; for (const x of [-9, -3, 3, 9]) q.fillRect(x - 1.8, -8, 3.6, 4); q.fillStyle = '#c94f4f'; q.beginPath(); q.roundRect(-14, -5, 28, 11, 2); q.fill() } },
  marble: { n: 'Pink marble', say: 'Rolls beautifully. Three ants had to stop it the first time.', draw(q) { disc(q, 0, 0, 8.5, '#ff8fb0'); q.fillStyle = '#d6336c'; q.beginPath(); q.ellipse(1, 1, 6.8, 2.3, .7, 0, TAU); q.fill(); disc(q, -3, -3.6, 2, '#fff') } },
  coin: { n: 'Lucky penny', say: 'Worth one cent, or everything, depending on your size.', draw(q) { disc(q, 0, 0, 9, '#b8692f'); disc(q, 0, 0, 7, '#d98a48'); q.fillStyle = '#8f4a1e'; q.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.9 : 4.4, a = i / 10 * TAU - TAU / 4; q.lineTo(Math.cos(a) * r, Math.sin(a) * r) } q.fill() } },
  shell: { n: 'Spiral shell', say: 'Somebody very slow used to live here. Hold it close and you can hear dirt.', draw(q) { q.strokeStyle = '#e9b7a0'; q.lineWidth = 4; q.beginPath(); for (let t = 0; t < 12; t += .3) { const r = 1 + t * .8; q.lineTo(Math.cos(t) * r, Math.sin(t) * r) } q.stroke() } },
  key: { n: 'Brass key', say: 'Opens something, somewhere. The guards have tried it on every wall.', draw(q) { q.strokeStyle = '#f0c040'; q.lineWidth = 3.4; q.beginPath(); q.arc(-9, 0, 5.5, 0, TAU); q.moveTo(-3, 0); q.lineTo(14, 0); q.moveTo(9, 0); q.lineTo(9, 5); q.moveTo(13, 0); q.lineTo(13, 6); q.stroke() } },
  fossil: { n: 'Trilobite', say: 'Older than ants, which the queen does not like hearing.', draw(q) { q.fillStyle = '#d9c7a0'; q.beginPath(); q.ellipse(0, 0, 13, 8.5, 0, 0, TAU); q.fill(); q.strokeStyle = '#a58d63'; q.lineWidth = 1.8; q.beginPath(); for (let i = -9; i <= 9; i += 3.6) { const h = 8 * Math.sqrt(1 - i * i / 170); q.moveTo(i, -h); q.quadraticCurveTo(i + 2, 0, i, h) } q.moveTo(-12, 0); q.lineTo(12, 0); q.stroke() } },
  ring: { n: 'Lost ring', say: 'Someone looked for this for a whole afternoon. The nurses use it as a paddling pool.', draw(q) { q.strokeStyle = '#ffd35c'; q.lineWidth = 3; q.beginPath(); q.arc(0, 2, 7.5, 0, TAU); q.stroke(); q.fillStyle = '#ff6b8b'; q.beginPath(); q.moveTo(-4.5, -8); q.lineTo(4.5, -8); q.lineTo(0, -2.5); q.fill(); q.beginPath(); q.moveTo(-4.5, -8); q.lineTo(-2.4, -11); q.lineTo(2.4, -11); q.lineTo(4.5, -8); q.fill() } },
  gem: { n: 'Diamond', say: 'The shiniest thing in the colony. Ants queue up just to see their own faces.', draw(q) { q.fillStyle = '#7fe0d2'; q.beginPath(); q.moveTo(-9, -4); q.lineTo(-5, -10); q.lineTo(5, -10); q.lineTo(9, -4); q.lineTo(0, 9); q.fill(); q.fillStyle = '#c9fff3'; q.beginPath(); q.moveTo(-9, -4); q.lineTo(-5, -10); q.lineTo(0, -4); q.lineTo(0, 9); q.fill() } },
  watch: { n: 'Pocket watch', say: 'Stopped at ten past four. Still right twice a day, which beats most ants.', draw(q) { q.strokeStyle = '#e0b23a'; q.lineWidth = 2; q.beginPath(); q.arc(0, -11.5, 2.6, 0, TAU); q.stroke(); disc(q, 0, 0, 9.5, '#e0b23a'); disc(q, 0, 0, 7.2, '#fff8e6'); q.strokeStyle = INK; q.lineWidth = 1.4; q.beginPath(); q.moveTo(3.6, 2); q.lineTo(0, 0); q.lineTo(1.4, -5); q.stroke() } },
  tooth: { n: 'Dinosaur tooth', say: 'Whoever lost this did not need to chew their food twice.', draw(q) { q.fillStyle = '#f3e3bd'; q.beginPath(); q.moveTo(-8, -10); q.quadraticCurveTo(0, -13, 8, -10); q.quadraticCurveTo(8, 3, -3, 13); q.quadraticCurveTo(-1, 1, -8, -10); q.fill(); q.fillStyle = '#b98f5a'; q.beginPath(); q.moveTo(-8, -10); q.quadraticCurveTo(0, -13, 8, -10); q.lineTo(7.6, -6); q.quadraticCurveTo(0, -9, -6, -6); q.fill() } }
};
const SHALLOW = ['bone', 'button', 'brick', 'marble', 'coin'], MIDDLE = ['shell', 'key', 'fossil', 'ring'], DEEPEST = ['gem', 'watch', 'tooth'];

/* one thing may be buried in each patch of ground; `taken` remembers the ones already dug up */
let taken = new Set(); const onFind = [];
function findAt(i, j) {
  const h = hash(i + 31, j + 71), x = (i + .15 + hash(i, j + 5) * .7) * 230, y = (j + .2 + hash(i + 9, j) * .6) * 210; if (y < 105 || h < .25) return null;
  const any = hash(i + 17, j + 3) > .8, pool = [...SHALLOW, ...(any || y > 260 ? MIDDLE : []), ...(any || y > 640 ? DEEPEST : []), ...(y > 640 ? DEEPEST : [])]; return { x, y, kind: pool[hash(i + 3, j + 13) * pool.length | 0], key: i + ',' + j, tilt: h * 5 - 2.5 };
}
function eachFind(l, t, r, b, fn) { for (let j = Math.max(0, Math.floor(t / 210)); j <= Math.floor(b / 210); j++) for (let i = Math.floor(l / 230); i <= Math.floor(r / 230); i++) { const q = findAt(i, j); if (q && !taken.has(q.key) && q.x >= l && q.x <= r && q.y >= t && q.y <= b) fn(q) } }
function unearth(q, quiet) {
  taken.add(q.key); const it = item('loot', q.x, q.y, { kind: q.kind, key: q.key, fall: 1, deep: Math.round(q.y / 10), day: dayNo(), by1: '' }); items.push(it); dirtyArea(q.x - 26, q.y - 26, q.x + 26, q.y + 26);
  if (!quiet) { for (let k = 0; k < 12; k++) puff(q.x + rnd(-9, 9), q.y + rnd(-9, 9), pick(['#ffe08a', '#fff', '#ffd02e']), 1); onFind.forEach(h => h(it)) }
}
const digUp = (x, y, r) => eachFind(x - r - 8, y - r - 8, x + r + 8, y + r + 8, q => { if (Math.hypot(q.x - x, q.y - y) < r + 7) unearth(q) });
/* older saves dug straight past treasure, so hand it over now */
const sweepFinds = () => eachFind(ext.l - 20, 0, ext.r + 20, ext.b + 20, q => { if (sample(f, q.x, q.y) > -4) unearth(q, 1) });
const lootKinds = () => new Set(items.filter(i => i.type === 'loot').map(i => i.kind)).size;
