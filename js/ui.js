/* The camera, fingers and mouse, the panels, and the main loop. */

/* ───────── camera ───────── */
const cam = { x: 0, y: 200, z: 1, vx: 0, vy: 0, zoomed: 0 }; let S0 = 1, sharp = 2, follow = null, track = false, mode = 'dig', mark2 = null, hover = null;
function layout() {
  const w = innerWidth || 390, h = innerHeight || 800, r = Math.min(sharp, devicePixelRatio || 1); S0 = Math.min(w / 350, h / 620); V.w0 = w / S0; V.h0 = h / S0; SK = -clamp(V.h0 * .235, 148, 235); V.dpr = r;
  cv.width = bk.width = Math.round(w * r); cv.height = bk.height = Math.round(h * r); forgetPictures(); growWorld(); $('hFood').style.top = Math.max(108, BAR - SK * S0 - 72) + 'px'; $('hDig').style.top = Math.min(h * .68, h - 190) + 'px'; aim();
}
/* the view can not be wider or taller than the explorable area */
const zoomLimit = z => clamp(z, Math.max(.42, V.w0 / (B.r - B.l), V.h0 / (B.b - SK)), 2.4);
function aim() {
  cam.z = zoomLimit(cam.z); V.s = S0 * cam.z; V.k = V.s * V.dpr; V.w = V.w0 / cam.z; V.h = V.h0 / cam.z;
  const wide = B.r - B.l, low = B.b + BAR / V.s, top = skyTop(); cam.x = V.w >= wide ? (B.l + B.r) / 2 : clamp(cam.x, B.l + V.w / 2, B.r - V.w / 2); cam.y = V.h >= low - top ? top + V.h / 2 : clamp(cam.y, top + V.h / 2, low - V.h / 2);
  V.l = cam.x - V.w / 2; V.r = V.l + V.w; V.t = cam.y - V.h / 2; V.b = V.t + V.h;
}
/* a new colony starts a little below the highest view, so the nest is on screen */
function homeCam() { Object.assign(cam, { x: 0, y: 0, z: 1, vx: 0, vy: 0 }); aim(); cam.y = SK - BAR / V.s + V.h / 2; aim() }
function zoomAt(z, x, y) { const wx = x / V.s + V.l, wy = y / V.s + V.t; cam.z = zoomLimit(z); cam.zoomed = performance.now(); const s = S0 * cam.z; cam.x = wx - x / s + V.w0 / cam.z / 2; cam.y = wy - y / s + V.h0 / cam.z / 2; aim() }
let glide = null; function flyTo(o) { glide = o; track = false; cam.vx = cam.vy = 0 }
function moveCam(d) {
  if (track && follow || glide) { const o = track && follow ? { x: follow.px, y: follow.py } : glide, ty = o.y + (track && follow ? V.h * .14 : 0), k = 1 - Math.exp(-d * 5), x = cam.x, y = cam.y; cam.x = lerp(cam.x, o.x, k); cam.y = lerp(cam.y, ty, k); aim(); if (glide && Math.hypot(cam.x - x, cam.y - y) < .15) glide = null; return }
  if (!pts.size && Math.hypot(cam.vx, cam.vy) > 4) { cam.x += cam.vx * d; cam.y += cam.vy * d; const k = Math.exp(-d * 4.5); cam.vx *= k; cam.vy *= k; aim() }
  /* scroll when digging near the edge of the screen */
  if (stroke && stroke.on) {
    const p = stroke.at, w = innerWidth, h = innerHeight, push = (a, edge) => clamp((edge - a) / edge, 0, 1), dx = push(w - p.x, 40) - push(p.x, 40), dy = push(h - p.y, 120) - push(p.y, 90);
    if (dx || dy) { cam.x += dx * 170 / cam.z * d; cam.y += dy * 170 / cam.z * d; aim(); strokeTo(toWorld(p.x, p.y)) }
  }
}

