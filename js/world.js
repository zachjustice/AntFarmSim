/* The dirt, the paths through it, the rooms, and how much of it the colony has settled. */

/* ───────── helpers ───────── */
const $ = id => document.getElementById(id), TAU = Math.PI * 2, INK = '#3a1524';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, pick = a => a[Math.random() * a.length | 0];
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const near = (a, list) => { let b = null, bd = 1e9; for (const o of list) { const d = hyp(a, o); if (d < bd) { bd = d; b = o } } return b };

/* ───────── the dirt: one field f, above 0 where it is open ─────────
   x=0 is the middle of the first screen, y=0 is the ground and down is positive.
   The grid is the most the world can ever be; B is how much of it can be explored so far. */
const C = 5, GX = 641, GY = 404, N = GX * GY, X0 = -1600, Y0 = -10;
const f = new Float32Array(N), dt = new Float32Array(N), nav = new Uint8Array(N), known = new Uint8Array(N), comp = new Int32Array(N), roomOf = new Int16Array(N);
const mound = new Float32Array(GX), hole = new Uint8Array(GX);
const V = { s: 1, k: 1, l: -175, r: 175, t: -150, b: 600, w: 350, h: 750, w0: 350, h0: 750 };   /* what the screen shows */
const B = { l: -260, r: 260, b: 800 }, ext = { l: 0, r: 0, b: 0 };                               /* explorable area, dug area */
const nx = n => X0 + (n % GX) * C, ny = n => Y0 + ((n / GX) | 0) * C;
const nodeAt = (x, y) => clamp(Math.round((y - Y0) / C), 0, GY - 1) * GX + clamp(Math.round((x - X0) / C), 0, GX - 1);
const surf = x => GX + clamp(Math.round((clamp(x, B.l + 10, B.r - 10) - X0) / C), 0, GX - 1);
const isHole = x => hole[clamp(Math.round((x - X0) / C), 0, GX - 1)];
function sample(A, x, y) {
  const gx = clamp((x - X0) / C, 0, GX - 1.01), gy = clamp((y - Y0) / C, 0, GY - 1.01), i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, n = j * GX + i;
  return (A[n] * (1 - u) + A[n + 1] * u) * (1 - v) + (A[n + GX] * (1 - u) + A[n + GX + 1] * u) * v;
}
const moundAt = x => { const g = clamp((x - X0) / C, 0, GX - 1.01), i = g | 0; return lerp(mound[i], mound[i + 1], g - i) };
const TUN = 13, CORE = 4.4, ROOM_MIN = 90, DEEP = 6;

let digs = 0, rooms = [], doors = [], tunnels = [], mainComp = 0, roomId = 1, settled = 0, peak = 0, crumbs = 0;
let navDirty = true, roomsDirty = true;

/* the world grows ahead of the nest */
function growWorld() {
  const l = Math.max(X0 + 40, Math.min(-V.w0 * .72, ext.l - 280)), r = Math.min(-X0 - 40, Math.max(V.w0 * .72, ext.r + 280));
  if (l < B.l - 4 || r > B.r + 4) navDirty = true;
  B.l = Math.min(B.l, l); B.r = Math.max(B.r, r);
  B.b = Math.max(B.b, Math.min(Y0 + (GY - 6) * C, Math.max(V.h0 * 1.25, ext.b + 340)));
}
/* add=1 opens a round hole, add=0 packs dirt back in */
function carve(x, y, r, add, quiet) {
  let hit = 0;
  const i0 = Math.max(1, Math.floor((x - r - 3 - X0) / C)), i1 = Math.min(GX - 2, Math.ceil((x + r + 3 - X0) / C)), j0 = Math.max(add ? 1 : 2, Math.floor((y - r - 3 - Y0) / C)), j1 = Math.min(GY - 3, Math.ceil((y + r + 3 - Y0) / C));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const n = j * GX + i, X = X0 + i * C, Y = Y0 + j * C, v = clamp(r - Math.hypot(X - x, Y - y) + (hash(i, j) - .5) * 2.4, -DEEP, DEEP);
    if (add) { if (v > f[n]) { if (f[n] <= 0 && v > 0) { hit++; known[n] = 1 } f[n] = v } }
    else if (-v < f[n]) { if (queen && Math.hypot(X - queen.px, Y - queen.py + 9) < 27) continue; if (f[n] > 0 && v >= 0) hit++; f[n] = -v; if (v >= 0) wood[n] = 0 }
  }
  if (!hit) return 0;
  digs++; navDirty = roomsDirty = true; dirtyArea(x - r - 24, y - r - 24, x + r + 24, y + r + 24);
  if (add) { ext.l = Math.min(ext.l, x - r); ext.r = Math.max(ext.r, x + r); ext.b = Math.max(ext.b, y + r); growWorld() }
  if (!quiet) {
    if (add) digUp(x, y, r);
    for (let k = 0; k < Math.min(3, hit); k++) puff(x + rnd(-r, r), y + rnd(-r, r), pick(['#c4693a', '#7a4630', '#e0a05a']));
    if (add && (crumbs += hit) > 38) { crumbs -= 38; if (items.filter(i => i.type === 'dirt').length < 80) items.push(item('dirt', x, y, { fall: 1 })) }
  }
  return hit;
}
const dig = (x, y, r = TUN, quiet) => carve(x, y, r, 1, quiet), fill = (x, y, r = TUN) => carve(x, y, r, 0);

