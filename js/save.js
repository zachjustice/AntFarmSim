/* Colonies are kept in localStorage: one small index, plus one entry per colony. */

const mem = new Map(), unsaved = new Set(); let canSave = true;
const store = {
  get(k) { if (unsaved.has(k)) return mem.get(k); try { const v = localStorage.getItem(k); if (v !== null) return JSON.parse(v) } catch { } return mem.get(k) ?? null },
  set(k, v) { mem.set(k, v); try { localStorage.setItem(k, JSON.stringify(v)); unsaved.delete(k) } catch { unsaved.add(k) } canSave = !unsaved.size },
  del(k) { mem.delete(k); unsaved.delete(k); canSave = !unsaved.size; try { localStorage.removeItem(k) } catch { } }
};
const INDEX = 'antfarm:index', slotKey = id => 'antfarm:colony:' + id, OLD = 'pocket-ant-farm-1', R = Math.round, R2 = v => Math.round(v * 100) / 100;
const PLACES = ['Crumb Hill', 'Acorn Row', 'Thimble Town', 'Pebble End', 'Clover Bottom', 'Biscuit Hollow', 'Root Street', 'Puddle Bank', 'Mossy Gap', 'Turnip Heights', 'Button Bay', 'Dandelion Down', 'Beetle’s Rest', 'Muffin Mound'];
let colony = { id: '', name: '' }, did = {};
const index = () => { const i = store.get(INDEX); return i && Array.isArray(i.list) ? i : { cur: '', list: [] } };
const dayNo = () => Math.floor(clock / 300) + 1;

/* the dug area as run-length text: 25 levels, A (solid) to Y (open), each followed by its run */
let dirtText = null;                            /* kept until the dirt changes */
function packDirt() {
  if (dirtText) return dirtText;
  const i0 = clamp(Math.floor((ext.l - X0) / C) - 4, 0, GX - 1), i1 = clamp(Math.ceil((ext.r - X0) / C) + 4, 0, GX - 1), j1 = clamp(Math.ceil((ext.b - Y0) / C) + 4, 2, GY - 1);
  const out = []; let last = -99, run = 0; const flush = () => { if (run) out.push(String.fromCharCode(77 + Math.max(-12, Math.min(12, last > 0 ? Math.max(1, Math.ceil(last * 2)) : Math.floor(last * 2)))) + (run > 1 ? run : '')) };
  for (let j = 2; j <= j1; j++) for (let n = j * GX + i0, e = j * GX + i1; n <= e; n++) { const v = f[n]; if (v === last) run++; else { flush(); last = v; run = 1 } } flush(); const s = out.join('');
  return dirtText = { x: X0 + i0 * C, w: i1 - i0 + 1, h: j1 - 1, s };
}
function eachDirt(d, fn) { let n = 0; for (const m of d.s.matchAll(/([A-Y])(\d*)/g)) { const v = (m[1].charCodeAt(0) - 77) / 2; for (let k = +(m[2] || 1); k--; n++) fn(n % d.w, n / d.w | 0, v) } }
/* the zeros at the end are left out */
const short = st => { const l = Object.values(st); while (l.length && !l[l.length - 1]) l.pop(); return l };
function pack() {
  if (navDirty) rebuildNav(); if (roomsDirty) rebuildRooms();
  return {
    v: 2, name: colony.name, dirt: packDirt(), ext: { ...ext }, clock: R(clock), day, did, menuI, peak, digs, cam: [R(cam.x), R(cam.y), R2(cam.z)],
    mound: [...mound].reduce((o, m, i) => { if (m > .1) o.push(R(X0 + i * C), R(m * 10) / 10); return o }, []),
    ants: ants.map(a => [a.job, R(a.x), R(a.y), R(a.age), R(a.life), R2(a.e), R2(a.fed), a.name, a.mine, short(a.st), a.hob, R2(a.fun)]),
    rooms: rooms.map(o => { const n = roomOf[o.mid] === o.id && f[o.mid] > 0 ? o.mid : o.nodes.find(n => roomOf[n] === o.id && f[n] > 0) ?? o.mid; return [nx(n), ny(n), o.role, o.why, o.look ?? o.id, o.shrooms.map(s => R2(s.g))] }),
    items: items.filter(i => !i.top).map(i => [i.type, R(i.x), R(i.y), R(i.t), i.fed, i.kind || 0, ...(i.type === 'loot' ? [[i.key, i.deep, i.day, i.by1]] : [])]), taken: [...taken], wide: GX, wood: packWood(), foods: foods.map(q => [q.kind, R(q.x), q.n, q.known])
  };
}
function saveNow() {
  if (!colony.id || !queen) return; store.set(slotKey(colony.id), pack());
  const ix = index(); let e = ix.list.find(c => c.id === colony.id); if (!e) ix.list.push(e = { id: colony.id }); Object.assign(e, { name: colony.name, ants: ants.length, day: dayNo(), at: Date.now() }); ix.cur = colony.id; store.set(INDEX, ix);
}