/* ───────── fingers ───────── */
const pts = new Map(); let pinch = null;
const toWorld = (x, y) => ({ x: x / V.s + V.l, y: y / V.s + V.t });
const inDirt = p => ({ x: clamp(p.x, B.l + TUN + 6, B.r - TUN - 6), y: clamp(p.y, stroke && stroke.fill ? 6 : -3, B.b - TUN - 6) });
function touchDirt(x, y) { const s = stroke; if (s.fill) fill(x, y, TUN + 1); else dig(x, y); const b = s.box; b.l = Math.min(b.l, x - 22); b.r = Math.max(b.r, x + 22); b.t = Math.min(b.t, y - 22); b.b = Math.max(b.b, y + 22) }
function strokeTo(p) { const s = stroke, q = inDirt(p), n = Math.max(1, Math.ceil(hyp(s, q) / 4)), x = s.x, y = s.y; for (let i = 1; i <= n; i++) touchDirt(lerp(x, q.x, i / n), lerp(y, q.y, i / n)); s.x = q.x; s.y = q.y }
function strokeOn(p) { const q = inDirt(p); Object.assign(stroke, q, { on: 1, box: { l: 1e9, r: -1e9, t: 1e9, b: -1e9 } }); touchDirt(q.x, q.y); seen('dig') }
function strokeEnd() { const s = stroke; stroke = null; if (!s || !s.on) return; if (s.fill) packPockets(); else caveIn(s.box); navT = 0 }
function feed(x) { dropFood(x); seen('food') }
function startPinch() { const [a, b] = [...pts.values()]; pinch = { d: Math.max(20, hyp(a, b)), z: cam.z, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
cv.addEventListener('pointerdown', e => {
  if (e.button > 1) return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); const busy = shut() || closeFind(); hover = null; try { cv.setPointerCapture(e.pointerId) } catch { }
  const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), moved: 0, pan: mode === 'move' || e.button === 1 }; pts.set(e.pointerId, p); cam.vx = cam.vy = 0; glide = null; const w = toWorld(p.x, p.y); p.busy = busy; p.sky = !e.button && w.y <= 7 && !(mode === 'move' && antAt(w)); if (p.sky && !busy && $('card').hidden && pts.size === 1) mark2 = { x: w.x, y: w.y };
  if (pts.size === 2) { mark2 = null; strokeEnd(); const [a, b] = [...pts.values()]; a.pan = b.pan = true; a.moved = b.moved = 99; startPinch(); track = false; return }
  if (!p.pan && !busy && pts.size === 1) stroke = { fill: mode === 'fill', on: 0, at: p, sky: w.y <= 7, x: w.x, y: w.y };
});
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !pts.size) { hover = { x: e.clientX, y: e.clientY } } return } const dx = e.clientX - p.x, dy = e.clientY - p.y, now = performance.now(), gap = Math.max(8, now - (p.t || p.at)) / 1000; p.x = e.clientX; p.y = e.clientY; p.t = now; p.moved = Math.max(p.moved, Math.hypot(p.x - p.x0, p.y - p.y0)); if (p.moved >= 9) mark2 = null;
  if (pinch && pts.size > 1) { const [a, b] = [...pts.values()], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; cam.x -= (x - pinch.x) / V.s; cam.y -= (y - pinch.y) / V.s; pinch.x = x; pinch.y = y; aim(); zoomAt(pinch.z * hyp(a, b) / pinch.d, x, y); tidyHints(); return }
  if (p.pan) { if (p.moved > 7) { track = false; cam.x -= dx / V.s; cam.y -= dy / V.s; cam.vx = lerp(cam.vx, -dx / V.s / gap, .4); cam.vy = lerp(cam.vy, -dy / V.s / gap, .4); aim(); tidyHints() } return }
  const s = stroke; if (!s) return; const w = toWorld(p.x, p.y);
  if (s.on) return strokeTo(w); if (p.moved < 5) return;
  if (!s.sky) { strokeOn(toWorld(p.x0, p.y0)); return strokeTo(w) }
  if (w.y > 10) { strokeOn({ x: s.x, y: -3 }); strokeTo(w); s.sky = 0; mark2 = null } else s.x = w.x;
});
function release(e, ok) {
  const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); mark2 = null; if (pinch) { if (pts.size < 2) pinch = null; else startPinch(); cam.vx = cam.vy = 0; return }
  if (p.pan) { if (performance.now() - (p.t || 0) > 80) cam.vx = cam.vy = 0; if (ok && p.moved < 8) { cam.vx = cam.vy = 0; if (p.sky) { if (!p.busy && $('card').hidden) feed(toWorld(p.x, p.y).x); else closeCard() } else if (!e.button) tapAnt(toWorld(p.x, p.y)) } return }
  const s = stroke; if (s && !s.on && ok && !p.busy) { if (s.sky) { if (p.moved < 9) feed(s.x) } else { const l = !s.fill && lootAt(s); l ? meetLoot(l) : strokeOn({ x: s.x, y: s.y }) } } strokeEnd();
}
cv.addEventListener('pointerup', e => release(e, 1)); cv.addEventListener('pointercancel', e => release(e, 0)); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); track = false; glide = null; const u = e.deltaMode ? 30 : 1; if (e.ctrlKey || e.metaKey) zoomAt(cam.z * Math.exp(-e.deltaY * u * .008), e.clientX, e.clientY); else { cam.x += (e.shiftKey ? e.deltaY || e.deltaX : e.deltaX) * u / V.s; cam.y += (e.shiftKey ? 0 : e.deltaY) * u / V.s; aim(); tidyHints() } }, { passive: false });
for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, e => e.preventDefault());