/* a circled island of dirt falls away, so drawing a loop opens a room */
function caveIn(box) {
  const mark = new Map(), a = nodeAt(box.l, Math.max(0, box.t)), b = nodeAt(box.r, box.b);
  for (let j = Math.max(2, a / GX | 0); j <= (b / GX | 0); j++) for (let i = a % GX; i <= b % GX; i++) {
    const s = j * GX + i; if (mark.has(s) || f[s] > 0) continue;
    const q = [s]; mark.set(s, s); let big = false;
    for (let h = 0; h < q.length && !big; h++) for (const d of [1, -1, GX, -GX]) {
      const m = q[h] + d; if (m < GX * 2 || m >= N || f[m] > 0) continue;
      if (mark.has(m)) { if (mark.get(m) !== s) big = true; continue }
      mark.set(m, s); q.push(m); if (q.length > 230) big = true;
    }
    if (!big) for (const n of q) dig(nx(n), ny(n), 6.5);
  }
}
/* tiny air pockets left behind by filling get packed too */
function packPockets() {
  rebuildNav(); const size = new Map(), box = navBox();
  for (let j = 5; j <= box.j1; j++) for (let n = j * GX + box.i0; n <= j * GX + box.i1; n++) if (comp[n] && comp[n] !== mainComp) size.set(comp[n], (size.get(comp[n]) || 0) + 1);
  for (let j = 5; j <= box.j1; j++) for (let n = j * GX + box.i0; n <= j * GX + box.i1; n++) if (comp[n] && comp[n] !== mainComp && size.get(comp[n]) < 45) fill(nx(n), ny(n), 6);
}

