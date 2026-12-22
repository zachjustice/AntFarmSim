/* The dirt, the paths through it, the rooms, and how much of it the colony has settled. */

/* ───────── helpers ───────── */
const $ = id => document.getElementById(id), TAU = Math.PI * 2, INK = '#3a1524';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, pick = a => a[Math.random() * a.length | 0];
const len = (x, y) => Math.sqrt(x * x + y * y);   /* much faster than Math.hypot */
const hyp = (a, b) => len(a.x - b.x, a.y - b.y);
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const near = (a, list) => { let b = null, bd = 1e18; for (const o of list) { const x = a.x - o.x, y = a.y - o.y, d = x * x + y * y; if (d < bd) { bd = d; b = o } } return b };

/* ───────── the dirt: one field f, above 0 where it is open ─────────
   x=0 is the middle of the first screen, y=0 is the ground and down is positive.
   The grid is the most the world can ever be; B is how much of it can be explored so far. */
const C = 5, WIDER = 594, GX = 641 + 2 * WIDER, GY = 1104, N = GX * GY, X0 = -1600 - WIDER * C, Y0 = -10;   /* the first version was 641 columns wide. WIDER: columns added on each side since then */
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

/* make more area explorable as the nest gets bigger */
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
    const n = j * GX + i, X = X0 + i * C, Y = Y0 + j * C, v = clamp(r - len(X - x, Y - y) + (hash(i - WIDER, j) - .5) * 2.4, -DEEP, DEEP);
    if (add) { if (v > f[n]) { if (f[n] <= 0 && v > 0) { hit++; known[n] = 1 } f[n] = half(v) } }
    else if (-v < f[n]) { if (queen && len(X - queen.px, Y - queen.py + 9) < 27) continue; if (f[n] > 0 && v >= 0) hit++; f[n] = half(-v); if (v >= 0) wood[n] = 0 }
  }
  if (!hit) return 0;
  if (add) { dug.l = Math.min(dug.l, x - r - 9); dug.r = Math.max(dug.r, x + r + 9); dug.t = Math.min(dug.t, y - r - 9); dug.b = Math.max(dug.b, y + r + 9) } else dug.all = true;
  digs++; dirtText = null; navDirty = roomsDirty = true; if (x - r < changed.l) changed.l = x - r; if (x + r > changed.r) changed.r = x + r; if (y - r < changed.t) changed.t = y - r; if (y + r > changed.b) changed.b = y + r; if (!add) forgetTrees(); dirtyArea(x - r - 24, y - r - 24, x + r + 24, y + r + 24);
  if (add) { ext.l = Math.min(ext.l, x - r); ext.r = Math.max(ext.r, x + r); ext.b = Math.max(ext.b, y + r); growWorld() }
  if (!quiet) {
    if (add) digUp(x, y, r);
    for (let k = 0; k < Math.min(3, hit); k++) puff(x + rnd(-r, r), y + rnd(-r, r), pick(['#c4693a', '#7a4630', '#e0a05a']));
    if (add && (crumbs += hit) > 38) { crumbs -= 38; if (items.filter(i => i.type === 'dirt').length < 80) items.push(item('dirt', x, y, { fall: 1 })) }
  }
  return hit;
}
/* saves store the dirt in half steps, so use half steps from the start. Then nothing moves when a save is loaded */
const half = v => v > 0 ? Math.max(.5, Math.ceil(v * 2) / 2) : Math.floor(v * 2) / 2;
const dig = (x, y, r = TUN, quiet) => carve(x, y, r, 1, quiet), fill = (x, y, r = TUN) => carve(x, y, r, 0);

/* remove small pieces of dirt that are cut off on all sides, so drawing a circle makes a room */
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
/* also fill the small gaps left after filling */
function packPockets() {
  rebuildNav(); const size = new Map(), box = navBox();
  for (let j = 5; j <= box.j1; j++) for (let n = j * GX + box.i0; n <= j * GX + box.i1; n++) if (comp[n] && comp[n] !== mainComp) size.set(comp[n], (size.get(comp[n]) || 0) + 1);
  for (let j = 5; j <= box.j1; j++) for (let n = j * GX + box.i0; n <= j * GX + box.i1; n++) if (comp[n] && comp[n] !== mainComp && size.get(comp[n]) < 45) fill(nx(n), ny(n), 6);
}