/* ───────── modes and hints ───────── */
const TIPS = { move: 'Drag to scroll. Tap an ant or treasure for details.', dig: 'Drag to dig.', fill: 'Drag to add dirt.' };
cv.addEventListener('pointerleave', () => { hover = null });
let toastT = 0; function toast(s, t = 2600) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), t) }
function setMode(m, quiet) { mode = m; for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m); cv.classList.toggle('move', m === 'move'); closeFind(); if (m !== 'move') closeCard(); if (!quiet) toast(TIPS[m]); showHints() }
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);
$('home').onclick = () => { if (!queen) return; tidyHints(); cam.z = Math.max(.8, cam.z); flyTo({ x: queen.px, y: queen.py }); if (mode === 'move') meet(queen) };
function seen(k) { did[k] = 1; showHints() }
let away = 0; function tidyHints() { if (!away) { away = 1; showHints() } }
function showHints() { $('hDig').classList.toggle('gone', !!did.dig || !!away || mode !== 'dig'); $('hFood').classList.toggle('gone', !!did.food || !!away) }

/* ───────── ant and treasure details ───────── */
function antAt(p) { let b = null, bd = 24 / Math.min(1, V.s); for (const a of ants) { const r = a.job === 'queen' ? 14 : 0, d = Math.hypot(a.px + a.ux * 7 - p.x, a.py + a.uy * 7 - p.y) - r; if (d < bd) { bd = d; b = a } } return b }
function lootAt(p) { let b = null, bd = 20 / Math.min(1, V.s); for (const i of items) if (i.type === 'loot') { const d = Math.hypot(i.x - p.x, i.y - p.y); if (d < bd) { bd = d; b = i } } return b }
function tapAnt(p) { const a = antAt(p), l = lootAt(p), far = a ? Math.hypot(a.px + a.ux * 7 - p.x, a.py + a.uy * 7 - p.y) : 1e9; l && Math.hypot(l.x - p.x, l.y - p.y) < far + 4 ? meetLoot(l) : a ? meet(a) : closeCard() }
function meetLoot(l) {
  closeCard(); const F = FIND[l.kind], q = $('findPic').getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 216, 168); q.setTransform(5, 0, 0, 5, 108, 84); q.lineCap = 'round'; F.draw(q);
  $('findName').textContent = F.n; $('findSay').textContent = F.say; const same = items.filter(i => i.type === 'loot' && i.kind === l.kind).length;
  $('findMeta').textContent = `Dug up on day ${l.day}, ${l.deep} cm down. ` + (l.held ? `${l.held.name} is carrying it.` : l.room ? (l.by1 ? `${l.by1} carried it to the treasure room.` : 'It is in the treasure room.') : rolesOf('treasure').length ? 'An ant will carry it to the treasure room.' : 'The colony needs a treasure room to store it.') + (same > 1 ? ` You have ${same} of these.` : '');
  $('findSet').textContent = `${lootKinds()} of ${Object.keys(FIND).length} kinds found`; $('find').hidden = false;
}
function closeFind() { const was = !$('find').hidden; $('find').hidden = true; return was }
$('findShut').onclick = closeFind; onFind.push(l => toast(`You found a ${FIND[l.kind].n.toLowerCase()}.`));
function meet(a) { closeFind(); cam.vx = cam.vy = 0; follow = a; track = true; glide = null; $('card').hidden = false; $('antName').value = a.name; fillCard() }
function closeCard() { if (document.activeElement === $('antName')) $('antName').blur(); follow = null; track = false; $('card').hidden = true }
const DONE = { food: n => `${n} food collected`, dirt: n => `${n} dirt moved`, fed: n => `${n} ${n === 1 ? 'meal' : 'meals'} given`, eggs: n => `${n} ${n === 1 ? 'egg' : 'eggs'} laid`, bugs: n => `${n} ${n === 1 ? 'beetle' : 'beetles'} chased`, tidy: n => `${n} trash moved`, shrooms: n => `${n} ${n === 1 ? 'mushroom' : 'mushrooms'} picked`, loot: n => `${n} ${n === 1 ? 'treasure' : 'treasures'} carried`, built: n => `${n} ${n === 1 ? 'twig' : 'twigs'} placed` };
const LIKES = { music: 'dancing', paint: 'painting', checkers: 'checkers', ball: 'playing with a ball', knit: 'knitting', book: 'reading' };
const daysOld = a => { const d = Math.floor(a.age / 300); return d < 1 ? 'hatched today' : d === 1 ? '1 day old' : d + ' days old' };
function fillCard() {
  const a = follow; if (!a) return; const Q = a.job === 'queen'; portrait($('cardPic'), { job: a.job, age: a.age, hue: a.hue }, Q ? 3.2 : 5, Q ? 126 : 96, Q ? 128 : 136);
  $('antJob').textContent = JOB[a.job].one + ', ' + daysOld(a) + (a.age > a.life * .85 && !Q ? ', old' : ''); $('antDoing').textContent = a.sleep > 0 ? 'Sleeping' : a.doing;
  const e = Q ? a.fed : a.e, bar = (el, v) => { el.style.width = clamp(v, 0, 1) * 100 + '%' }; bar($('barE'), e); $('barE').className = e < .25 ? 'low' : ''; bar($('barR'), 1 - a.tired); $('lblR').hidden = $('lblF').hidden = Q; bar($('barF'), a.fun);
  $('antDone').textContent = Object.entries(a.st).filter(([, n]) => n).map(([k, n]) => DONE[k](n)).join(', ') || 'No work done yet'; if (!Q) $('antDone').textContent += `. Likes ${LIKES[a.hob]}.`;
}
$('cardShut').onclick = closeCard;
$('antName').oninput = e => { const v = e.target.value.trim(); if (follow && v) { follow.name = v; follow.mine = 1 } };
$('antName').onblur = e => { if (follow) e.target.value = follow.name; saveNow() };
for (const id of ['antName', 'colName']) $(id).onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); if (e.key !== 'Escape') e.stopPropagation() };
onDeath.push(a => { if (a !== follow && !a.mine) return; if (a === follow) closeCard(); toast(`${a.name} died. Age: ${Math.floor(a.age / 300)} ${Math.floor(a.age / 300) === 1 ? 'day' : 'days'}.`, 5000) });

