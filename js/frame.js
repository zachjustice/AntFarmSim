/* Puts the picture on the screen. There are two canvases:
   #back holds soil, sky and rooms. It is repainted only when the view moves or something in it changes.
   #farm is on top and holds everything that moves. It is repainted every frame. */

const cv = $('farm'), c = cv.getContext('2d'), bk = $('back'), bc = bk.getContext('2d', { alpha: false });

/* ───────── pictures drawn once and reused ─────────
   Each picture is its own small ImageBitmap, stored at the exact size and angle it is shown at. Then it can be copied
   to the screen without rotating or scaling, which is about 10 times faster when there is no graphics card. */
let cells = new Map(), picK = 0;
function bitmap(W, H, paint) { const el = window.OffscreenCanvas ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); paint(el.getContext('2d')); return el.transferToImageBitmap ? el.transferToImageBitmap() : el }
/* w, h: size in world units. ox, oy: where (0,0) is inside the picture */
function picture(w, h, ox, oy, paint) { const s = { img: null, x: Math.round(ox * picK) + 1, y: Math.round(oy * picK) + 1 }; s.img = bitmap(Math.ceil(w * picK) + 2, Math.ceil(h * picK) + 2, q => { q.setTransform(picK, 0, 0, picK, s.x, s.y); paint(q) }); return s }
function cell(key, w, h, ox, oy, paint) { if (cells.size > 600) cells = new Map(); const s = picture(w, h, ox, oy, paint); cells.set(key, s); return s }
const flat = () => c.setTransform(1, 0, 0, 1, 0, 0);
/* put a picture at a place in the world. The transform must be flat(), and is flat again afterwards */
function stamp(s, x, y, sx = 1, sy = sx, co = 1, si = 0) {
  const X = (x - V.l) * V.k, Y = (y - V.t) * V.k; if (layer.on) { blitCell(s, X, Y, sx); return } if (picK === V.k && sx === 1 && sy === 1 && !si) { c.drawImage(s.img, Math.round(X) - s.x, Math.round(Y) - s.y); return }
  const z = V.k / picK; c.setTransform(co * sx * z, si * sx * z, -si * sy * z, co * sy * z, X, Y); c.drawImage(s.img, -s.x, -s.y); flat();
}
/* Ants on a nearly flat floor, wall or ceiling are drawn exactly straight, from a stored picture for that side. Others are rotated */
const JOBNO = Object.fromEntries(Object.keys(JOB).map((k, i) => [k, i]));
let antPics = [], antCount = 0;                 /* pictures of ants, by a number made from job, pose, age, color and side */
function poseOf(a) {
  if (a.sleep > 0) return 13 + ((clock * 1.3 + a.id * .37) % 2 | 0); if (a.moving) return (a.phase * 8 / TAU | 0) & 7;
  if (a.act === 1 || a.greet > 0) return 15 + ((clock * 9 + a.id) % 4 | 0); if (a.act === 2) return 19 + ((clock * 9 + a.id) % 4 | 0);
  return (clock * .7 + a.id * 1.7) % 4 < .12 ? 12 : 8 + ((clock * 2.5 + a.id) % 4 | 0);
}
/* job, age group and color as one number, and an ant that looks like that number */
const lookNo = a => JOBNO[a.job] * 6 + (a.job === 'queen' ? 4 : (a.age < 25 ? 0 : a.age < 55 ? 2 : 4) + (a.hue > .5 ? 1 : 0)), lookOf = n => ({ job: Object.keys(JOB)[n / 6 | 0], hue: n & 1, age: [10, 40, 500][(n % 6) >> 1] });
function posed(a, p, flip, ux, uy) {
  const move = p < 8, T = move ? p / 8 * TAU / 9 : p < 12 ? (p - 8) / 4 * TAU / 4 : p < 13 ? 0 : p < 15 ? (p - 13) * 1.57 : p < 19 ? (p - 15) / 4 * TAU / 13 : (p - 19) / 4 * TAU / 18;
  return { T, blink: p === 12, id: 0, job: a.job, px: 0, py: 0, ux, uy, sx: flip, phase: (p + .5) / 8 * TAU, moving: move, sleep: p === 13 || p === 14 ? 1 : 0, act: p > 18 ? 2 : p > 14 ? 1 : 0, greet: 0, hue: a.hue, age: a.age < 25 ? 10 : a.age < 55 ? 40 : 500 };
}
function stampAnt(a) {
  const p = poseOf(a);
  const left = a.sx < 0 ? 1 : 0; let co = -a.uy, si = a.ux, side = -1, up = 0;
  if (a.act !== 3) { if (si > -.15 && si < .15) side = co > 0 ? 0 : 2; else if (co > -.15 && co < .15) side = si > 0 ? 1 : 3 } else { const d = Math.sin(clock * 7 + a.id), t = d * .16, x = co - si * t; si += co * t; co = x; up = Math.abs(d) * 3.5 }
  const key = ((lookNo(a) * 23 + p) * 2 + left) * 4 + (side < 0 ? 0 : side), s = antPics[key] || paintAntPic(key, a, p, left, side < 0 ? 0 : side), X = (a.px - V.l) * V.k, Y = (a.py - V.t) * V.k;
  if (side >= 0 && picK === V.k) c.drawImage(s.img, Math.round(X) - s.x, Math.round(Y) - s.y);
  else { const z = V.k / picK, C1 = side < 0 ? co * z : z, S1 = side < 0 ? si * z : 0; c.setTransform(C1, S1, -S1, C1, X + si * up * V.k, Y - co * up * V.k); c.drawImage(s.img, -s.x, -s.y); flat() }
}
function paintAntPic(key, a, p, left, turn) {
  if (++antCount > 1400) { antPics = []; antCount = 1 }
  const Q = a.job === 'queen', flip = left ? -1 : 1, C1 = [1, 0, -1, 0][turn], S1 = [0, 1, 0, -1][turn], l = Q ? -39 : -17, r = Q ? 31 : 21, u = Q ? -35 : -23, d = Q ? 4 : 3, xs = [], ys = []; for (const x of [l * flip, r * flip]) for (const y of [u, d]) { xs.push(x * C1 - y * S1); ys.push(x * S1 + y * C1) }
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return antPics[key] = picture(Math.max(...xs) - x0, Math.max(...ys) - y0, -x0, -y0, q => drawAnt(q, posed(a, p, flip, S1, -C1)));
}
function stampItem(it, dx = 0, dy = 0) {
  const t = it.type, shake = t === 'pupa' && it.t > 16 ? (clock * 26 / TAU * 6 + it.id | 0) % 6 : -1;
  let key = t, turn = 0; const r = it.id * 7 & 3;
  if (t === 'food') { key = it.kind; turn = it.kind !== 'shroom' } else if (t === 'egg' || t === 'husk' || t === 'pupa') turn = 1;
  else if (t === 'larva') key = 'L' + Math.min(it.fed, 2) + (it.hungry > .6 || it.yum > 0 ? 'y' : 'n') + ((clock * 2.5 + it.id) % 4 | 0);
  else if (t === 'loot') key = 'T' + it.kind + (it.room ? 1 : 0);
  if (turn) key += r; if (shake >= 0) key += 's' + shake; const L = t === 'loot' ? 44 : t === 'body' ? 32 : t === 'twig' ? 26 : 18;
  stamp(cells.get(key) || cell(key, L, L, L / 2, L / 2, q => t === 'loot' ? paintLoot(q, it) : drawItem(q, { ...it, x: 0, y: 0, h: (r + .5) / 4, T: shake >= 0 ? shake / 6 * TAU / 26 : (key.charCodeAt(3) & 3) / 4 * TAU / 4 })), it.x + dx, it.y + dy);
  if (t === 'loot') { if (layer.on) { shiny.push(it); return } glint(it) }
}
const shiny = []; function glint(it) { { world(c); c.translate(it.x, it.y); const z = it.room ? .86 : .74; c.scale(z, z); if (!it.room) c.translate(0, -4); sparkle(it); flat() }
}
const foodSize = s => .42 + .58 * Math.sqrt(s.n / s.max), paintFood = (q, kind, k) => { q.scale(k, k); q.lineJoin = 'round'; q.strokeStyle = INK; q.lineWidth = 1.8; FOOD[kind](q) };
function stampFood(s) {
  const k = foodSize(s), g = Math.ceil(k * 12) / 12, key = 'F' + s.kind + g, p = cells.get(key) || cell(key, 42 * g, 36 * g, 21 * g, 32 * g, q => paintFood(q, s.kind, g));
  if (s.falling || s.squash > 0) { const w = s.squash * Math.sin(s.squash * 30) * .7, t = s.falling ? s.rot * 2 : 0; stamp(p, s.x, s.y + 1.5, k / g * (1 + w), k / g * (1 - w), Math.cos(t), Math.sin(t)) } else stamp(p, s.x, s.y + 1.5);
}
function stampShroom(s) { const g = Math.round(s.g * 8); stamp(cells.get('S' + g) || cell('S' + g, 24, 26, 12, 23, q => drawShroom(q, { x: 0, y: 0, g: g / 8 })), s.x, s.y) }
function stampDot(x, y, r, col) { const g = Math.round(r * 2) / 2, key = col + g; stamp(cells.get(key) || cell(key, g * 2 + 1, g * 2 + 1, g + .5, g + .5, q => disc(q, 0, 0, g, col)), x, y) }