/* ───────── where ants can walk ───────── */
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]].map(([x, y, c]) => ({ d: y * GX + x, x, y, c })), STEP8 = Int32Array.from(D8, e => e.d), SIDE8 = Int32Array.from(D8, e => e.x), LEVEL8 = Int32Array.from(D8, e => e.y * GX);
const navBox = () => ({ i0: Math.max(1, Math.floor((B.l - X0) / C)), i1: Math.min(GX - 2, Math.ceil((B.r - X0) / C)), j1: Math.min(GY - 3, Math.ceil((ext.b - Y0) / C) + 4) });
const Q0 = new Int32Array(N);                   /* a shared work list for the flood fills below */
/* After digging, only the part around the new hole has to be worked out again. dug: that part. all: do everything, for example after filling */
const dug = { l: 1e9, r: -1e9, t: 1e9, b: -1e9, all: true, i0: 0, i1: 0 }; let comps = 0;
function navNear(i0, i1, j1) {
  if (dug.all || dug.i0 !== i0 || dug.i1 !== i1 || dug.r < dug.l) return false; const M = 44, a = Math.floor((dug.l - X0) / C) - M, b = Math.ceil((dug.r - X0) / C) + M, u = Math.floor((dug.t - Y0) / C) - M, d = Math.min(j1, Math.ceil((dug.b - Y0) / C) + M), D = 1.414;
  if (a <= i0 || b >= i1 || u < 6 || (b - a) * (d - u) > (i1 - i0) * j1 * .6) return false;
  for (let i = a; i <= b; i++) if (dt[u * GX + i] > M - 4 || dt[d * GX + i] > M - 4) return false; for (let j = u; j <= d; j++) if (dt[j * GX + a] > M - 4 || dt[j * GX + b] > M - 4) return false;
  for (let j = u; j <= d; j++) for (let n = j * GX + a, e = j * GX + b; n <= e; n++) dt[n] = f[n] <= 0 ? 0 : Math.min(dt[n - 1] + 1, dt[n - GX] + 1, dt[n - GX - 1] + D, dt[n - GX + 1] + D);
  const fresh = []; for (let j = d; j >= u; j--) for (let n = j * GX + b, e = j * GX + a; n >= e; n--) { if (!dt[n]) continue; dt[n] = Math.min(dt[n], dt[n + 1] + 1, dt[n + GX] + 1, dt[n + GX - 1] + D, dt[n + GX + 1] + D); if (!nav[n]) { nav[n] = 1; fresh.push(n) } weigh(n) }
  /* new spots join the part of the nest that they touch. If they touch several, those become one */
  const flood = (s, k, from) => { let h = 0, t = 0; const ids = new Map(); Q0[t++] = s; comp[s] = k; while (h < t) { const n = Q0[h++]; for (let e = 0; e < 8; e++) { const m = n + STEP8[e]; if (!nav[m] || comp[m] === k || e > 3 && !nav[n + SIDE8[e]] && !nav[n + LEVEL8[e]]) continue; if (comp[m] !== from) { ids.set(comp[m], m); continue } comp[m] = k; Q0[t++] = m } } return ids };
  for (const s of fresh) { if (comp[s]) continue; const ids = flood(s, ++comps, 0); if (!ids.size) continue; const own = comps, keep = ids.has(mainComp) ? mainComp : ids.keys().next().value; flood(s, keep, own); for (const [id, m] of ids) if (id !== keep && comp[m] === id) flood(m, keep, id) }
  return true;
}
function navAll(i0, i1, j1, D) {
  for (let n = i0 - 1; n <= i1 + 1; n++) dt[n] = 1;
  /* distance to the nearest wall: one pass down, one pass up */
  for (let j = 1; j <= j1; j++) { let n = j * GX + i0, left = 0; dt[n - 1] = 0; for (const e = j * GX + i1; n <= e; n++) { if (f[n] <= 0) { dt[n] = left = 0; continue } let v = left + 1; const a = dt[n - GX] + 1, b = dt[n - GX - 1] + D, d = dt[n - GX + 1] + D; if (j === 1) v = 99; else { if (a < v) v = a; if (b < v) v = b; if (d < v) v = d } dt[n] = left = v } dt[n] = 0 }
  let count = 0; for (let n = (j1 + 1) * GX + i0 - 1; n <= (j1 + 1) * GX + i1 + 1; n++) dt[n] = 0;
  for (let j = j1; j >= 1; j--) for (let n = j * GX + i1, e = j * GX + i0; n >= e; n--) {
    comp[n] = 0; let v = dt[n]; if (!v) { nav[n] = 0; continue } nav[n] = 1; if (dt[n + 1] + 1 < v) v = dt[n + 1] + 1; if (dt[n + GX] + 1 < v) v = dt[n + GX] + 1; if (dt[n + GX - 1] + D < v) v = dt[n + GX - 1] + D; if (dt[n + GX + 1] + D < v) v = dt[n + GX + 1] + D; dt[n] = v; weigh(n);
  }
  for (let n = i0; n <= i1; n++) { dt[n] = dt[n + GX] + 1; nav[n] = comp[n] = 0; if (!nav[n + GX]) { nav[n + GX] = 1; dt[n + GX] = 1 } weigh(n + GX) }
  let k = 0;
  for (let j = 1; j <= j1; j++) for (let s = j * GX + i0, e = j * GX + i1; s <= e; s++) {
    if (!nav[s] || comp[s]) continue; k++; let h = 0, t = 0; Q0[t++] = s; comp[s] = k;
    while (h < t) { const n = Q0[h++], r = nav[n + 1], l = nav[n - 1], b = nav[n + GX], a = n >= GX ? nav[n - GX] : 0; let m;
      if (r && !comp[m = n + 1]) { comp[m] = k; Q0[t++] = m } if (l && !comp[m = n - 1]) { comp[m] = k; Q0[t++] = m } if (b && !comp[m = n + GX]) { comp[m] = k; Q0[t++] = m } if (a && !comp[m = n - GX]) { comp[m] = k; Q0[t++] = m }
      if ((r || b) && nav[m = n + GX + 1] && !comp[m]) { comp[m] = k; Q0[t++] = m } if ((l || b) && nav[m = n + GX - 1] && !comp[m]) { comp[m] = k; Q0[t++] = m } if (n >= GX) { if ((r || a) && nav[m = n - GX + 1] && !comp[m]) { comp[m] = k; Q0[t++] = m } if ((l || a) && nav[m = n - GX - 1] && !comp[m]) { comp[m] = k; Q0[t++] = m } } }
  } comps = k;
}
function rebuildNav(later) {
  navDirty = false; spreading = null; const { i0, i1, j1 } = navBox(), D = 1.414; if (!navNear(i0, i1, j1)) navAll(i0, i1, j1, D); Object.assign(dug, { l: 1e9, r: -1e9, t: 1e9, b: -1e9, all: false, i0, i1 });
  /* the main part of the nest is the part with the queen in it */
  const qn = queen ? nearNav(queen.x, queen.y) : -1; mainComp = qn >= 0 ? comp[qn] : comp[surf(0)];
  doors = []; let run = null;
  for (let i = i0; i <= i1 + 1; i++) { const n = 3 * GX + i, o = i <= i1 && f[n - GX] > 0 && f[n] > 0 && comp[n] === mainComp; if (o) { run = run || [i, i]; run[1] = i } else if (run) { doors.push({ x: X0 + C * (run[0] + run[1]) / 2, y: 0 }); run = null } }
  for (let i = 0; i < GX; i++) { hole[i] = 0; for (let d = -3; d <= 3; d++) if (f[2 * GX + clamp(i + d, 0, GX - 1)] > 0) hole[i] = 1; if (hole[i]) mound[i] = 0 }
  settle(); for (const it of items) if (!it.room && !it.held && !it.top) it.fall = 1;
  landDirty = true; if (!later) territory();
}
function settle() { for (let p = 0; p < 24; p++) for (let i = 1; i < GX - 1; i++) { if (hole[i]) { mound[i] = 0; continue } if (!mound[i]) continue; for (const d of [-1, 1]) { const k = i + d, ov = mound[i] - mound[k] - 2.4; if (ov > 0) { mound[i] -= ov * .5; if (!hole[k]) mound[k] += ov * .5 } } } }
function heap(x, amt) { mound[clamp(Math.round((x - X0) / C), 2, GX - 3)] += amt; settle() }
function nearNav(x, y, R = 7) { const n0 = nodeAt(x, y); if (nav[n0]) return n0; let b = -1, bd = 1e9; const ci = n0 % GX, cj = n0 / GX | 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = ci + i, q = cj + j; if (a < 0 || a >= GX || q < 1 || q >= GY) continue; const n = q * GX + a, d = i * i + j * j; if (nav[n] && d < bd) { bd = d; b = n } } return b }