function wipe() {
  dirtText = null; dug.all = true;
  closeCard(); closeFind();
  items = []; foods = []; ants = []; nearby = []; rooms = []; doors = []; tunnels = []; parts = []; trail = []; queen = bug = shaft = stroke = follow = null; bugT = 90; seedT = 30; roomId = 1; crumbs = digs = peak = settled = clock = sealT = navT = 0; day = .3; lackT = 0;
  taken = new Set(); wood.fill(0); W.fill(1); forgetTrees(); mound.fill(0); hole.fill(0); roomOf.fill(0); nav.fill(0); known.fill(0); comp.fill(0); dt.fill(0); for (let n = 0; n < N; n++) f[n] = clamp(-ny(n) - .01, -DEEP, DEEP);
  Object.assign(ext, { l: 0, r: 0, b: 0 }); Object.assign(B, { l: 0, r: 0, b: 0 }); growWorld(); dropTiles();
}
/* saves made before the text was simplified */
const WHY = { 'deep and safe': 'deep', 'a short haul from the entrance': 'near the entrance', 'dry, with space to stack': 'at a middle depth', 'right by the queen': 'near the queen', 'warm and calm': 'the best room available', 'roomy enough for a crowd': 'large enough', 'well away from the queen': 'far from the queen', 'got space to have some fun': 'large enough', 'safely away from the door': 'away from the entrance', 'deep and damp': 'deep', 'closest to the entrance': 'near the entrance', 'time we had some fun': 'a spare room', 'where the loot fits best': 'a spare room', 'a replacement for the one that got filled in': 'replacing a room that was filled in' };
/* read a saved colony; v1 is the first version of the game, which stored every dig */
function restore(d) {
  wipe();
  if (d.v === 1) for (let i = 0; i < d.digs.length; i += 3) dig(d.digs[i], d.digs[i + 1], d.digs[i + 2], 1);
  else { const g = Math.round((d.dirt.x - X0) / C); eachDirt(d.dirt, (i, j, v) => { const n = (j + 2) * GX + g + i; if (n < N) f[n] = v }); Object.assign(ext, d.ext) }
  taken = new Set(d.taken || []); unpackWood(d.wood, d.wide || 641);
  growWorld();
  /* the area must include every saved ant and food, even if the window is smaller now */
  for (const x of [...d.ants.map(a => a[1]), ...d.foods.map(q => q[1])]) { B.l = Math.max(X0 + 40, Math.min(B.l, x - 20)); B.r = Math.min(-X0 - 40, Math.max(B.r, x + 20)) }
  for (let i = 0; i < d.mound.length; i += 2) mound[clamp(d.v === 1 ? d.mound[i] + (-1000 - X0) / C : Math.round((d.mound[i] - X0) / C), 0, GX - 1)] = d.mound[i + 1];
  clock = d.clock || 0; day = d.day ?? .3; menuI = d.menuI || 0; digs = d.digs.length ? d.digs.length / 3 : d.digs || 0; Object.keys(d.did || {}).forEach(seen); lackT = clock;
  rebuildNav(); const keepWood = wood.slice(); rebuildRooms(); for (let n = 0; n < N; n++) if (keepWood[n]) wood[n] = keepWood[n];
  for (const [x, y, r, w, id, gs] of d.rooms) { const o = rooms.find(o => o.id === roomOf[nodeAt(x, y)]); if (o && ROLE[r]) { o.role = r; o.why = WHY[w] || w; if (id) o.look = id; fitOut(o); (gs || []).forEach((g, i) => { if (o.shrooms[i]) o.shrooms[i].g = g }) } } clearOldWood();
  for (const [j, x, y, age, life, e, fed, name, mine, st, hob, fun] of d.ants) if (JOB[j]) { const s = NOSTATS(); if (st) Object.keys(s).forEach((k, i) => s[k] = st[i] || 0); newAnt(j, x, y, { age, life: d.v === 1 ? life * 2 : life, e, fed, name: name || '', mine: mine || 0, st: s, doing: 'Waiting', hob: HOBBY.includes(hob) ? hob : pick(HOBBY), fun: fun ?? rnd(.4, 1) }) }
  if (!queen) throw Error('no queen'); peak = Math.max(d.peak || 0, ants.length); rebuildNav();
  for (const [t, x, y, age, fed, kind, more] of d.items) { if (t === 'twig' || t === 'loot' && !FIND[kind]) continue; const it = item(t, x, y, { t: age, fed, fall: 1, kind: kind || undefined, ...(more ? { key: more[0], deep: more[1], day: more[2], by1: more[3] } : {}) }); items.push(it); const o = rooms.find(o => o.id === roomOf[nodeAt(x, y)]); if (o && o.role && belongs(o, it)) put(o, it) }
  for (const [k, x, n, kn] of d.foods) if (FOOD[k]) dropFood(x, k, { n, known: kn, y: -moundAt(x), falling: 0 });
  unbury(); sweepFinds(); parts = []; if (d.cam) [cam.x, cam.y, cam.z] = d.cam; else homeCam(); aim();
}
function begin() {
  wipe(); const line = (p, r) => { for (let i = 0; i + 3 < p.length; i += 2) { const n = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 4); for (let k = 0; k <= n; k++) dig(lerp(p[i], p[i + 2], k / n), lerp(p[i + 1], p[i + 3], k / n), r, 1) } };
  line([-34, -3, -38, 40, -22, 76, 8, 106, 30, 140, 48, 176], TUN); line([28, 186, 40, 182, 72, 184, 86, 190], 25); line([-22, 78, -56, 92, -84, 104], TUN); line([-98, 112, -76, 114], 23);
  rebuildNav(); rebuildRooms(); sweepFinds(); const q = rooms.find(o => o.y > 150) || rooms[0]; q.role = 'queen'; q.why = 'deep'; fitOut(q);
  newAnt('queen', 56, 195, { age: 999, e: 1, fed: .8 }); const spots = Array.from({ length: 60 }, (_, i) => nodeAt(-30 + i, 60 + i * 2)).filter(n => nav[n]);
  ['nurse', 'nurse', 'nurse', 'digger', 'forager', 'forager', 'forager', 'digger', 'forager'].forEach((j, i) => { const n = i < 3 ? pick(q.floor) : i > 4 ? surf(rnd(-120, 120)) : pick(spots); newAnt(j, nx(n), ny(n), { age: 120 + i * 90 }) });
  peak = ants.length; rebuildNav();
  for (let i = 0; i < 4; i++) { const e = item(i < 2 ? 'egg' : i < 3 ? 'larva' : 'pupa', q.x, q.y, { t: rnd(12) }); items.push(e); put(q, e) } for (let i = 0; i < 4; i++) { const e = item('food', q.x, q.y, { kind: 'seed' }); items.push(e); put(q, e) }
  for (let i = 0; i < 3; i++) items.push(item('dirt', [-60, -20, 20][i], [92, 70, 120][i], { fall: 1 })); for (let i = 0; i < 14; i++) heap(-34 + pick([-1, 1]) * rnd(26, 58), 4);
  dropFood(92, 'berry', { y: -moundAt(92), falling: 0 }); homeCam();
}

/* ───────── colonies ───────── */
const newId = () => Date.now().toString(36) + (Math.random() * 1296 | 0).toString(36);
function newColony() { saveNow(); const used = index().list.map(c => c.name), l = PLACES.filter(p => !used.includes(p)); colony = { id: newId(), name: l.length ? pick(l) : 'Colony ' + (used.length + 1 + Array.from(used, (_, i) => i).find(i => !used.includes('Colony ' + (used.length + 1 + i)))) }; begin(); saveNow() }
function openColony(id, d = store.get(slotKey(id))) {
  const e = index().list.find(c => c.id === id); colony = { id, name: (d && d.name) || (e && e.name) || pick(PLACES) };
  try { if (!d) throw Error('missing'); restore(d) } catch (err) { console.warn('Could not read that colony, starting it over', err); if (d) store.set(slotKey(id) + ':unreadable', d); begin() } saveNow();
}
function deleteColony(id) { const ix = index(); ix.list = ix.list.filter(c => c.id !== id); store.set(INDEX, ix); store.del(slotKey(id)); if (id !== colony.id) return; colony = { id: '', name: '' }; const n = ix.list.sort((a, b) => b.at - a.at)[0]; n ? openColony(n.id) : newColony() }
