/* Scaffolding: in tall rooms the ants build floors out of twigs, so the upper part of the room can be used.
   Floors are placed on fixed rows, so they still line up after a room changes shape. */

const wood = new Uint8Array(N), planned = new Int32Array(N); let planStamp = 1;   /* wood: 1 floor, 2 ladder */
const STEP = 7, TALL = 100;
function planWood(o) {
  o.plan = []; o.decks = []; if (!o.role || o.bb.b - o.bb.t < TALL) return;
  const mem = new Set(o.nodes), col = x => Math.round((x - X0) / C), row = y => Math.round((y - Y0) / C), under = o.role === 'queen' ? 10 : 6, rows = [];
  for (let j = Math.ceil(row(o.bb.t) / STEP) * STEP; j <= row(o.bb.b); j += STEP) for (let i = col(o.bb.l); i <= col(o.bb.r); i++) {
    if (!mem.has(j * GX + i)) continue; let a = i, b = i, room = 0; while (mem.has(j * GX + b + 1)) b++;
    for (let x = a; x <= b; x++) { let ok = 1; for (let k = -5; k <= under && ok; k++) if (f[(j + k) * GX + x] <= 0) ok = 0; room += ok }
    i = b + 1; if (room < 8) continue;
    /* reach out to the wall, unless it is a doorway */
    const reach = d => { let x = d < 0 ? a : b, k = 0; while (k < 4 && f[j * GX + x + d] > 0) { x += d; k++ } return k < 4 ? x : d < 0 ? a : b }; const A = reach(-1), Z = reach(1), side = (j / STEP) & 1;
    a = A; b = Z; if (b - a > 13) side ? b -= 4 : a += 4; rows.push({ j, a, b, lad: side ? b : a, side });
  }
  const deck = new Set(); for (const r of rows) for (let x = r.a; x <= r.b; x++) deck.add(r.j * GX + x);
  const piece = (k, nodes) => { if (!nodes.length) return; for (const n of nodes) planned[n] = planStamp; o.plan.push({ k, nodes, key: nodes[0], x: nx(nodes[0]), y: ny(nodes[0]), done: nodes.every(n => wood[n] === k), by: null }) };
  for (const r of rows.reverse()) {
    const l = []; for (let j = r.j + 1; j < r.j + 60; j++) { const n = j * GX + r.lad; if (f[n] <= 0 || deck.has(n)) break; l.push(n) } piece(2, l);
    const xs = []; for (let x = r.a; x <= r.b; x++) xs.push(r.j * GX + x); if (r.side) xs.reverse(); for (let k = 0; k < xs.length; k += 3) piece(1, xs.slice(k, k + 3));
  }
  for (const n of deck) if (wood[n] === 1) o.decks.push(n);
  for (const a of ants) if (a.piece) { const p = o.plan.find(p => p.key === a.piece.key && !p.done); if (p) { p.by = a; a.piece = p } }
}
/* everything about a room that depends on its shape and its job */
function fitOut(o) { planWood(o); o.floor = o.ground.concat(o.decks); slots(o) }
/* fit out some rooms again, then remove scaffolding that is in no room's plan */
function refit(list) { planStamp++; for (const o of rooms) if (list.includes(o) || !o.plan) fitOut(o); else for (const p of o.plan) for (const n of p.nodes) planned[n] = planStamp; clearOldWood() }
function clearOldWood() { const { i0, i1, j1 } = navBox(); for (let j = 3; j <= j1; j++) for (let n = j * GX + i0; n <= j * GX + i1; n++) if (wood[n] && planned[n] !== planStamp) { wood[n] = 0; weigh(n); dirtyArea(nx(n) - 30, ny(n) - 10, nx(n) + 30, ny(n) + 40); if (rnd() < .4) puff(nx(n), ny(n), '#c08a4e') } }
const toBuild = () => rooms.filter(o => o.reach && o.plan).flatMap(o => { const p = o.plan.filter(p => !p.done); return p.slice(0, 6 + Math.floor(ants.length / 4)).filter(p => !p.by) });   /* use toPlace(), which keeps this list for a while */
function placeWood(p) {
  const o = rooms.find(o => o.plan && o.plan.includes(p)); if (!o) return false; const at = o.plan.indexOf(p);
  for (const w of [p, ...o.plan.slice(at + 1, at + 3).filter(w => !w.done && !w.by)]) for (const n of w.nodes) { wood[n] = w.k; weigh(n); puff(nx(n), ny(n), pick(['#c08a4e', '#e0b57a']), 1) }
  fitOut(o); dirtyRoom(o); landDirty = true; return true;
}
function paintWood(q, i0, i1, j0, j1) {
  const stick = (x0, y0, x1, y1, w, col) => { q.lineCap = 'round'; q.strokeStyle = INK; q.lineWidth = w + 2; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); q.strokeStyle = col; q.lineWidth = w; q.stroke() }, far = Math.max(0, j0 - 60);
  for (let j = Math.ceil(far / STEP) * STEP; j <= j1; j += STEP) for (let i = Math.max(1, i0 - 6); i <= Math.min(GX - 2, i1 + 6); i++) if (wood[j * GX + i] === 1 && i % 9 === 4) {
    const x = X0 + i * C, y = Y0 + j * C + 3; let k = j + 1; while (k < j + 60 && f[k * GX + i] > 0 && wood[k * GX + i] !== 1) k++; const e = Y0 + k * C; stick(x, y, x + hash(i, j) * 3 - 1.5, e, 2.6, '#8f5f34'); if (e - y > 26) stick(x, y + 13, x + (hash(j, i) > .5 ? 11 : -11), y, 1.8, '#a06c3c');
  }
  for (let j = far; j <= j1; j++) for (let i = Math.max(1, i0 - 6); i <= Math.min(GX - 2, i1 + 6); i++) {
    const n = j * GX + i, x = X0 + i * C, y = Y0 + j * C;
    if (wood[n] === 2) { for (const d of [-3.4, 3.4]) { q.strokeStyle = INK; q.lineWidth = 3.4; q.beginPath(); q.moveTo(x + d, y - 4); q.lineTo(x + d, y + 3); q.stroke(); q.strokeStyle = '#d6a566'; q.lineWidth = 1.7; q.stroke() } q.strokeStyle = '#e8c08a'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(x - 3, y); q.lineTo(x + 3, y); q.stroke() }
    else if (wood[n] === 1 && (wood[n - 1] !== 1 || i === Math.max(1, i0 - 6))) { let e = i; while (wood[j * GX + e + 1] === 1) e++; const w = (e - i) * C + 5; q.fillStyle = '#c98f52'; q.strokeStyle = INK; q.lineWidth = 1.7; q.beginPath(); q.roundRect(x - 2.5, y + 1.5, w, 5, 2.2); q.fill(); q.stroke(); q.strokeStyle = '#a06c3c'; q.lineWidth = 1; q.beginPath(); for (let k = i; k < e; k += 3) { q.moveTo(X0 + k * C, y + 3.4 + hash(k, j) * 1.4); q.lineTo(X0 + k * C + 8, y + 3.4 + hash(j, k) * 1.4) } q.stroke() }
  }
}
const packWood = () => { const l = [], { i0, i1, j1 } = navBox(); let last = 0; for (let j = 2; j <= j1; j++) for (let n = j * GX + i0, e = j * GX + i1; n <= e; n++) if (wood[n]) { l.push(n - last, wood[n]); last = n } return l };
/* wide: how many columns the world had when it was saved */
function unpackWood(l, wide) { let k = 0; for (let i = 0; i < (l || []).length; i += 2) { k += l[i]; const n = (k / wide | 0) * GX + k % wide + (GX - wide) / 2; if (n < N && f[n] > 0) wood[n] = l[i + 1] } }