/* the nearest tunnel in use, searched in growing squares */
function nearTunnel(x, y) {
  const n0 = nodeAt(x, y), ci = n0 % GX, cj = n0 / GX | 0; let b = -1, bd = 1e9; const look = (i, j) => { if (i < 0 || i >= GX || j < 5 || j >= GY) return; const n = j * GX + i, d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd && known[n]) { bd = d; b = n } };
  for (let r = 0; r < GX && r * r <= bd; r++) { for (let k = -r; k <= r; k++) { look(ci + k, cj - r); look(ci + k, cj + r); if (k > -r && k < r) { look(ci - r, cj + k); look(ci + r, cj + k) } } } return b;
}

/* ───────── territory ─────────
   A small colony uses only part of a large nest, starting near the queen.
   The rest stays empty until there are enough ants. */
const MAX_ANTS = 35000, AREA0 = 720, AREA_EACH = 66;
const budget = () => AREA0 + AREA_EACH * peak;
const popCap = () => Math.min(MAX_ANTS, Math.floor(8 + settled / 48));
const seenT = new Int32Array(N), nowT = new Int32Array(N), PAR = new Int32Array(N), PATCH = new Int32Array(N); let stampT = 0, unused = true;   /* unused: some of the nest is waiting for more ants */
/* the whole job at once, or a part of it. A big nest takes longer than one frame, so update() does it in parts */
let spreading = null;
function territory() { spreading = null; const g = spread(); while (!g.next().done); }
function territoryPart(ms) { const end = performance.now() + ms; spreading = spreading || spread(); let r; do r = spreading.next(); while (!r.done && performance.now() < end); if (r.done) spreading = null; return r.done }
function* spread() {
  const S = ++stampT, lim = budget(), byId = []; for (const o of rooms) byId[o.id] = o; let area = 0, h = 0, t = 0;
  const add = (n, from) => { if (seenT[n] !== S && nav[n]) { seenT[n] = S; PAR[n] = from; PATCH[t++] = n } }, home = queen ? nearNav(queen.x, queen.y) : -1;
  if (home >= 0) {
    if (doors.length) { const p = route(home, surf(near(queen, doors).x), 1); if (p) for (const n of p) { add(n, -1); nowT[n] = S } }
    add(home, -1); for (const o of rooms) o.touched = 0;
    let some = 0; while (h < t) {
      if ((++some & 8191) === 0) yield;
      const n = PATCH[h++], id = roomOf[n], o = id ? byId[id] : null;
      if (o && !o.touched) { o.touched = 1; const yes = area < lim || !!o.role; o.need = yes ? 0 : Math.floor((area - AREA0) / AREA_EACH) + 1; area += o.nodes.length; if (yes) for (let m = n; m >= 0 && nowT[m] !== S; m = PAR[m]) nowT[m] = S; for (const m of o.nodes) if (nav[m]) { add(m, n); if (yes) nowT[m] = S } }
      else if (n < GX * 2) nowT[n] = S; else if (!o) { if (area < lim) nowT[n] = S; area++ }
      for (let d = 0; d < 8; d++) { const m = n + STEP8[d]; if (seenT[m] !== S && m >= GX && nav[m] && (d < 4 || nav[n + SIDE8[d]] || nav[n + LEVEL8[d]])) { seenT[m] = S; PAR[m] = n; PATCH[t++] = m } }
    }
  }
  unused = area >= lim; const list = []; let count = 0; const { i0, i1, j1 } = navBox();
  for (let j = 1; j <= j1; j++) { if (j % 40 === 0) yield; for (let n = j * GX + i0, e = j * GX + i1; n <= e; n++) { const v = nowT[n] === S ? 1 : 0; if (v !== known[n]) { known[n] = v; if (j > 1) dirtyArea(nx(n) - 9, ny(n) - 9, nx(n) + 9, ny(n) + 9) } if (v && j > 2) { count++; if (j > 4) list.push(n) } } }
  tunnels = list; settled = count;
  for (const o of rooms) { o.joined = comp[o.mid] === mainComp; o.reach = o.joined && !!known[o.mid] }
}