/* ───────── where ants can walk ───────── */
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]].map(([x, y, c]) => ({ d: y * GX + x, x, y, c }));
const navBox = () => ({ i0: Math.max(1, Math.floor((B.l - X0) / C)), i1: Math.min(GX - 2, Math.ceil((B.r - X0) / C)), j1: Math.min(GY - 3, Math.ceil((ext.b - Y0) / C) + 4) });
function rebuildNav() {
  navDirty = false; const { i0, i1, j1 } = navBox(), D = 1.414;
  for (let j = 0; j <= j1; j++) for (let n = j * GX + i0; n <= j * GX + i1; n++) dt[n] = f[n] > 0 ? 99 : 0;
  for (let j = 0; j <= j1; j++) for (let n = j * GX + i0; n <= j * GX + i1; n++) { if (!dt[n]) continue; let v = Math.min(dt[n], dt[n - 1] + 1 || 99); if (j) v = Math.min(v, dt[n - GX] + 1, dt[n - GX - 1] + D, dt[n - GX + 1] + D); dt[n] = v }
  for (let j = j1; j >= 0; j--) for (let n = j * GX + i1; n >= j * GX + i0; n--) { if (!dt[n]) continue; dt[n] = Math.min(dt[n], dt[n + 1] + 1, dt[n + GX] + 1, dt[n + GX - 1] + D, dt[n + GX + 1] + D) }
  const all = [];
  for (let j = 0; j <= j1; j++) for (let n = j * GX + i0; n <= j * GX + i1; n++) { nav[n] = j === 1 ? 1 : j > 1 && f[n] > 0 ? 1 : 0; comp[n] = 0; if (nav[n]) { all.push(n); weigh(n) } }
  let k = 0;
  for (const s of all) { if (comp[s]) continue; k++; const q = [s]; comp[s] = k; for (let h = 0; h < q.length; h++) for (const e of D8) { const m = q[h] + e.d; if (m >= 0 && nav[m] && !comp[m]) { comp[m] = k; q.push(m) } } }
  /* home is wherever the queen is */
  const qn = queen ? nearNav(queen.x, queen.y) : -1; mainComp = qn >= 0 ? comp[qn] : comp[surf(0)];
  doors = []; let run = null;
  for (let i = i0; i <= i1 + 1; i++) { const n = 3 * GX + i, o = i <= i1 && f[n - GX] > 0 && f[n] > 0 && comp[n] === mainComp; if (o) { run = run || [i, i]; run[1] = i } else if (run) { doors.push({ x: X0 + C * (run[0] + run[1]) / 2, y: 0 }); run = null } }
  for (let i = 0; i < GX; i++) { hole[i] = 0; for (let d = -3; d <= 3; d++) if (f[2 * GX + clamp(i + d, 0, GX - 1)] > 0) hole[i] = 1; if (hole[i]) mound[i] = 0 }
  settle(); for (const it of items) if (!it.room && !it.held && !it.top) it.fall = 1;
  landDirty = true; territory();
}
function settle() { for (let p = 0; p < 24; p++) for (let i = 1; i < GX - 1; i++) { if (hole[i]) { mound[i] = 0; continue } if (!mound[i]) continue; for (const d of [-1, 1]) { const k = i + d, ov = mound[i] - mound[k] - 2.4; if (ov > 0) { mound[i] -= ov * .5; if (!hole[k]) mound[k] += ov * .5 } } } }
function heap(x, amt) { mound[clamp(Math.round((x - X0) / C), 2, GX - 3)] += amt; settle() }
function nearNav(x, y, R = 7) { const n0 = nodeAt(x, y); if (nav[n0]) return n0; let b = -1, bd = 1e9; const ci = n0 % GX, cj = n0 / GX | 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = ci + i, q = cj + j; if (a < 0 || a >= GX || q < 1 || q >= GY) continue; const n = q * GX + a, d = i * i + j * j; if (nav[n] && d < bd) { bd = d; b = n } } return b }

/* ───────── territory ─────────
   A small colony only keeps up with so much nest. It settles outward from the queen,
   and the rest stays dark and empty until there are enough ants. */