/* ───────── panels ───────── */
const sheets = { panel: $('stats'), menu: $('menuBtn') };
function shut() { let was = false; for (const id in sheets) { was = was || $(id).classList.contains('open'); $(id).classList.remove('open'); sheets[id].setAttribute('aria-expanded', false) } return was }
function show(id) { const was = $(id).classList.contains('open'); shut(); closeCard(); closeFind(); if (was) return; $(id).classList.add('open'); sheets[id].setAttribute('aria-expanded', true); id === 'menu' ? listColonies() : (portraits(), roster()) }
for (const id in sheets) sheets[id].onclick = () => show(id); for (const b of document.querySelectorAll('[data-shut]')) b.onclick = shut;
addEventListener('keydown', e => { if (e.key === 'Escape') { shut(); closeCard(); closeFind() } const m = { 1: 'move', 2: 'dig', 3: 'fill' }[e.key]; if (m) setMode(m); const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { track = false; glide = null; tidyHints(); cam.vx = k[0] * 420 / cam.z; cam.vy = k[1] * 420 / cam.z } });
$('jobs').innerHTML = Object.entries(JOB).map(([k, j]) => `<li><canvas width="186" height="138" id="s-${k}" aria-hidden="true"></canvas><div><b>${j.n}</b><span>${j.d}</span></div><strong id="n-${k}">0</strong></li>`).join('');
function portraits() { for (const k in JOB) portrait($('s-' + k), { job: k }, k === 'queen' ? 2.75 : k === 'guard' ? 4.1 : 4.8, k === 'queen' ? 110 : 88, k === 'queen' ? 108 : 116) }
function roster() {
  $('rosterName').textContent = colony.name; for (const k in JOB) $('n-' + k).textContent = ants.filter(a => a.job === k).length;
  const about = o => !o.joined ? 'Cut off. Dig a tunnel to it.' : !o.reach ? `Empty until the colony has ${o.need} ants.` : o.role ? (o.why.startsWith('repl') ? 'It is ' : 'Chosen because it is ') + o.why + '.' : 'Ants are checking it.';
  $('rooms').innerHTML = rooms.length ? rooms.map(o => `<li><i style="background:${o.role ? ROLE[o.role].tint : o.reach ? '#ffe08a' : '#160a18'}"></i><div><b>${o.role ? ROLE[o.role].full : o.reach ? 'New room' : 'Empty room'}</b><span>${about(o)}</span></div></li>`).join('') : '<li><i></i><div><b>None yet</b><span>Draw a circle in the dirt to make one.</span></div></li>';
}
function thumb(el, d) {
  const q = el.getContext('2d'); q.fillStyle = '#b8683c'; q.fillRect(0, 0, 124, 124); q.fillStyle = '#6fd0ee'; q.fillRect(0, 0, 124, 16); q.fillStyle = '#7cc242'; q.fillRect(0, 14, 124, 5); if (!d || !d.dirt) return;
  const m = document.createElement('canvas'); m.width = d.dirt.w; m.height = d.dirt.h; const x = m.getContext('2d'), im = x.createImageData(m.width, m.height); eachDirt(d.dirt, (i, j, v) => { if (v > 0) im.data.set([58, 28, 46, 255], (j * m.width + i) * 4) }); x.putImageData(im, 0, 0);
  const s = Math.min(112 / m.width, 98 / m.height); q.drawImage(m, 62 - m.width * s / 2, 17, m.width * s, m.height * s);
}
function listColonies() {
  saveNow(); $('colName').value = colony.name; $('saveNote').textContent = canSave ? 'Colonies are saved in this browser.' : 'This browser is blocking saves. Your colonies will be lost when you close the page.';
  const ul = $('colonies'); ul.textContent = '';
  for (const e of index().list.sort((a, b) => (b.id === colony.id) - (a.id === colony.id) || b.at - a.at)) {
    const li = document.createElement('li'), here = e.id === colony.id; li.className = here ? 'here' : ''; li.innerHTML = '<button class="visit"><canvas width="124" height="124" aria-hidden="true"></canvas><div><b></b><span></span></div></button><button class="btn bin">Delete</button>';
    li.querySelector('b').textContent = e.name; li.querySelector('span').textContent = `${e.ants} ants, day ${e.day}${here ? ', open now' : ''}`; thumb(li.querySelector('canvas'), store.get(slotKey(e.id)));
    li.querySelector('.visit').onclick = () => { if (!here) { saveNow(); openColony(e.id); toast('Opened ' + colony.name) } shut() };
    const bin = li.querySelector('.bin'); bin.setAttribute('aria-label', 'Delete ' + e.name); bin.onclick = () => { if (!bin.classList.contains('sure')) { bin.classList.add('sure'); bin.textContent = 'Confirm'; bin.setAttribute('aria-label', 'Confirm: delete ' + e.name); setTimeout(() => { bin.classList.remove('sure'); bin.textContent = 'Delete'; bin.setAttribute('aria-label', 'Delete ' + e.name) }, 3000); return } deleteColony(e.id); listColonies() }; ul.append(li);
  }
}
$('colName').oninput = e => { const v = e.target.value.trim(); if (v) { colony.name = v; const b = document.querySelector('#colonies .here b'); if (b) b.textContent = v } };
$('colName').onblur = e => { e.target.value = colony.name; saveNow() };
$('fresh').onclick = () => { newColony(); shut(); setMode('dig', 1); toast('Started ' + colony.name) };