/* ───────── path finding: moving along walls costs less than crossing open space ───────── */
const G = new Float32Array(N), W = new Float32Array(N).fill(1), FROM = new Int32Array(N), MARK = new Int32Array(N), HN = new Int32Array(N * 2), HK = new Float32Array(N * 2); let mark = 0, hn = 0;
function weigh(n) { W[n] = wood[n] ? 1 : n < GX * 2 ? (f[n + GX] > 0 ? 4 : 1) : dt[n] > 1.6 ? 1 + Math.min(2.2, (dt[n] - 1.6) * .9) : 1 }
function push(n, k) { if (hn >= HN.length) return; let i = hn++; while (i) { const p = (i - 1) >> 1; if (HK[p] <= k) break; HK[i] = HK[p]; HN[i] = HN[p]; i = p } HK[i] = k; HN[i] = n }
function pop() { const r = HN[0], k = HK[--hn], n = HN[hn]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && HK[c + 1] < HK[c]) c++; if (HK[c] >= k) break; HK[i] = HK[c]; HN[i] = HN[c]; i = c } HK[i] = k; HN[i] = n; return r }
/* Four trees of shortest paths, each from a different far-apart point. Most routes can be read straight from a tree.
   They are updated a little at a time, because it takes too long to do at once in a big nest. */