const MAX_ANTS = 500, AREA0 = 720, AREA_EACH = 66;
const budget = () => AREA0 + AREA_EACH * peak;
const popCap = () => Math.min(MAX_ANTS, Math.floor(8 + settled / 48));
const seenT = new Int32Array(N), nowT = new Int32Array(N), PAR = new Int32Array(N); let stampT = 0;
function territory() {
  stampT++; const q = [], lim = budget(), byId = new Map(rooms.map(o => [o.id, o])), S = stampT; let area = 0;
  const add = (n, from = -1) => { if (seenT[n] !== S && nav[n]) { seenT[n] = S; PAR[n] = from; q.push(n) } }, keep = n => { nowT[n] = S };
  const home = queen ? nearNav(queen.x, queen.y) : -1;
  if (home >= 0) {
    if (doors.length) { const p = route(home, surf(near(queen, doors).x), 1); if (p) for (const n of p) { add(n); keep(n) } }
    add(home); for (const o of rooms) o.touched = 0;
    for (let h = 0; h < q.length; h++) {
      const n = q[h], o = roomOf[n] ? byId.get(roomOf[n]) : null;
      if (o && !o.touched) { o.touched = 1; const yes = area < lim || !!o.role; o.need = yes ? 0 : Math.ceil((area - AREA0) / AREA_EACH) + 1; area += o.nodes.length; if (yes) for (let m = n; m >= 0 && nowT[m] !== S; m = PAR[m]) keep(m); for (const m of o.nodes) if (nav[m]) { add(m, n); if (yes) keep(m) } }
      else if (n < GX * 2) keep(n); else if (!o) { if (area < lim) keep(n); area++ }
      for (const e of D8) { const m = n + e.d; if (m >= GX && m < N) add(m, n) }
    }
  }
  tunnels = []; settled = 0; const { i0, i1, j1 } = navBox();
  for (let j = 1; j <= j1; j++) for (let n = j * GX + i0; n <= j * GX + i1; n++) { const v = nowT[n] === S ? 1 : 0; if (v !== known[n]) { known[n] = v; if (j > 1) dirtyArea(nx(n) - 9, ny(n) - 9, nx(n) + 9, ny(n) + 9) } if (v && j > 2) { settled++; if (j > 4) tunnels.push(n) } }
  for (const o of rooms) { o.joined = comp[o.mid] === mainComp; o.reach = o.joined && !!known[o.mid] }
}

/* ───────── path finding: hugging walls is cheap, crossing open air is not ───────── */
const G = new Float32Array(N), W = new Float32Array(N).fill(1), FROM = new Int32Array(N), MARK = new Int32Array(N), HN = new Int32Array(N * 2), HK = new Float32Array(N * 2); let mark = 0, hn = 0;
function weigh(n) { W[n] = wood[n] ? 1 : n < GX * 2 ? (f[n + GX] > 0 ? 4 : 1) : dt[n] > 1.6 ? 1 + Math.min(2.2, (dt[n] - 1.6) * .9) : 1 }
function push(n, k) { if (hn >= HN.length) return; let i = hn++; while (i) { const p = (i - 1) >> 1; if (HK[p] <= k) break; HK[i] = HK[p]; HN[i] = HN[p]; i = p } HK[i] = k; HN[i] = n }
function pop() { const r = HN[0], k = HK[--hn], n = HN[hn]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && HK[c + 1] < HK[c]) c++; if (HK[c] >= k) break; HK[i] = HK[c]; HN[i] = HN[c]; i = c } HK[i] = k; HN[i] = n; return r }
/* Distances from a few far-apart landmarks tell a search which way is really closer, so it doesn't flood every tunnel */
const LAND = [0, 1, 2, 3].map(() => new Float32Array(N)); const H = new Float32Array(N), CLOSED = new Int32Array(N), JITTER = Float32Array.from({ length: 4096 }, () => Math.random() * .2); let landDirty = true, landReady = false, landT = 0;
function measure(src, D) {
  D.fill(-1); mark++; hn = 0; G[src] = 0; MARK[src] = mark; push(src, 0); let last = src;
  while (hn) { const k = HK[0], n = pop(); if (D[n] >= 0) continue; D[n] = k; last = n; for (const e of D8) { const m = n + e.d; if (m < GX || m >= N || !nav[m] || D[m] >= 0) continue; const g = k + e.c * (W[n] + W[m]) / 2; if (MARK[m] !== mark || g < G[m]) { MARK[m] = mark; G[m] = g; push(m, g) } } }
  return last;
}
function survey() { landDirty = false; const s = queen ? nearNav(queen.x, queen.y) : -1; if (s < 0) return; landReady = true; let at = measure(s, LAND[0]); at = measure(at, LAND[1]); at = measure(at, LAND[2]); if (doors.length) measure(surf(doors[0].x), LAND[3]); else LAND[3].fill(-1) }
function route(s, goal, anywhere) {
  if (!nav[s] || !nav[goal] || comp[s] !== comp[goal]) return null;
  let L = LAND[0], at = -1, far = 0; if (landReady) for (const D of LAND) if (D[goal] >= 0 && D[s] >= 0 && Math.abs(D[goal] - D[s]) >= far) { far = Math.abs(D[goal] - D[s]); L = D; at = D[goal] }
  const gi = goal % GX, gj = goal / GX | 0, salt = Math.random() * 4096 | 0; mark++; hn = 0;
  G[s] = 0; MARK[s] = mark; FROM[s] = -1; H[s] = 0; push(s, 0);
  while (hn) {
    const n = pop(); if (n === goal) { const p = []; for (let m = n; m !== -1; m = FROM[m]) p.push(m); return p.reverse() }
    if (CLOSED[n] === mark) continue; CLOSED[n] = mark; const gn = G[n], wn = W[n];
    for (let k = 0; k < 8; k++) {
      const e = D8[k], m = n + e.d; if (m < GX || m >= N || !nav[m] || CLOSED[m] === mark) continue; if (k > 3 && !nav[n + e.x] && !nav[n + e.y * GX]) continue;
      const wild = anywhere || known[m] || m < GX * 2 ? 0 : 8, g = gn + e.c * ((wn + W[m]) / 2 + wild + JITTER[(m * 7 + salt) & 4095]);
      if (MARK[m] !== mark) {
        MARK[m] = mark; let x = m % GX - gi, y = (m / GX | 0) - gj; if (x < 0) x = -x; if (y < 0) y = -y; let h = x > y ? x + y * .414 : y + x * .414;
        if (at >= 0) { let d = L[m]; if (d >= 0) { d -= at; if (d < 0) d = -d; if (d > h) h = d } } H[m] = h * 1.25;   /* a touch greedy: much quicker, and nearly as short */
      } else if (g >= G[m] - .001) continue;
      G[m] = g; FROM[m] = n; push(m, g + H[m]);
    }
  }
  return null;
}