/* text is slow to draw, so each label is drawn once and kept */
let texts = new Map();
function label(s, x, y, col, big = 1, px = 13.5) {
  const key = s + '|' + col + '|' + px; let t = texts.get(key);
  if (!t) {
    if (texts.size > 300) texts = new Map(); const r = V.dpr, font = `800 ${px * r}px Grandstander,"Comic Sans MS",sans-serif`; c.save(); c.font = font; const W = Math.ceil(c.measureText(s).width + 10 * r), H = Math.ceil(px * 1.7 * r); c.restore();
    t = bitmap(W, H, q => { q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.strokeStyle = INK; q.lineWidth = 4.5 * r; q.strokeText(s, W / 2, H / 2); q.fillStyle = col; q.fillText(s, W / 2, H / 2) }); texts.set(key, t);
  }
  const X = (x - V.l) * V.k, Y = (y - V.t) * V.k; if (big < 1.01) c.drawImage(t, Math.round(X - t.width / 2), Math.round(Y - t.height / 2)); else c.drawImage(t, X - t.width * big / 2, Y - t.height * big / 2, t.width * big, t.height * big);
}
function forgetPictures() { texts = new Map(); cells = new Map(); antPics = []; antCount = 0; picK = 0; bv.k = 0; forgetCrowd() }