const LAND = [0, 1, 2, 3].map(() => ({ D: new Float32Array(N), up: new Int32Array(N), ok: false })), H = new Float32Array(N), CLOSED = new Int32Array(N), JITTER = Float32Array.from({ length: 4096 }, () => Math.random() * .2), BUCKETS = 256, head = new Int32Array(BUCKETS), BN = new Int32Array(N * 3), BX = new Int32Array(N * 3);
let landDirty = true, landStep = 9, landT = 0, landFar = -1;
const MG = new Float32Array(N), MM = new Int32Array(N); let markM = 0;
/* finds the shortest path to every spot. It stops often, so the work can be spread over many updates */
function* measure(src, L) {
  const D = L.D, up = L.up, salt = Math.random() * 4096 | 0; L.ok = false; D.fill(-1); markM++; head.fill(-1); let free = 1, left = 1, q = 0, last = src, count = 0; MG[src] = 0; MM[src] = markM; up[src] = -1; BN[0] = src; BX[0] = -1; head[0] = 0;
  while (left) {
    let i = head[q & 255]; if (i < 0) { q++; continue } head[q & 255] = BX[i]; left--; const n = BN[i]; if (D[n] >= 0) continue; const g = D[n] = MG[n], wn = W[n]; last = n; if ((++count & 1023) === 0) yield;
    for (let k = 0; k < 8; k++) {
      const m = n + STEP8[k]; if (m < GX || !nav[m] || D[m] >= 0) continue; if (k > 3 && !nav[n + SIDE8[k]] && !nav[n + LEVEL8[k]]) continue;
      const v = g + (k > 3 ? 1.414 : 1) * ((wn + W[m]) / 2 + JITTER[(m * 7 + salt) & 4095] + (known[m] || m < GX * 2 ? 0 : 8)); if (MM[m] === markM && v >= MG[m]) continue; if (free >= BN.length) continue;
      MM[m] = markM; MG[m] = v; up[m] = n; const b = (v * 4 | 0) & 255; BN[free] = m; BX[free] = head[b]; head[b] = free++; left++;
    }
  }
  L.ok = true; return last;
}
function forgetTrees() { for (const L of LAND) L.ok = false; landDirty = true; landStep = 9; job = null; detour = 1.5 }
let job = null;
/* update the trees, up to ms milliseconds at a time */
function survey(ms) {
  if (landStep > 3) { if (!landDirty) return; landDirty = false; landStep = 0; job = null } const end = performance.now() + ms;
  while (landStep < 4) {
    if (!job) { const home = queen ? nearNav(queen.x, queen.y) : -1; if (home < 0) { landStep = 9; return } const from = landStep === 0 ? home : landStep === 3 && doors.length ? surf(doors[0].x) : landFar; if (from < 0 || !nav[from]) { landStep++; continue } job = measure(from, LAND[landStep]) }
    let r; do r = job.next(); while (!r.done && performance.now() < end); if (!r.done) return; if (landStep < 3) landFar = r.value; job = null; landStep++; if (performance.now() >= end) return;
  }
}
/* Read a route from a tree: go up from both ends until they meet. If it might be a long way round, search for a better route
   and compare. detour is the average result: 1 means the trees are as good as a search in this nest */
let detour = 1.5, unsure = 0;
function treeRoute(s, goal, rough) {
  let low = len(s % GX - goal % GX, (s / GX | 0) - (goal / GX | 0)), best = null, cost = 1e9;
  for (const L of LAND) if (L.ok && L.D[s] >= 0 && L.D[goal] >= 0) { const d = Math.abs(L.D[s] - L.D[goal]); if (d > low) low = d }
  const first = Math.random() * 4 | 0;
  for (let i = 0; i < 4; i++) {
    const L = LAND[(first + i) & 3], D = L.D, up = L.up; if (!L.ok || D[s] < 0 || D[goal] < 0) continue; let a = s, b = goal, hops = 0;
    while (a !== b && hops++ < 6000) if (D[a] >= D[b]) a = up[a]; else b = up[b]; const c = D[s] + D[goal] - 2 * D[a]; if (a === b && c < cost) { cost = c; best = [L, a] } if (cost <= low * 1.2 + 6) break;
  }
  unsure = 0; if (!best) return null; if (!rough && cost > low * 1.35 + 8 && (detour > 1.12 || cost > low * 2.5 + 30 || Math.random() < .04)) { unsure = cost; return null } const [L, top] = best, p = [], q = []; for (let n = s; n !== top; n = L.up[n]) { if (!nav[n]) return null; p.push(n) } p.push(top); for (let n = goal; n !== top; n = L.up[n]) { if (!nav[n]) return null; q.push(n) } for (let i = q.length; i--;) p.push(q[i]); return p;
}
/* rough: take the first route found, even if it is a long way round. For ants that nobody can see */
function route(s, goal, anywhere, rough) {
  if (!nav[s] || !nav[goal] || comp[s] !== comp[goal]) return null;
  let check = 0; if (!anywhere) { const p = treeRoute(s, goal, rough); if (p) return p; check = unsure; if (rough && !LAND.some(L => L.ok)) return null }
  let L = LAND[0].D, at = -1, far = 0; for (const { D, ok } of LAND) if (ok && D[goal] >= 0 && D[s] >= 0 && Math.abs(D[goal] - D[s]) >= far) { far = Math.abs(D[goal] - D[s]); L = D; at = D[goal] }
  const gi = goal % GX, gj = goal / GX | 0, salt = Math.random() * 4096 | 0; mark++; hn = 0;
  G[s] = 0; MARK[s] = mark; FROM[s] = -1; H[s] = 0; push(s, 0); let tries = 0;
  while (hn) {
    if (++tries > (check ? 6000 : ants.length > 1000 ? 12000 : 1e9) && !anywhere) return check ? treeRoute(s, goal, true) : null;   /* it would take too long to find */
    const n = pop(); if (n === goal) { if (check) detour += (Math.min(3, check / G[n]) - detour) * .12; const p = []; for (let m = n; m !== -1; m = FROM[m]) p.push(m); return p.reverse() }
    if (CLOSED[n] === mark) continue; CLOSED[n] = mark; const gn = G[n], wn = W[n];
    for (let k = 0; k < 8; k++) {
      const e = D8[k], m = n + e.d; if (m < GX || m >= N || !nav[m] || CLOSED[m] === mark) continue; if (k > 3 && !nav[n + e.x] && !nav[n + e.y * GX]) continue;
      const wild = anywhere || known[m] || m < GX * 2 ? 0 : 8, g = gn + e.c * ((wn + W[m]) / 2 + wild + JITTER[(m * 7 + salt) & 4095]);
      if (MARK[m] !== mark) {
        MARK[m] = mark; let x = m % GX - gi, y = (m / GX | 0) - gj; if (x < 0) x = -x; if (y < 0) y = -y; let h = x > y ? x + y * .414 : y + x * .414;
        if (at >= 0) { let d = L[m]; if (d >= 0) { d -= at; if (d < 0) d = -d; if (d > h) h = d } } H[m] = h * 1.25;   /* weighted: faster, and the path is only slightly longer */
      } else if (g >= G[m] - .001) continue;
      G[m] = g; FROM[m] = n; push(m, g + H[m]);
    }
  }
  return null;
}