/* ───────── rooms: wide spots in the tunnels ───────── */
const ROLE = {
  queen: { name: 'Queen', tint: '#74265a', full: "Queen's chamber", want: 'a chamber for our queen' },
  pantry: { name: 'Pantry', tint: '#6b4a1c', full: 'Pantry', want: 'somewhere to store food' },
  nursery: { name: 'Nursery', tint: '#7d4358', full: 'Nursery', want: 'a nursery for the babies' },
  hobby: { name: 'Hobby room', tint: '#8a4b2a', full: 'Hobby room', want: 'a hobby room to unwind in' },
  treasure: { name: 'Treasure', tint: '#3f2f73', full: 'Treasure room', want: 'a room to show off our treasure' },
  bunks: { name: 'Bunks', tint: '#2f3f6b', full: 'Bunks', want: 'a quiet room to nap in' },
  trash: { name: 'Trash', tint: '#474a26', full: 'Trash heap', want: 'a far-off room for trash' },
  garden: { name: 'Garden', tint: '#1f5148', full: 'Mushroom garden', want: 'a deep, damp room for mushrooms' },
  guards: { name: 'Guards', tint: '#6e2a2a', full: 'Guard post', want: 'a guard post near the entrance' }
};
const rolesOf = r => rooms.filter(o => o.role === r && o.reach);
const dirtyRoom = o => dirtyArea(o.bb.l - 45, o.bb.t - 45, o.bb.r + 45, o.bb.b + 45);
/* Re-reads the rooms after any digging or filling. A room keeps its role if most of it is still there;
   split rooms leave the bigger half in charge, merged rooms keep the more important one. */