/* ───────── the back canvas ───────── */
const bv = { l: 0, t: 0, k: 0, sky: 0, clock: 0 };                    /* the view that #back shows now */
function getTile(i, j) {
  const key = tileKey(i, j); let t = tiles.get(key); if (t) return t;
  if (tiles.size >= 64) { let o = null; for (const [k, v] of tiles) if (!o || v.used < o[1].used) o = [k, v]; if (o[1].used < frameNo - 1) { spareCanvases.push(o[1].cv); tiles.delete(o[0]) } }
  t = { i, j, cv: spareCanvases.pop() || document.createElement('canvas'), dirty: 1, k: 0, used: 0 }; tiles.set(key, t); return t;
}
function blitTile(t) { const x = Math.round((t.i * T - V.l) * V.k), y = Math.round((TOP + t.j * T - V.t) * V.k), s = Math.ceil((T + 2) * V.k) + 1; bc.setTransform(1, 0, 0, 1, 0, 0); if (t.cv.width === s) bc.drawImage(t.cv, x, y); else bc.drawImage(t.cv, x, y, s, s) }
function paintBack() {
  frameNo++; let moved = bv.l !== V.l || bv.t !== V.t || bv.k !== V.k; const i0 = Math.floor(V.l / T), i1 = Math.floor(V.r / T), j0 = Math.max(0, Math.floor((V.t - TOP) / T)), j1 = Math.floor((V.b - TOP) / T), steady = performance.now() - cam.zoomed > 160, list = [], fresh = [];
  let quota = 1, spare = 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const t = getTile(i, j), blank = !t.k || t.dirty; t.used = frameNo; list.push(t); if (blank || t.k !== V.k && steady && quota > 0) { if (!blank) quota--; else spare = 0; paintTile(t); fresh.push(t) } }
  /* paint one tile just outside the view, so scrolling does not have to stop for it */
  if (spare && steady && !fresh.length) out: for (const [j, a, b] of [[j1 + 1, i0, i1], [j0 - 1, i0, i1]]) for (let i = a - 1; i <= b + 1; i++) { if (j < 0) break; const t = getTile(i, j); t.used = frameNo; if (!t.k || t.k !== V.k) { paintTile(t); break out } }
  if (spare && steady && !fresh.length) out2: for (const i of [i0 - 1, i1 + 1]) for (let j = j0; j <= j1; j++) { const t = getTile(i, j); t.used = frameNo; if (!t.k || t.k !== V.k) { paintTile(t); break out2 } }
  if (V.t < 4 && fresh.some(t => !t.j)) moved = true;   /* the top row is mixed with the sky, so paint everything again */
  const air = V.t < 4, sky = air && (moved || Math.abs(clock - bv.clock) > .08), q = bc;
  if (sky) { q.save(); if (!moved) { q.setTransform(1, 0, 0, 1, 0, 0); q.beginPath(); q.rect(0, 0, bk.width, Math.ceil((12 - V.t) * V.k)); q.clip() } world(q); drawSky(q); drawMound(q); for (const t of list) if (t.j === 0 || moved) blitTile(t); q.restore(); bv.clock = clock }
  else if (moved) for (const t of list) blitTile(t);
  if (!moved) for (const t of fresh) blitTile(t);
  Object.assign(bv, { l: V.l, t: V.t, k: V.k });
}
/* grass is in front of the ants. It moves slowly, so it has its own small canvas */
const lawn = document.createElement('canvas'), lq = lawn.getContext('2d'), lv = { l: 0, k: 0, clock: 0 };
function stampGrass() {
  const h = Math.ceil(24 * V.k); if (lv.l !== V.l || lv.k !== V.k || Math.abs(clock - lv.clock) > .08) { if (lawn.width !== cv.width || lawn.height !== h) { lawn.width = cv.width; lawn.height = h } else { lq.setTransform(1, 0, 0, 1, 0, 0); lq.clearRect(0, 0, lawn.width, h) } lq.setTransform(V.k, 0, 0, V.k, -V.l * V.k, 21 * V.k); drawGrass(lq); Object.assign(lv, { l: V.l, k: V.k, clock }) }
  c.drawImage(lawn, 0, Math.round((-21 - V.t) * V.k));
}