/* ───────── rooms: wide spots in the tunnels ───────── */
const ROLE = {
  queen: { name: 'Queen', tint: '#74265a', full: "Queen's room", want: 'a room for the queen' },
  pantry: { name: 'Pantry', tint: '#6b4a1c', full: 'Pantry', want: 'a pantry' },
  nursery: { name: 'Nursery', tint: '#7d4358', full: 'Nursery', want: 'a nursery' },
  hobby: { name: 'Hobby room', tint: '#8a4b2a', full: 'Hobby room', want: 'a hobby room' },
  treasure: { name: 'Treasure', tint: '#3f2f73', full: 'Treasure room', want: 'a treasure room' },
  bunks: { name: 'Bunks', tint: '#2f3f6b', full: 'Bunk room', want: 'a bunk room' },
  trash: { name: 'Trash', tint: '#474a26', full: 'Trash room', want: 'a trash room, far from the queen' },
  garden: { name: 'Garden', tint: '#1f5148', full: 'Mushroom garden', want: 'a deep room for mushrooms' },
  guards: { name: 'Guards', tint: '#6e2a2a', full: 'Guard room', want: 'a guard room near the entrance' }
};
/* roles do not change while the ants take their turns, so the lists are kept until the turns end */
let roleMemo = null; const rolesOf = r => roleMemo ? roleMemo[r] || (roleMemo[r] = rooms.filter(o => o.role === r && o.reach)) : rooms.filter(o => o.role === r && o.reach);
const dirtyRoom = o => dirtyArea(o.bb.l - 45, o.bb.t - 45, o.bb.r + 45, o.bb.b + 45);
/* Re-reads the rooms after any digging or filling. A room keeps its role if most of it is still there;
   if a room is split, the bigger half keeps the role. If two rooms merge, the more important role is kept. */