/* ───────── the loop ───────── */
let hudT = 0, saveT = 5, last = 0, said = '', slow = 0, work = 0, pace = .016;
function hud() { $('nAnts').textContent = ants.length; $('nFood').textContent = stored().length; const babies = items.filter(isBrood).length; $('nBrood').textContent = babies; $('nBrood').nextSibling.data = babies === 1 ? ' baby' : ' babies'; const w = wish(); if (w !== said) $('wish').textContent = said = w; if ($('panel').classList.contains('open')) roster(); fillCard() }
function frame(t) { requestAnimationFrame(frame); const d = Math.min(.05, (t - last) / 1000 || .016); last = t;
  /* if there are fewer than 30 frames a second, lower the resolution */
  pace = lerp(pace, d, .04); slow = clamp(slow + (pace > .035 ? 1 : -.7), 0, 200); if (slow > 120 && sharp > 1 && !document.hidden) { sharp -= .5; slow = 0; layout() }
  const t0 = performance.now(); update(d); moveCam(d); render(); work = lerp(work, performance.now() - t0, .05); strain = clamp(work / 18, 1, 2); if ((hudT -= d) < 0) { hudT = .4; hud() } if ((saveT -= d) < 0 && !stroke) { const a = performance.now(); saveNow(); saveT = 6 + Math.min(20, (performance.now() - a) * .5) } }
function start(d) {
  layout(); const ix = index(); let old = store.get(OLD);
  if (d && d.farm && d.id) openColony(d.id, d.farm);
  else if (ix.list.length) openColony((ix.list.find(c => c.id === ix.cur) || ix.list[0]).id);
  else if (old && old.v === 1) { openColony(newId(), old); if (canSave) store.del(OLD) }
  else newColony();
  setMode('dig', 1); hud(); if (document.fonts) document.fonts.load('800 14px Grandstander').then(forgetPictures, () => { });
  let w0 = innerWidth, late = false; addEventListener('resize', () => { if (document.activeElement && document.activeElement.tagName === 'INPUT' && innerWidth === w0) { late = true; return } w0 = innerWidth; layout() });
  /* the on-screen keyboard changes the window size. Wait until typing ends before changing the layout */
  addEventListener('focusout', () => { if (late) { late = false; w0 = innerWidth; layout() } });
  addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow() }); requestAnimationFrame(frame);
}
{ const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ id: colony.id, farm: pack() })); hot && hot.ready ? hot.ready(start) : start(hot && hot.data) }