/* the parts of a frame that are drawn in a different order in crowd.js */
let many = false;
function drawFoods() { const l = V.l, r = V.r, t = V.t, b = V.b; for (const s of foods) if (s.x > l - 40 && s.x < r + 40 && s.y > t - 5 && s.y < b + 40) stampFood(s); if (bug) { world(c); drawBug(c, bug); flat() } }
function drawRing() { if (!follow) return; const q = c; world(q); q.strokeStyle = '#ffe08a'; q.lineWidth = 2.4; const w = (follow.job === 'queen' ? 32 : 17) + Math.sin(clock * 5) * 1.5; q.beginPath(); q.arc(follow.px + follow.ux * 8, follow.py + follow.uy * 8, w, 0, TAU); q.stroke(); flat() }
function drawCrowd(list) {
  const span = seenStep * stepT, one = a => {
    /* when ants take turns to move, draw them on the way between two places */
    const u = seenStep < 2 || a === queen || a === follow ? 0 : 1 - Math.min(1, (clock - a.last + stepT) / span), dx = (a.ox - a.px) * u, dy = (a.oy - a.py) * u; blitAnt(a, a.px + dx, a.py + dy); if (a.carry) stampItem(a.carry, dx, dy); if (a.bubT > 0) stampBubble(a, dx, dy);
  };
  if (queen && list.includes(queen)) one(queen); for (const a of list) if (a !== queen) one(a); endLayer(); for (const it of shiny) glint(it); shiny.length = 0;
}