const seenR = new Int32Array(N), inR = new Int32Array(N); let stampR = 0, tryR = 0; const changed = { l: 1e9, r: -1e9, t: 1e9, b: -1e9 };
function rebuildRooms(later) {
  roomsDirty = false; spreading = null; const { i0, i1, j1 } = navBox(), old = rooms, S = ++stampR, found = [], byId = []; for (const o of old) byId[o.id] = o;
  /* rooms that are not near any change stay as they are */
  const near = o => o.bb.l < changed.r + 40 && o.bb.r > changed.l - 40 && o.bb.t < changed.b + 40 && o.bb.b + (o.plan.length ? 310 : 40) > changed.t;   /* a ladder can reach 300 below a room */
  for (const o of old) if (o.sig && !near(o)) { for (const n of o.core) seenR[n] = S; found.push(o) }
  let a = i0, b = i1, u = 5, d = j1; if (old.length) { const w = { l: changed.l - 40, r: changed.r + 40, t: changed.t - 40, b: changed.b + 40 }; for (const o of old) if (!o.sig || near(o)) { w.l = Math.min(w.l, o.bb.l); w.r = Math.max(w.r, o.bb.r); w.t = Math.min(w.t, o.bb.t); w.b = Math.max(w.b, o.bb.b) } a = Math.max(a, Math.floor((w.l - X0) / C)); b = Math.min(b, Math.ceil((w.r - X0) / C)); u = Math.max(u, Math.floor((w.t - Y0) / C)); d = Math.min(d, Math.ceil((w.b - Y0) / C)) }
  for (let j = u; j <= d; j++) for (let s = j * GX + a, e = j * GX + b; s <= e; s++) {
    if (dt[s] < CORE || seenR[s] === S) continue; const core = [s]; seenR[s] = S; for (let h = 0; h < core.length; h++) for (let d = 0; d < 8; d++) { const m = core[h] + STEP8[d]; if (m >= GX * 5 && dt[m] >= CORE && seenR[m] !== S) { seenR[m] = S; core.push(m) } }
    /* the room is every spot covered by circles that fit inside it. Circles inside a neighbor's circle add nothing */
    const nodes = [], id = ++tryR; let sum = 0;
    for (const n of core) { const d = dt[n]; let need = true; for (let i = 0; i < 8 && need; i++) if (dt[n + STEP8[i]] >= d + (i > 3 ? 1.414 : 1) - .01) need = false; if (!need) continue; const k = Math.floor(d), dd = d * d; for (let b = -k; b <= k; b++) { const w = Math.floor(Math.sqrt(dd - b * b)), row = n + b * GX; for (let m = Math.max(0, row - w); m <= row + w; m++) if (nav[m] && inR[m] !== id) { inR[m] = id; nodes.push(m); sum = (sum + m * 31 + (m * m) % 9973) | 0 } } }
    if (nodes.length >= ROOM_MIN) found.push({ core, nodes, sig: nodes.length + ':' + sum + ':' + core.length });
  }
  found.sort((a, b) => a.core[0] - b.core[0]); const pairs = []; found.forEach((r, k) => { if (r.id) { pairs.push({ k, o: r, v: 1e9 }); return } const c = new Map(); for (const n of r.nodes) { const id = roomOf[n]; if (id) c.set(id, (c.get(id) || 0) + 1) } for (const [id, v] of c) if (byId[id]) pairs.push({ k, o: byId[id], v }) });
  const rank = o => o.role === 'queen' ? 2 : o.role ? 1 : 0; /* if the queen's room was split, the part with the queen in it stays hers */
  const qn = queen ? nearNav(queen.x, queen.y) : -1, hers = p => p.o.role === 'queen' && found[p.k].nodes.includes(qn) ? 1 : 0; pairs.sort((a, b) => rank(b.o) - rank(a.o) || hers(b) - hers(a) || b.v - a.v);
  const taken = new Set(), got = {}; for (const p of pairs) if (!got[p.k] && !taken.has(p.o)) { got[p.k] = p.o; taken.add(p.o) }
  for (const o of old) if (!taken.has(o)) dirtyRoom(o); roomOf.fill(0); const redo = [];
  rooms = found.map((r, k) => {
    const o = got[k] || { id: roomId++, role: null, votes: 0, sent: 0, born: clock, pop: 0, why: '', shrooms: [], items: [], used: 0, bb: null }, same = o.sig === r.sig && !near(o); for (const n of r.nodes) roomOf[n] = o.id; if (same) return o;
    if (o.bb) dirtyRoom(o); o.core = r.core; o.nodes = r.nodes; o.sig = r.sig; const bb = o.bb = { l: 1e9, r: -1e9, t: 1e9, b: -1e9 }; let sx = 0, sy = 0; for (const n of o.nodes) { const x = nx(n), y = ny(n); sx += x; sy += y; if (x < bb.l) bb.l = x; if (x > bb.r) bb.r = x; if (y < bb.t) bb.t = y; if (y > bb.b) bb.b = y }
    o.x = sx / o.nodes.length; o.y = sy / o.nodes.length; o.top = bb.t; o.mid = o.core.reduce((a, b) => dt[b] > dt[a] ? b : a);
    o.ground = o.nodes.filter(n => !nav[n + GX] && ny(n) > o.y - 4); if (!o.ground.length) o.ground = [o.mid]; dirtyRoom(o); redo.push(o); return o;
  });
  Object.assign(changed, { l: 1e9, r: -1e9, t: 1e9, b: -1e9 }); refit(redo);
  const live = new Set(rooms); for (const it of items) if (it.room && !live.has(it.room)) { it.room = null; it.fall = 1 }
  if (later) for (const o of rooms) { o.joined = comp[o.mid] === mainComp; o.reach = o.joined && !!known[o.mid] } else territory(); unbury();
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
  const had = o.items.filter(Boolean); o.slots = out; o.items = []; o.used = 0;
  for (const it of had) { if (it.room !== o) continue; const i = freeSlot(o); if (i < 0) { it.room = null; it.fall = 1 } else { o.items[i] = it; it.slot = i; it.rest = 0; o.used++ } }
  if (o.role === 'garden') { const g = o.base.filter((s, i) => i % 2 === 0).slice(0, 26); o.shrooms = g.map((s, i) => Object.assign(o.shrooms[i] || { g: rnd(.1, .6), by: null }, { x: s.x, y: s.fy })) } else o.shrooms = [];
  const was = o.fun || []; o.fun = []; if (o.role === 'hobby') for (const s of o.base) if ((s.p || s.fy > low - 12) && !o.fun.some(q => Math.abs(q.x - s.x) < 27 && Math.abs(q.y - s.fy) < 20)) o.fun.push({ x: s.x, y: s.fy, kind: HOBBY[(o.fun.length + (o.look ?? o.id)) % HOBBY.length] });
  o.fun = o.fun.map(s => { const q = was.find(q => q.kind === s.kind && len(q.x - s.x, q.y - s.y) < 14); return q ? Object.assign(q, s) : s });   /* keep the same seats, because ants may be using them */
}
function freeSlot(o) { for (let i = 0; i < o.slots.length; i++) if (!o.items[i]) return i; return -1 }
const roomLeft = o => o.slots.length - o.used;
const belongs = (o, it) => isBrood(it) ? o.role === 'nursery' || o.role === 'queen' : it.type === 'food' ? o.role === 'pantry' || o.role === 'queen' : it.type === 'loot' ? o.role === 'treasure' : (it.type === 'husk' || it.type === 'body') && o.role === 'trash';
function put(o, it) { const i = freeSlot(o); if (i < 0 || !rooms.includes(o)) return false; o.items[i] = it; o.used++; it.room = o; it.slot = i; it.held = it.by = null; it.fall = it.rest = 0; return true }
function lift(it) {
  const o = it.room; if (!o) return; const s = o.slots[it.slot]; if (o.items[it.slot] === it) { o.items[it.slot] = null; o.used-- } it.room = null;
  if (s) for (let k = s.k + 1, at = it.slot; ; k++) { const i = o.slots.findIndex(q => q.c === s.c && q.k === k); if (i < 0 || !o.items[i]) break; o.items[at] = o.items[i]; o.items[at].slot = at; o.items[at].rest = 0; o.items[i] = null; at = i }
}
function setRole(o, r, why) {
  Object.assign(o, { role: r, why, pop: 1, votes: 3 }); for (const it of o.items.filter(Boolean)) if (!belongs(o, it)) { lift(it); it.fall = 1 }
  refit([o]); dirtyRoom(o); for (let i = 0; i < 14; i++) puff(o.x + rnd(-24, 24), o.y + rnd(-14, 10), pick(['#ffe08a', '#fff', '#ffb35c']), 1);
}
/* move items that are under new dirt to the nearest open space */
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
/* once enough ants have checked a new room, choose a role for it based on where it is */
function decide() {
  if (stroke) return; repurpose();
  const open = rooms.filter(o => !o.role && o.reach && o.votes >= Math.min(3, ants.length - 1)); if (!open.length) return;
  const need = needs(), qr = rooms.find(o => o.role === 'queen'), big = Math.max(...rooms.map(o => o.nodes.length)), deep = Math.max(420, ext.b);
  let best = null;
  for (const o of open) {
    const d = o.y / deep, door = doors.length ? Math.min(1, hyp(near(o, doors), o) / 420) : 1, far = qr ? Math.min(1, hyp(qr, o) / 420) : .5, size = o.nodes.length / big;
    const fit = {
      queen: [d + size * .5, 'deep'], pantry: [1 - Math.abs(d - .35) + size * .4, door < .4 ? 'near the entrance' : 'at a middle depth'], nursery: [1.2 - far, far < .4 ? 'near the queen' : 'the best room available'],
      bunks: [.6 + size * .4, 'large enough'], trash: [far * 1.3, 'far from the queen'], hobby: [.65 + size * .5, 'large enough'], treasure: [.75 + door * .5, 'away from the entrance'], garden: [d * 1.2, 'deep'], guards: [1.3 - door * 1.5, 'near the entrance']
    };
    /* some roles need a certain location; other rooms become extra storage or sleeping space */
    const ok = { guards: door < .5, trash: far > .4, garden: d > .42 };
    [...need.slice(0, 6), ...['nursery', 'pantry', 'bunks', 'hobby'].filter(r => !need.includes(r))].forEach((r, k) => { if (ok[r] === false) return; const s = fit[r][0] - k * .24 - .3 * rooms.filter(q => q.role === r).length + (r === 'queen' ? 9 : 0); if (!best || s > best.s) best = { s, o, r, why: fit[r][1] } });
  }
  if (best) setRole(best.o, best.r, best.why);
}
/* if an important room was filled in, give its role to another room */
let lackT = 0;
function repurpose() {
  const many = r => rooms.filter(o => o.role === r && o.reach).length, extra = ['treasure', 'hobby'].find(r => !rooms.some(o => o.role === r) && (r === 'hobby' || items.some(i => i.type === 'loot')));
  if (extra && !rooms.some(o => !o.role && o.reach)) { const o = rooms.find(o => o.reach && ['pantry', 'nursery', 'bunks', 'garden'].includes(o.role) && many(o.role) > 2); if (o) { setRole(o, extra, 'a spare room'); return } }
  const lack = ['queen', 'pantry', 'nursery'].find(r => !rooms.some(o => o.role === r)); if (!lack || rooms.some(o => !o.role && o.reach)) { lackT = clock; return }
  if (clock - lackT < (lack === 'queen' ? 4 : 14)) return;
  const n = r => rooms.filter(o => o.role === r).length, donors = rooms.filter(o => o.reach && o.role && o.role !== 'queen');
  const spare = donors.find(o => n(o.role) > 1) || ['guards', 'garden', 'hobby', 'trash', 'bunks', ...(lack === 'queen' ? ['treasure', 'pantry', 'nursery'] : [])].map(r => donors.find(o => o.role === r)).find(Boolean);
  if (spare) { setRole(spare, lack, 'replacing a room that was filled in'); lackT = clock }
}