function rebuildRooms() {
  roomsDirty = false; const { i0, i1, j1 } = navBox();
  const old = rooms, was = new Map(); for (const o of old) for (const n of o.nodes) was.set(n, o);
  roomOf.fill(0); const seen = new Set(), found = [];
  for (let j = 5; j <= j1; j++) for (let s = j * GX + i0; s <= j * GX + i1; s++) {
    if (dt[s] < CORE || seen.has(s)) continue;
    const core = [s]; seen.add(s);
    for (let h = 0; h < core.length; h++) for (const e of D8) { const m = core[h] + e.d; if (m >= GX * 5 && dt[m] >= CORE && !seen.has(m)) { seen.add(m); core.push(m) } }
    const set = new Set();
    for (const n of core) { const d = dt[n], k = Math.floor(d), ci = n % GX, cj = n / GX | 0; for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) if (a * a + b * b <= d * d) { const m = (cj + b) * GX + ci + a; if (m >= 0 && nav[m]) set.add(m) } }
    if (set.size >= ROOM_MIN) found.push({ core, nodes: [...set] });
  }
  const pairs = [];
  found.forEach((r, k) => { const c = new Map(); for (const n of r.nodes) { const o = was.get(n); if (o) c.set(o, (c.get(o) || 0) + 1) } for (const [o, v] of c) pairs.push({ k, o, v }) });
  const rank = o => o.role === 'queen' ? 2 : o.role ? 1 : 0; pairs.sort((a, b) => rank(b.o) - rank(a.o) || b.v - a.v);
  const taken = new Set(), got = {}; for (const p of pairs) if (!got[p.k] && !taken.has(p.o)) { got[p.k] = p.o; taken.add(p.o) }
  for (const o of old) if (!taken.has(o)) dirtyRoom(o);
  rooms = found.map((r, k) => {
    const o = got[k] || { id: roomId++, role: null, votes: 0, sent: 0, born: clock, pop: 0, why: '', shrooms: [], items: [], bb: null };
    const sig = r.nodes.length + ':' + r.nodes[0] + ':' + r.core.length, fresh = o.sig !== sig; if (fresh && o.bb) dirtyRoom(o);
    Object.assign(o, r, { sig }); const bb = o.bb = { l: 1e9, r: -1e9, t: 1e9, b: -1e9 }; let sx = 0, sy = 0;
    for (const n of o.nodes) { const x = nx(n), y = ny(n); roomOf[n] = o.id; sx += x; sy += y; bb.l = Math.min(bb.l, x); bb.r = Math.max(bb.r, x); bb.t = Math.min(bb.t, y); bb.b = Math.max(bb.b, y) }
    o.x = sx / o.nodes.length; o.y = sy / o.nodes.length; o.top = bb.t; o.mid = o.core.reduce((a, b) => dt[b] > dt[a] ? b : a);
    o.ground = o.nodes.filter(n => !nav[n + GX] && ny(n) > o.y - 4); if (!o.ground.length) o.ground = [o.mid];
    if (fresh) dirtyRoom(o); return o;
  });
  planStamp++; for (const o of rooms) fitOut(o); clearOldWood();
  for (const it of items) if (it.room && !rooms.includes(it.room)) { it.room = null; it.fall = 1 }
  territory(); unbury();
}
function floorY(x, y) { let k = 0; while (sample(f, x, y) > 0 && k++ < 400) y += 1; return y }
const HOBBY = ['music', 'paint', 'checkers', 'ball', 'knit', 'book'], SEATS = { music: 5, paint: 1, checkers: 2, ball: 2, knit: 1, book: 1 };
/* where things go: along the ground, along any scaffolding, and stacked where the job allows it */
function slots(o) {
  const cols = new Map(), list = [], mid = Math.round((o.x - X0) / C), out = [], T = o.role === 'treasure'; for (const n of o.ground) { const g = n % GX; if (!cols.has(g) || cols.get(g) < n) cols.set(g, n) }
  for (const [g, n] of cols) { if ((g - mid) & 1) continue; const x = X0 + g * C; list.push({ x, fy: floorY(x, ny(n)), c: g, p: 0 }) }
  for (const n of o.decks) if (!((n % GX - mid) & 1)) list.push({ x: nx(n), fy: ny(n) + 1.5, c: n, p: 1 });
  o.base = list.slice().sort((a, b) => a.p - b.p || (a.p ? b.fy - a.fy : 0) || a.x - b.x);
  const low = Math.max(...list.filter(s => !s.p).map(s => s.fy));   /* the flat part of the floor */
  for (const s of list) {
    if (o.role === 'queen' && !s.p && Math.abs(s.x - o.x) < 24) continue; if (T && (((s.p ? s.c % GX : s.c) - mid) % 6 || !s.p && s.fy < low - 14)) continue;
    const high = T ? 1 : o.role === 'pantry' ? (s.p ? 4 : 6) : 2;
    for (let k = 0; k < high; k++) { const y = T ? s.fy - 11 : s.fy - 3.6 - k * 7, up = nodeAt(s.x, y - 6); if (sample(f, s.x, y - 7) < 1 || k && wood[up] === 1 || !s.p && k > 1 && y < o.y - 4) break; out.push({ x: s.x + (k % 2 ? 1.5 : 0), y, k, c: s.c, z: k + (s.p ? 1.5 + (o.bb.b - s.fy) / 200 : 0) }) }
  }
  out.sort((a, b) => a.z - b.z || Math.abs(a.x - o.x) - Math.abs(b.x - o.x));
  const had = o.items.filter(Boolean); o.slots = out; o.items = [];
  for (const it of had) { if (it.room !== o) continue; const i = freeSlot(o); if (i < 0) { it.room = null; it.fall = 1 } else { o.items[i] = it; it.slot = i } }
  if (o.role === 'garden') { const g = o.base.filter((s, i) => i % 2 === 0).slice(0, 26); o.shrooms = g.map((s, i) => ({ x: s.x, y: s.fy, g: o.shrooms[i] ? o.shrooms[i].g : rnd(.1, .6) })) } else o.shrooms = [];
  o.fun = []; if (o.role === 'hobby') for (const s of o.base) if ((s.p || s.fy > low - 12) && !o.fun.some(q => Math.abs(q.x - s.x) < 27 && Math.abs(q.y - s.fy) < 20)) o.fun.push({ x: s.x, y: s.fy, kind: HOBBY[(o.fun.length + o.id) % HOBBY.length] });
}
function freeSlot(o) { for (let i = 0; i < o.slots.length; i++) if (!o.items[i]) return i; return -1 }
const roomLeft = o => o.slots.length - o.items.filter(Boolean).length;
const belongs = (o, it) => isBrood(it) ? o.role === 'nursery' || o.role === 'queen' : it.type === 'food' ? o.role === 'pantry' || o.role === 'queen' : it.type === 'loot' ? o.role === 'treasure' : (it.type === 'husk' || it.type === 'body') && o.role === 'trash';
function put(o, it) { const i = freeSlot(o); if (i < 0) return false; o.items[i] = it; Object.assign(it, { room: o, slot: i, held: null, by: null, fall: 0 }); return true }
function lift(it) {
  const o = it.room; if (!o) return; const s = o.slots[it.slot]; o.items[it.slot] = null; it.room = null;
  if (s) for (let k = s.k + 1, at = it.slot; ; k++) { const i = o.slots.findIndex(q => q.c === s.c && q.k === k); if (i < 0 || !o.items[i]) break; o.items[at] = o.items[i]; o.items[at].slot = at; o.items[i] = null; at = i }
}
function setRole(o, r, why) {
  Object.assign(o, { role: r, why, pop: 1, votes: 3 }); for (const it of o.items.filter(Boolean)) if (!belongs(o, it)) { lift(it); it.fall = 1 }
  fitOut(o); dirtyRoom(o); for (let i = 0; i < 14; i++) puff(o.x + rnd(-24, 24), o.y + rnd(-14, 10), pick(['#ffe08a', '#fff', '#ffb35c']), 1);
}
/* things caught under new dirt get nudged to the nearest gap */
function unbury() {
  for (const it of items.slice()) {
    if (it.held || it.room || it.top || sample(f, it.x, it.y) > 0) continue;
    if (it.type === 'dirt') { gone(it); continue }
    const n = nearNav(it.x, it.y, it.type === 'loot' ? 70 : 34); if (n < 0) { if (it.type === 'loot') taken.delete(it.key); gone(it) } else { it.x = nx(n); it.y = ny(n); it.fall = 1 }
  }
}