/* ───────── one frame ───────── */
function render() {
  /* while zooming, scale the old pictures. When zooming stops, draw them again at the new size */
  if (picK !== V.k && (!picK || performance.now() - cam.zoomed > 160 || many && Math.abs(picK / V.k - 1) > .15)) { picK = V.k; cells = new Map(); antPics = []; antCount = 0; crowdScale() }
  paintBack(); const q = c, l = V.l, r = V.r, t = V.t, b = V.b; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height);
  if (trail.length) { world(q); q.fillStyle = '#b8f07a'; for (let a = 1; a <= 4; a++) { q.globalAlpha = a * .14; q.beginPath(); for (const p of trail) if (Math.min(4, Math.ceil(p.t)) === a && p.x > l && p.x < r && p.y > t && p.y < b) q.rect(p.x - 1.1, p.y - 1.1, 2.2, 2.2); q.fill() } q.globalAlpha = 1; flat() }
  const crowd = [], show = []; for (const a of sameView() ? nearby : ants) if (a.px > l - 45 && a.px < r + 45 && a.py > t - 45 && a.py < b + 45) crowd.push(a); for (const it of items) if (!it.held && it.x > l - 24 && it.x < r + 24 && it.y > t - 24 && it.y < b + 24) show.push(it);
  many = crowd.length + show.length * .4 > crowdAt() * (many ? .8 : 1); if (many) { drawFoods(); drawRing(); startLayer() }
  for (const o of rooms) if (o.shrooms.length) for (const s of o.shrooms) if (s.x > l - 14 && s.x < r + 14 && s.y > t && s.y < b + 26) stampShroom(s);
  for (const it of show) stampItem(it);
  if (many) drawCrowd(crowd); else { drawFoods(); drawRing(); if (queen && crowd.includes(queen)) stampAnt(queen); for (const a of crowd) if (a !== queen) { stampAnt(a); if (a.carry) stampItem(a.carry) } }
  if (t < 4) stampGrass();
  for (const p of parts) if (p.x > l && p.x < r && p.y > t && p.y < b) { q.globalAlpha = Math.min(1, p.life * 3); stampDot(p.x, p.y, p.r, p.col) } q.globalAlpha = 1;
  for (const o of rooms) { const y = Math.max(o.top - 9, 14); if (o.x > l - 60 && o.x < r + 60 && y > t && y < b + 20) label(o.role && o.joined ? ROLE[o.role].name : !o.joined ? 'Cut off' : !o.reach ? `Needs ${o.need} ants` : 'New room', o.x, y, !o.joined ? '#ffb0a0' : !o.reach ? '#c9b3e0' : o.role ? '#fff4dc' : '#ffe08a', 1 + (o.pop || 0) * .5) }
  for (const a of crowd) if (a.mine || a === follow) label(a.name, a.px + a.ux * 6, a.py + a.uy * 6 - (a.job === 'queen' ? 42 : 24), '#ffe08a', 1, 12.5);
  if (!many) for (const a of crowd) if (a.bubT > 0) stampBubble(a);
  /* where a tap would drop food, and which food is next */
  world(q); let m = mark2; if (!m && hover) { const w = toWorld(hover.x, hover.y); if (w.y <= 7 && !(mode === 'move' && antAt(w))) m = w } if (m) {
    m = { x: clamp(m.x, B.l + 20, B.r - 20), y: m.y };
    const g = -moundAt(m.x), y = Math.max(t + 30 / V.s, Math.min(g - 46, m.y + 12)); q.globalAlpha = .85; q.strokeStyle = '#fff'; q.lineWidth = 2; q.setLineDash([4, 5]); q.beginPath(); q.moveTo(m.x, y + 4); q.lineTo(m.x, g - 4); q.stroke(); q.beginPath(); q.ellipse(m.x, g - 1, 17, 5, 0, 0, TAU); q.stroke(); q.setLineDash([]); drawFood(q, { kind: MENU[menuI % MENU.length], n: 1, max: 1, x: m.x, y, falling: 0, rot: 0, squash: 0 }); q.globalAlpha = 1;
  }
  if (stroke && stroke.on) { q.strokeStyle = stroke.fill ? '#ffb35c' : '#fff8e6aa'; q.lineWidth = 2; q.setLineDash([5, 5]); q.beginPath(); q.arc(stroke.x, stroke.y, TUN + 3, 0, TAU); q.stroke(); q.setLineDash([]) }
}
const BUBBLE = {
  z(q) { q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#cfe0ff'; q.font = '800 10px Grandstander,sans-serif'; q.fillText('z', 0, 0); q.font = '800 7px Grandstander,sans-serif'; q.fillText('z', 5, -7) },
  n(q) { q.lineJoin = 'round'; q.strokeStyle = q.fillStyle = '#ffe08a'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(2, 0); q.lineTo(2, -9); q.quadraticCurveTo(3, -6, 6, -6); q.stroke(); q.beginPath(); q.ellipse(0, 0, 2.6, 2, -.3, 0, TAU); q.fill() },
  h(q) { heart(q, 0, 0, 4.6, '#ff5c8d') }
};
function stampBubble(a, dx = 0, dy = 0) {
  const Q = a.job === 'queen', up = Q ? 36 : 23, k = Math.min(1, a.bubT * 5), b = a.bub, rise = b === 'z' ? (2 - a.bubT) * 5 : b === 'n' ? (1.4 - a.bubT) * 9 : b === 'h' ? (1.6 - Math.min(1.6, a.bubT)) * 7 : 0;
  const s = cells.get('B' + b) || cell('B' + b, 26, 26, 12, 15, BUBBLE[b] || (q => { q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.strokeStyle = INK; q.lineWidth = 1.6; q.beginPath(); q.arc(0, 0, 7.2, 0, TAU); q.fill(); q.stroke(); q.fillStyle = b === '!' ? '#d9432b' : INK; q.font = '800 11px Grandstander,sans-serif'; q.fillText(b, 0, 1) }));
  stamp(s, a.px + a.ux * up + (Q ? 12 : 3) + (b === 'z' ? Math.sin(clock * 2 + a.id) * 2 * k : 0) + dx, a.py + a.uy * up - rise * k + dy, k);
}