function needs() {
  const need = [], q = r => rooms.some(o => o.role === r), space = r => rolesOf(r).reduce((s, o) => s + roomLeft(o), 0);
  for (const r of ['queen', 'pantry', 'nursery', 'bunks', 'treasure', 'hobby', 'trash', 'garden', 'guards']) if (!q(r) && (r !== 'treasure' || items.some(i => i.type === 'loot'))) need.push(r);
  if (q('pantry') && space('pantry') < 5) need.splice(1, 0, 'pantry'); if (q('nursery') && space('nursery') < 4) need.splice(1, 0, 'nursery');
  if (q('treasure') && !space('treasure') && items.some(i => i.type === 'loot' && !i.room)) need.push('treasure');
  if (!need.length) { const n = r => rooms.filter(o => o.role === r).length; need.push(...['nursery', 'pantry', 'bunks', 'garden', 'hobby'].sort((a, b) => n(a) - n(b))) }
  return need;
}
/* scouts have voted: give a room the job that suits where it is */
function decide() {
  if (stroke) return; repurpose();
  const open = rooms.filter(o => !o.role && o.reach && o.votes >= Math.min(3, ants.length - 1)); if (!open.length) return;
  const need = needs(), qr = rooms.find(o => o.role === 'queen'), big = Math.max(...rooms.map(o => o.nodes.length)), deep = Math.max(420, ext.b);
  let best = null;
  for (const o of open) {
    const d = o.y / deep, door = doors.length ? Math.min(1, hyp(near(o, doors), o) / 420) : 1, far = qr ? Math.min(1, hyp(qr, o) / 420) : .5, size = o.nodes.length / big;
    const fit = {
      queen: [d + size * .5, 'deep and safe'], pantry: [1 - Math.abs(d - .35) + size * .4, door < .4 ? 'a short haul from the entrance' : 'dry, with space to stack'], nursery: [1.2 - far, far < .4 ? 'right by the queen' : 'warm and calm'],
      bunks: [.6 + size * .4, 'roomy enough for a crowd'], trash: [far * 1.3, 'well away from the queen'], hobby: [.65 + size * .5, 'got space to have some fun'], treasure: [.75 + door * .5, 'safely away from the door'], garden: [d * 1.2, 'deep and damp'], guards: [1.3 - door * 1.5, 'closest to the entrance']
    };
    /* some jobs only make sense in the right spot; a room that suits none of them becomes extra space */
    const ok = { guards: door < .5, trash: far > .4, garden: d > .42 };
    [...need.slice(0, 6), ...['nursery', 'pantry', 'bunks', 'hobby'].filter(r => !need.includes(r))].forEach((r, k) => { if (ok[r] === false) return; const s = fit[r][0] - k * .24 - .3 * rooms.filter(q => q.role === r).length + (r === 'queen' ? 9 : 0); if (!best || s > best.s) best = { s, o, r, why: fit[r][1] } });
  }
  if (best) setRole(best.o, best.r, best.why);
}
/* if a vital room was filled in, the colony gives its job to another one */
let lackT = 0;
function repurpose() {
  const many = r => rooms.filter(o => o.role === r && o.reach).length, extra = ['treasure', 'hobby'].find(r => !rooms.some(o => o.role === r) && (r === 'hobby' || items.some(i => i.type === 'loot')));
  if (extra && !rooms.some(o => !o.role && o.reach)) { const o = rooms.find(o => o.reach && ['pantry', 'nursery', 'bunks', 'garden'].includes(o.role) && many(o.role) > 2); if (o) { setRole(o, extra, extra === 'hobby' ? 'time we had some fun' : 'where the loot fits best'); return } }
  const lack = ['queen', 'pantry', 'nursery'].find(r => !rooms.some(o => o.role === r)); if (!lack || rooms.some(o => !o.role && o.reach)) { lackT = clock; return }
  if (clock - lackT < (lack === 'queen' ? 4 : 14)) return;
  const n = r => rooms.filter(o => o.role === r).length, donors = rooms.filter(o => o.reach && o.role && o.role !== 'queen');
  const spare = donors.find(o => n(o.role) > 1) || ['guards', 'garden', 'hobby', 'trash', 'bunks', ...(lack === 'queen' ? ['pantry', 'nursery'] : [])].map(r => donors.find(o => o.role === r)).find(Boolean);
  if (spare) { setRole(spare, lack, 'a replacement for the one that got filled in'); lackT = clock }
}
