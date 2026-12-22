/* Painting: soil tiles, sprites, sky, and the frame itself. */

const cv = $('farm'), c = cv.getContext('2d');
let SK = -150;                                  /* top of the sky */
function mixCol(a,b,t){const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return`rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],t))).join()})`}
const world = q => q.setTransform(V.k, 0, 0, V.k, -V.l * V.k, -V.t * V.k);
const wave = (x, s, a) => Math.sin(x * .013 + s * 2.1) * a + Math.sin(x * .031 + s * 5.3) * a * .45;

/* ───────── soil, painted in tiles so scrolling costs nothing ───────── */
const T = 256, TOP = -16, tiles = new Map(); let spareCanvases = [], frameNo = 0;
const tileKey = (i, j) => i + ',' + j;
function dirtyArea(l, t, r, b) { for (let j = Math.max(0, Math.floor((t - TOP) / T)); j <= Math.floor((b - TOP) / T); j++) for (let i = Math.floor(l / T); i <= Math.floor(r / T); i++) { const q = tiles.get(tileKey(i, j)); if (q) q.dirty = 1 } }
function dropTiles() { for (const t of tiles.values()) spareCanvases.push(t.cv); tiles.clear() }
function drawTiles() {
  frameNo++; const i0 = Math.floor(V.l / T), i1 = Math.floor(V.r / T), j0 = Math.max(0, Math.floor((V.t - TOP) / T)), j1 = Math.floor((V.b - TOP) / T);
  let quota = 3; const steady = performance.now() - cam.zoomed > 160;
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const key = tileKey(i, j); let t = tiles.get(key);
    if (!t) {
      if (tiles.size >= 56) { let o = null; for (const [k, v] of tiles) if (!o || v.used < o[1].used) o = [k, v]; if (o[1].used < frameNo - 1) { spareCanvases.push(o[1].cv); tiles.delete(o[0]) } }
      t = { i, j, cv: spareCanvases.pop() || document.createElement('canvas'), dirty: 1, k: 0, used: 0 }; tiles.set(key, t);
    }
    t.used = frameNo; const blank = !t.k || t.dirty;
    if (blank || t.k !== V.k && steady && quota > 0) { if (!blank) quota--; paintTile(t) }
    const x = Math.round((i * T - V.l) * V.k), y = Math.round((TOP + j * T - V.t) * V.k), s = Math.ceil((T + 2) * V.k) + 1; c.drawImage(t.cv, x, y, s, s);
  }
}
const BANDS = [[0, '#7a4630', '#8d5537', '#8a6a62'], [70, '#b8683c', '#c97a48', '#a98c80'], [190, '#d18a45', '#de9b55', '#c9b18f'], [320, '#b05c4b', '#bf6d59', '#9a7f93'], [450, '#82435a', '#935169', '#77648a'], [590, '#5b3357', '#6b4066', '#6b5c86'],
  [760, '#433a6b', '#52497d', '#6f74a8'], [940, '#2f4d70', '#3d5e84', '#6f93ad'], [1130, '#2b5a5c', '#386d6e', '#7aa39c'], [1330, '#4a4a3a', '#5b5b47', '#9a9a7a'], [1540, '#5e3535', '#724343', '#b07a6a'], [1760, '#7a2f35', '#913d3f', '#d08a5a']];
const bandAt = (x, y) => { let b = 0; BANDS.forEach((B, i) => { if (y > B[0] + (i ? wave(x, i, 13) : 0)) b = i }); return b };
function rock(q,x,y,r,col,hi,s){q.save();q.translate(x,y);q.rotate(s*6);q.beginPath();const n=7;for(let i=0;i<=n;i++){const a=i/n*TAU,k=r*(.8+hash(i%n,s*999|0)*.35),X=Math.cos(a)*k*1.25,Y=Math.sin(a)*k;i?q.lineTo(X,Y):q.moveTo(X,Y)}q.closePath();q.lineJoin='round';q.lineWidth=3;q.strokeStyle=q.fillStyle=col;q.fill();q.stroke();q.rotate(-s*6);q.fillStyle=hi;q.beginPath();q.ellipse(-r*.25,-r*.35,r*.5,r*.22,-.3,0,TAU);q.fill();q.restore()}
function paintGround(q, x0, y0, x1, y1) {
  const a = Math.floor(x0 / 6) * 6 - 6;
  BANDS.forEach(([y, col], i) => { if (y > y1 + 22 || BANDS[i + 1] && BANDS[i + 1][0] < y0 - 22) return; q.fillStyle = col; q.beginPath(); q.moveTo(a, y1 + 5); for (let x = a; x <= x1 + 12; x += 6) q.lineTo(x, i ? y + wave(x, i, 13) : 0); q.lineTo(x1 + 12, y1 + 5); q.fill() });
  for (let gy = Math.max(0, Math.floor((y0 - 60) / 26)); gy < (y1 + 20) / 26; gy++) for (let gx = Math.floor((x0 - 50) / 30); gx < (x1 + 20) / 30; gx++) {
    const h = hash(gx + 500, gy + 9), h2 = hash(gx + 77, gy + 431), x = gx * 30 + h * 30, y = gy * 26 + 16 + h2 * 18, b = BANDS[bandAt(x, y)];
    q.fillStyle = b[2]; q.beginPath(); q.ellipse(x, y, 3 + h * 7, 1.6 + h2 * 2.4, 0, 0, TAU); q.fill(); if (h > .88 && y > 40) rock(q, x, y + 6, 5 + h2 * 7, b[3], '#ffffff40', h2);
  }
  q.lineCap = 'round';
  if (y0 < 90) for (let i = Math.floor((x0 - 90) / 70); i < (x1 + 30) / 70; i++) { const x = i * 70 + hash(i + 40, 3) * 50, L = 30 + hash(i + 40, 8) * 46; q.strokeStyle = '#e7c79a'; for (const [dx, l, w] of [[0, 1, 3], [-12, .6, 2], [10, .7, 1.8]]) { q.lineWidth = w; q.beginPath(); q.moveTo(x, 4); q.quadraticCurveTo(x + dx * .2, L * l * .5, x + dx, L * l); q.stroke() } }
  eachFind(x0 - 30, y0 - 30, x1 + 30, y1 + 30, t => { q.save(); q.translate(t.x, t.y); q.rotate(t.tilt); FIND[t.kind].draw(q); q.restore() });
  if (y0 < 30) { q.fillStyle = '#4f9a34'; q.beginPath(); const s = Math.floor(x0 / 11) * 11 - 11; q.moveTo(s, 0); for (let x = s; x < x1 + 16; x += 11) q.quadraticCurveTo(x + 5.5, 13 + hash(x | 0, 2) * 7, x + 11, 6); q.lineTo(x1 + 30, 0); q.fill(); q.fillStyle = '#7cc242'; q.fillRect(x0 - 5, -.5, x1 - x0 + 20, 5.5) }
}
/* outline of the open space inside a patch of the grid, as smooth closed loops */
function contour(i0, i1, j0, j1) {
  const v = (i, j) => i <= i0 || i >= i1 || j <= j0 || j >= j1 ? -1 : f[j * GX + i], next = new Map(), P = new Map();
  const pt = (id, i, j, h) => { if (P.has(id)) return; const a = v(i, j), b = h ? v(i + 1, j) : v(i, j + 1), t = a / (a - b); P.set(id, h ? [X0 + (i + t) * C, Y0 + j * C] : [X0 + i * C, Y0 + (j + t) * C]) };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const k = (v(i, j) > 0) * 8 + (v(i + 1, j) > 0) * 4 + (v(i + 1, j + 1) > 0) * 2 + (v(i, j + 1) > 0) * 1; if (!k || k === 15) continue;
    const n = j * GX + i, T = n * 2, L = n * 2 + 1, B = (n + GX) * 2, R = (n + 1) * 2 + 1, go = (s, e) => { for (const x of [s, e]) x === T ? pt(T, i, j, 1) : x === B ? pt(B, i, j + 1, 1) : x === L ? pt(L, i, j, 0) : pt(R, i + 1, j, 0); next.set(s, e) };
    switch (k) { case 8: go(L, T); break; case 4: go(T, R); break; case 2: go(R, B); break; case 1: go(B, L); break; case 12: go(L, R); break; case 6: go(T, B); break; case 3: go(R, L); break; case 9: go(B, T); break; case 14: go(L, B); break; case 7: go(T, L); break; case 11: go(R, T); break; case 13: go(B, R); break; case 10: go(L, T); go(R, B); break; case 5: go(T, R); go(B, L) }
  }
  if (!next.size) return null; const path = new Path2D();
  while (next.size) {
    let s = next.keys().next().value, e = s; const l = []; do { const m = next.get(e); next.delete(e); l.push(P.get(e)); e = m } while (e !== s && e !== undefined && next.has(e));
    if (l.length < 4) continue; const z = l.length; path.moveTo((l[z - 1][0] + l[0][0]) / 2, (l[z - 1][1] + l[0][1]) / 2); for (let i = 0; i < z; i++) { const a = l[i], b = l[(i + 1) % z]; path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) } path.closePath();
  }
  return path;
}
function paintTile(t) {
  t.dirty = 0; t.k = V.k; const size = Math.ceil((T + 2) * V.k) + 1; if (t.cv.width !== size || t.cv.height !== size) t.cv.width = t.cv.height = size;
  const q = t.cv.getContext('2d'), x0 = t.i * T, y0 = TOP + t.j * T, x1 = x0 + T + 3, y1 = y0 + T + 3, w = x1 - x0 + 2, h = y1 - y0 + 2;
  q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, size, size); q.setTransform(V.k, 0, 0, V.k, -x0 * V.k, -y0 * V.k); q.lineJoin = 'round'; paintGround(q, x0, y0, x1, y1);
  const g = v => Math.floor((v - X0) / C), i0 = clamp(g(x0) - 6, 0, GX - 2), i1 = clamp(g(x1) + 7, 1, GX - 1), j0 = clamp(Math.floor((y0 - Y0) / C) - 6, 0, GY - 2), j1 = clamp(Math.ceil((y1 - Y0) / C) + 6, 1, GY - 1); if (i1 <= i0 || j1 <= j0) return;
  const p = contour(i0, i1, j0, j1); if (!p) return;
  const clip = y => { q.beginPath(); q.rect(x0 - 1, Math.max(y0, y), w, h); q.clip() };
  q.save(); clip(9); q.strokeStyle = '#ffd9a028'; q.lineWidth = 13; q.stroke(p); q.restore();
  q.save(); clip(-.6); q.clip(p); q.fillStyle = '#432436'; q.fillRect(x0 - 1, y0, w, h);
  const here = rooms.filter(o => o.bb.l < x1 + 40 && o.bb.r > x0 - 40 && o.bb.t < y1 + 40 && o.bb.b > y0 - 40);
  for (const o of here) { q.fillStyle = o.role ? ROLE[o.role].tint : '#57334a'; q.beginPath(); for (const n of o.core) if ((n % GX + (n / GX | 0)) % 2 === 0 || n === o.mid) { const r = dt[n] * C + 3, x = nx(n), y = ny(n); q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU) } q.fill() }
  q.fillStyle = '#ffffff12'; for (let y = Math.max(0, Math.floor((y0 - 20) / 17)) * 17 + 6; y < y1; y += 17) for (let x = Math.floor((x0 - 20) / 19) * 19; x < x1 + 8; x += 19) { const e = hash(x, y); if (e > .45) { q.beginPath(); q.ellipse(x + e * 15, y + hash(y, x) * 12, 2 + e * 3, 1.3 + e, 0, 0, TAU); q.fill() } }
  q.save(); q.translate(0, 5); q.strokeStyle = '#1d0a1a66'; q.lineWidth = 13; q.stroke(p); q.restore();
  for (const o of here) if (o.role) decor(q, o);
  paintWood(q, i0, i1, j0, j1);
  /* places the colony hasn't settled yet: dark, with a few cobwebs */
  q.fillStyle = '#160a18a8'; q.beginPath(); let any = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = j * GX + i; if (j > 2 && f[n] > 0 && !known[n]) { any = 1; const x = X0 + i * C, y = Y0 + j * C; q.moveTo(x + 6.5, y); q.arc(x, y, 6.5, 0, TAU) } }
  if (any) { q.fill(); q.strokeStyle = '#e9dcf059'; q.lineWidth = .9; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const n = j * GX + i; if (j > 4 && f[n] > 0 && !known[n] && f[n - GX] <= 0 && hash(i, j) > .87) web(q, X0 + i * C, Y0 + j * C - 5, 12 + hash(j, i) * 8) } }
  q.restore(); q.save(); clip(4.5); q.strokeStyle = INK; q.lineWidth = 3.2; q.stroke(p); q.restore();
}
function web(q, x, y, r) { q.beginPath(); for (let i = 0; i < 5; i++) { const a = .3 + i * .64; q.moveTo(x, y); q.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) } for (const k of [.35, .65, .92]) for (let i = 0; i < 4; i++) { const a = .3 + i * .64, b = a + .64, m = a + .32; q.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); q.quadraticCurveTo(x + Math.cos(m) * r * k * .8, y + Math.sin(m) * r * k * .8, x + Math.cos(b) * r * k, y + Math.sin(b) * r * k) } q.stroke() }
function decor(q,o){const b=o.base,L=(cols,r,dy=0)=>b.forEach((s,i)=>{if(s.p)return;q.fillStyle=cols[i%cols.length];q.beginPath();q.arc(s.x,s.fy+dy,r+hash(i,o.id)*2,0,TAU);q.fill()});
  const m=b.some(s=>!s.p)?b.filter(s=>!s.p).reduce((a,s)=>Math.abs(s.x-o.x)<Math.abs(a.x-o.x)?s:a):{x:o.x,fy:o.y+15};
  if(o.role==='hobby'){
    const w=(o.bb.r-o.bb.l)*.36,y=o.top+10,n=Math.max(5,Math.round(w/7)),col=['#ffd02e','#ff7aa8','#8fe0d0','#ffb35c'];q.fillStyle='#d6536b';q.beginPath();q.ellipse(m.x,m.fy,Math.min(46,w),6.5,0,0,TAU);q.fill();q.strokeStyle='#ffe0b0';q.lineWidth=1.6;q.beginPath();q.ellipse(m.x,m.fy,Math.min(38,w*.8),4.4,0,0,TAU);q.stroke();
    q.strokeStyle='#2a1220';q.lineWidth=1.3;q.beginPath();q.moveTo(o.x-w,y-2);q.quadraticCurveTo(o.x,y+12,o.x+w,y-2);q.stroke();for(let i=0;i<=n;i++){const t=i/n,x=o.x-w+t*w*2,yy=y-2+4*t*(1-t)*7;disc(q,x,yy+2.4,5,col[i%4]+'33');disc(q,x,yy+2.4,2.2,col[i%4])}
    for(const s of o.fun)prop(q,s)}
  if(o.role==='treasure'){L(['#c9a227','#e8c84a','#b58a1e'],5,4);for(const s of o.slots){q.fillStyle='#8a2f5c';q.strokeStyle=INK;q.lineWidth=1.3;const y=s.y+11;q.beginPath();q.roundRect(s.x-8,y-4,16,5,2);q.fill();q.stroke();q.fillStyle='#ffd35c';q.fillRect(s.x-6.5,y-.4,13,1.2)}}
  if(o.role==='queen'){q.fillStyle='#ffc933';q.beginPath();q.ellipse(m.x,m.fy,33,8,0,0,TAU);q.fill();q.fillStyle='#d6336c';q.beginPath();q.ellipse(m.x,m.fy-1,29,6.5,0,0,TAU);q.fill();
    const col=['#ffc933','#ff7aa8','#8fe0d0'];q.lineWidth=1.4;q.strokeStyle='#fff8';const y=o.top+9,w=26;q.beginPath();q.moveTo(o.x-w,y-3);q.quadraticCurveTo(o.x,y+9,o.x+w,y-3);q.stroke();for(let i=0;i<6;i++){const t=(i+.5)/6,x=o.x-w+t*w*2,yy=y-3+4*t*(1-t)*6;q.fillStyle=col[i%3];q.beginPath();q.moveTo(x-3.4,yy);q.lineTo(x+3.4,yy);q.lineTo(x,yy+7);q.fill()}}
  if(o.role==='nursery')L(['#8bb84a','#a5cf5c','#76a63e'],7.5,1.5);
  if(o.role==='pantry')L(['#b98a4a','#d1a35d'],7,2);
  if(o.role==='trash')L(['#6d7032','#828a3c','#5c5c2c'],8,2);
  if(o.role==='garden')L(['#4b2f23','#5d3d2b'],8,2);
  if(o.role==='bunks')b.forEach((s,i)=>{if(i%2)return;q.fillStyle=i%4?'#6fae52':'#8cc765';q.beginPath();q.ellipse(s.x,s.fy-1,9,3.6,0,0,TAU);q.fill();q.strokeStyle='#3d7a34';q.lineWidth=1;q.beginPath();q.moveTo(s.x-8,s.fy-1);q.lineTo(s.x+8,s.fy-1);q.stroke()});
  if(o.role==='guards'){L(['#8a4a3a','#9c5844'],7,3);const x=o.x,y=o.y-6;q.lineWidth=2.4;q.strokeStyle='#d9b27a';q.beginPath();q.moveTo(x-12,y+11);q.lineTo(x+12,y-11);q.moveTo(x+12,y+11);q.lineTo(x-12,y-11);q.stroke();q.fillStyle='#5b8fd1';q.strokeStyle='#ffe08a';q.lineWidth=2;q.beginPath();q.moveTo(x-7,y-7);q.lineTo(x+7,y-7);q.quadraticCurveTo(x+7,y+4,x,y+9);q.quadraticCurveTo(x-7,y+4,x-7,y-7);q.fill();q.stroke()}}


/* things to do in the hobby room, drawn standing on (0,0) */
function prop(q,s){q.save();q.translate(s.x,s.y);q.strokeStyle=INK;q.lineWidth=1.5;q.lineJoin=q.lineCap='round';const box=(x,y,w,h,col,r=1.5)=>{q.fillStyle=col;q.beginPath();q.roundRect(x,y,w,h,r);q.fill();q.stroke()};
  if(s.kind==='music'){box(-6,-8,12,8,'#9c5f34');q.beginPath();q.moveTo(3,-8);q.lineTo(1,-13);q.stroke();q.fillStyle='#ffd02e';q.beginPath();q.moveTo(0,-12);q.quadraticCurveTo(-3,-17,-11,-15);q.quadraticCurveTo(-9,-25,4,-23);q.quadraticCurveTo(5,-15,0,-12);q.fill();q.stroke()}
  if(s.kind==='paint'){q.lineWidth=2;q.strokeStyle='#d9a566';q.beginPath();q.moveTo(-4,0);q.lineTo(2,-24);q.lineTo(9,0);q.stroke();q.strokeStyle=INK;q.lineWidth=1.5;box(-6,-22,16,13,'#fff8e6',1);disc(q,1,-14.500,2.700,'#f2673a');disc(q,5,-16.500,2.300,'#f2673a');q.fillStyle='#7cc242';q.fillRect(-5,-11.500,14,1.900)}
  if(s.kind==='checkers'){box(-1.500,-8,3,8,'#9c5f34');box(-8,-11,16,3.500,'#fff8e6',1);q.fillStyle=INK;for(let i=0;i<4;i++)q.fillRect(-7+i*4,-10.500,2,2.500);disc(q,-4,-12.500,1.500,'#d9432b');disc(q,3,-12.500,1.500,'#4fb6c9')}
  if(s.kind==='ball'){disc(q,0,-5,5,'#fff');q.fillStyle='#d9432b';q.beginPath();q.arc(0,-5,5,-.6,.9);q.lineTo(0,-5);q.fill();q.fillStyle='#4fb6c9';q.beginPath();q.arc(0,-5,5,2.500,4);q.lineTo(0,-5);q.fill();q.beginPath();q.arc(0,-5,5,0,TAU);q.stroke()}
  if(s.kind==='knit'){box(-7,-5,14,5,'#c08a4e',2);disc(q,-2.500,-7,3.600,'#ff7aa8');disc(q,3,-6.800,3,'#8fe0d0');q.strokeStyle='#fff';q.lineWidth=.8;q.beginPath();q.arc(-2.500,-7,2,0,4);q.stroke();q.strokeStyle='#e8c84a';q.lineWidth=1.300;q.beginPath();q.moveTo(-1,-6);q.lineTo(6,-15);q.moveTo(1,-6);q.lineTo(-6,-14);q.stroke()}
  if(s.kind==='book'){box(-9,-4,7,4,'#4fb6c9',1);box(-8,-8,7,4,'#d9432b',1);box(2,-3,9,3,'#ffd02e',1);q.lineWidth=1.500;q.beginPath();q.moveTo(6.500,-3);q.lineTo(6.500,-15);q.stroke();q.fillStyle='#ffe08a';q.beginPath();q.moveTo(1,-13);q.lineTo(4,-20);q.lineTo(9,-20);q.lineTo(12,-13);q.closePath();q.fill();q.stroke()}
  q.restore()}

/* ───────── sprites ───────── */
const HAT={
  digger(q){q.fillStyle='#ffd02e';q.beginPath();q.arc(6.2,-10,4.6,Math.PI,TAU);q.fill();q.stroke();q.beginPath();q.moveTo(.6,-10);q.lineTo(12.6,-10);q.lineWidth=2.2;q.stroke();q.strokeStyle='#ffd02e';q.lineWidth=1.2;q.stroke()},
  nurse(q){q.fillStyle='#fff';q.beginPath();q.moveTo(2,-10);q.quadraticCurveTo(1.5,-16,6.5,-15.6);q.quadraticCurveTo(11.4,-16,10.6,-10.6);q.closePath();q.fill();q.stroke();heart(q,6.4,-12.6,1.7,'#ff5c8d')},
  forager(q){q.fillStyle='#7ed957';q.beginPath();q.moveTo(1.6,-9.6);q.quadraticCurveTo(3,-15.5,11,-11);q.quadraticCurveTo(7,-9,1.6,-9.6);q.fill();q.stroke();q.beginPath();q.moveTo(2,-10);q.quadraticCurveTo(-1,-13,-2,-16);q.stroke()},
  guard(q){q.fillStyle='#7ea6de';q.beginPath();q.arc(6.2,-9.4,4.9,Math.PI,TAU);q.closePath();q.fill();q.stroke();q.fillStyle='#ff5a4a';q.beginPath();q.ellipse(4.6,-15.6,4.6,1.9,-.35,0,TAU);q.fill();q.stroke()},
  cleaner(q){q.fillStyle='#4fc3dd';q.beginPath();q.arc(6.2,-9,4.6,Math.PI*1.02,TAU*.97);q.closePath();q.fill();q.stroke();q.beginPath();q.moveTo(2,-9.6);q.lineTo(-1.6,-12.4);q.lineTo(-1.2,-8.4);q.closePath();q.fill();q.stroke()},
  gardener(q){q.fillStyle='#f3c566';q.beginPath();q.ellipse(6.2,-10.6,7.4,1.8,.06,0,TAU);q.fill();q.stroke();q.beginPath();q.arc(6.2,-11,3.6,Math.PI,TAU);q.fill();q.stroke();q.strokeStyle='#d6336c';q.lineWidth=1.2;q.beginPath();q.moveTo(2.8,-11.8);q.lineTo(9.6,-11.8);q.stroke()},
  queen(q){q.fillStyle='#ffd02e';q.beginPath();q.moveTo(2.2,-10.8);q.lineTo(1.4,-16.4);q.lineTo(4.4,-13.8);q.lineTo(6.4,-17.4);q.lineTo(8.4,-13.8);q.lineTo(11.4,-16.4);q.lineTo(10.6,-10.8);q.closePath();q.fill();q.stroke();q.fillStyle='#ff5c8d';q.beginPath();q.arc(6.4,-12.6,1,0,TAU);q.fill()}};
function heart(q,x,y,r,col){q.fillStyle=col;q.beginPath();q.moveTo(x,y+r);q.bezierCurveTo(x-r*2,y-r*.4,x-r*.8,y-r*1.6,x,y-r*.5);q.bezierCurveTo(x+r*.8,y-r*1.6,x+r*2,y-r*.4,x,y+r);q.fill()}
function drawAnt(q,a){
  const Q=a.job==='queen',young=clamp(1-a.age/70,0,1),k=Q?1.62:(a.job==='guard'?1.2:1)*(1-young*.22),T=a.still?0:clock;
  q.save();q.translate(a.px,a.py);q.rotate(ang(a)+(a.act===3?Math.sin(T*7+a.id)*.16:0));if(a.act===3)q.translate(0,-Math.abs(Math.sin(T*7+a.id))*3.5);q.scale(a.sx*k||.01,k);q.lineCap=q.lineJoin='round';
  const zz=a.sleep>0,bob=a.moving?Math.sin(a.phase*2)*.35:zz?.9+Math.sin(T*2+a.id)*.3:Math.sin(T*2.4+a.id)*.25,nod=a.act===1?Math.sin(T*13+a.id)*.9:a.greet>0?Math.sin(T*22)*.5:0;
  const body=Q?'#e8503f':young>0?mixCol('#f2673a','#ffc08a',young):a.hue>.5?'#f2673a':'#e95b3b',lite=Q?'#ff8a6b':'#ff9561';
  /* legs in two tripods */
  for(const side of[1,0]){q.strokeStyle=side?'#8f2f35':'#d4553f';q.lineWidth=1.5;q.beginPath();
    for(let i=0;i<3;i++){const p=a.phase+((i+side)%2?Math.PI:0),s=a.moving?Math.sin(p)*2.5:0,up=a.moving?Math.max(0,Math.cos(p))*1.7:0,bx=-1.8+i*2.1,fx=[-6.2,.4,6][i]+s+(side?1:0);q.moveTo(bx,-5+bob);q.lineTo((bx+fx)/2+[-1.6,0,1.6][i],zz?-4:-7.2+bob-up*.4);q.lineTo(fx,-up)}q.stroke()}
  q.strokeStyle=INK;q.lineWidth=1.15;
  /* abdomen */
  q.save();const wig=a.act===2?Math.sin(T*18)*.13:0,ax=Q?-11.5:-7.4,ay=Q?-7.6:-6.4,rx=Q?10.5:5.6,ry=Q?6:4.3;q.translate(ax,ay+bob);q.rotate((Q?-.06:.16)+wig);q.fillStyle=body;q.beginPath();q.ellipse(0,0,rx,ry,0,0,TAU);q.fill();
  q.fillStyle=Q?'#ffd9a8':'#c23a2c';for(const s of Q?[-6,-2,2,6]:[-1.8,1.6]){q.beginPath();q.ellipse(s,0,Q?.9:.7,ry*Math.sqrt(Math.max(0,1-s*s/rx/rx))*.94,0,0,TAU);q.fill()}
  q.fillStyle=lite;q.beginPath();q.ellipse(-rx*.05,-ry*.5,rx*.5,ry*.2,0,0,TAU);q.fill();q.beginPath();q.ellipse(0,0,rx,ry,0,0,TAU);q.stroke();q.restore();
  /* thorax */
  q.fillStyle=body;q.beginPath();q.ellipse(-.2,-5.9+bob,3.3,2.7,-.1,0,TAU);q.fill();q.stroke();
  /* head */
  q.save();q.translate(0,bob+nod);
  const w=Math.sin(T*(a.moving?9:4)+a.id)*1.1+(a.greet>0?Math.sin(T*30)*1.3:0);q.lineWidth=1.2;q.beginPath();q.moveTo(8,-10.8);q.quadraticCurveTo(10.5,-15.5,13.6+w*.4,-14.2+w);q.moveTo(9,-10.2);q.quadraticCurveTo(12.6,-13.4,15.4,-11+w*.8);q.stroke();q.lineWidth=1.15;
  if(a.job==='guard'){q.fillStyle='#7a2430';q.beginPath();q.moveTo(9.6,-6);q.quadraticCurveTo(14.6,-6.4,13.4,-3);q.quadraticCurveTo(12,-4.6,9,-4.4);q.fill();q.stroke()}
  q.fillStyle=body;q.beginPath();q.ellipse(6.3,-7.8,4.5,4.1,.1,0,TAU);q.fill();q.stroke();
  q.fillStyle='#ff9f86';q.beginPath();q.arc(5.6,-5.9,1,0,TAU);q.fill();
  if(zz||(T*.7+a.id*1.7)%4<.12){q.beginPath();q.arc(8,-8,1.5,.2,Math.PI-.2);q.stroke()}
  else{q.fillStyle='#fff';q.beginPath();q.ellipse(8,-8.2,1.95,2.2,0,0,TAU);q.fill();q.lineWidth=.8;q.stroke();q.fillStyle=INK;q.beginPath();q.arc(8.6,-8,1.1,0,TAU);q.fill();q.fillStyle='#fff';q.beginPath();q.arc(8.95,-8.5,.4,0,TAU);q.fill();
    if(Q){q.lineWidth=.9;q.beginPath();q.moveTo(9.4,-10);q.lineTo(10.8,-11);q.moveTo(8,-10.5);q.lineTo(8.6,-11.7);q.stroke()}}
  q.lineWidth=.95;q.strokeStyle=INK;if(HAT[a.job]&&young<.75)HAT[a.job](q);
  q.restore();q.restore()}
function drawItem(q,it){q.save();q.translate(it.x,it.y);q.strokeStyle=INK;q.lineWidth=1;q.lineJoin='round';const h=hash(it.id,5);
  switch(it.type){
    case'food':q.rotate(h*2-1);q.fillStyle=KIND[it.kind].col;
      if(it.kind==='shroom'){q.rotate(1-h*2);q.fillRect(-1.4,-1,2.8,4);q.fillStyle='#e8577a';q.beginPath();q.arc(0,-.4,3.8,Math.PI,TAU);q.closePath()}
      else if(it.kind==='grape'){q.beginPath();q.arc(0,0,3.7,0,TAU)}else if(it.kind==='seed'){q.beginPath();q.ellipse(0,0,4.2,2.6,.4,0,TAU)}
      else{q.beginPath();q.roundRect(-3.7,-3.3,7.4,6.6,it.kind==='sugar'?1:2.2)}q.fill();q.stroke();q.fillStyle=it.kind==='cookie'?'#6b3a20':'#ffffff8c';q.beginPath();q.arc(-1.1,-1.3,1.1,0,TAU);q.fill();break;
    case'egg':q.rotate(h-.5);q.fillStyle='#fffdf3';q.beginPath();q.ellipse(0,0,2.8,3.7,0,0,TAU);q.fill();q.stroke();break;
    case'larva':{const g=1+Math.min(it.fed,2)*.16,w=Math.sin(clock*4+it.id)*.3;q.scale(g,g);q.fillStyle='#fff0cc';q.beginPath();q.arc(-2.6,.4+w,2.6,0,TAU);q.arc(0,-.5,3,0,TAU);q.arc(2.8,.2-w,2.8,0,TAU);q.stroke();q.fill();q.fillStyle=INK;q.beginPath();q.arc(2.6,-.6-w,.55,0,TAU);q.arc(4.3,-.6-w,.55,0,TAU);q.fill();if(it.hungry>.6||it.yum>0){q.fillStyle='#d6336c';q.beginPath();q.arc(3.5,.9-w,.9+Math.sin(clock*9+it.id)*.3,0,TAU);q.fill()}break}
    case'pupa':q.rotate((it.t>16?Math.sin(clock*26)*.16:0)+h*.6-.3);q.fillStyle='#e9c48c';q.beginPath();q.ellipse(0,0,5.4,3.5,0,0,TAU);q.fill();q.stroke();q.lineWidth=.7;q.beginPath();for(const x of[-2.4,0,2.4]){q.moveTo(x-.7,-3);q.quadraticCurveTo(x+.8,0,x-.7,3)}q.stroke();break;
    case'loot':{const on=it.room;q.scale(on?.86:.74,on?.86:.74);q.translate(0,on?0:-4);if(on){const g=q.createRadialGradient(0,0,2,0,0,21);g.addColorStop(0,'#fff3b066');g.addColorStop(1,'#fff3b000');q.fillStyle=g;q.fillRect(-21,-21,42,42)}q.lineCap='round';FIND[it.kind].draw(q);const t=(clock*.6+h)%1;if(t<.3){const s=Math.sin(t/.3*Math.PI)*4.500,x=8-h*16,y=-6;q.fillStyle='#fff';q.beginPath();q.moveTo(x,y-s);q.quadraticCurveTo(x,y,x+s,y);q.quadraticCurveTo(x,y,x,y+s);q.quadraticCurveTo(x,y,x-s,y);q.quadraticCurveTo(x,y,x,y-s);q.fill()}break}
    case'twig':q.lineCap='round';q.lineWidth=4.400;q.beginPath();q.moveTo(-9,1);q.lineTo(9,-1);q.stroke();q.strokeStyle='#c08a4e';q.lineWidth=2.500;q.stroke();q.fillStyle='#7cc242';q.beginPath();q.ellipse(6,-4,3.600,1.800,-.6,0,TAU);q.fill();break;
    case'dirt':q.fillStyle='#a75c37';q.beginPath();q.arc(-1.8,.6,2.7,0,TAU);q.arc(1.9,.9,2.5,0,TAU);q.arc(.2,-1.6,2.6,0,TAU);q.stroke();q.fill();q.fillStyle='#cf8450';q.beginPath();q.arc(-.4,-2,1.1,0,TAU);q.fill();break;
    case'husk':q.rotate(h*6);q.fillStyle='#b9a05e';q.beginPath();q.arc(0,0,3,.4,Math.PI+.6);q.closePath();q.fill();q.stroke();break;
    case'body':q.translate(0,3);q.scale(.8,-.8);q.translate(0,9);q.fillStyle='#9a7a74';for(const[x,r]of[[-6,4.2],[0,2.6],[5.4,3.6]]){q.beginPath();q.arc(x,-5,r,0,TAU);q.fill();q.stroke()}q.beginPath();for(const x of[-2,0,2]){q.moveTo(x,-3);q.lineTo(x+1,1)}q.stroke();q.beginPath();q.moveTo(4.8,-6.4);q.lineTo(7,-4.4);q.moveTo(7,-6.4);q.lineTo(4.8,-4.4);q.stroke()}
  q.restore()}
const FOOD={
  berry(q){q.fillStyle='#e8324a';q.beginPath();q.moveTo(0,0);q.bezierCurveTo(-16,-9,-15,-25,-4,-24);q.quadraticCurveTo(0,-22,4,-24);q.bezierCurveTo(15,-25,16,-9,0,0);q.fill();q.stroke();q.fillStyle='#ffd98a';for(const[x,y]of[[-6,-17],[0,-14],[6,-17],[-3,-9],[4,-9]]){q.beginPath();q.ellipse(x,y,.9,1.5,0,0,TAU);q.fill()}q.fillStyle='#5cb53c';q.beginPath();q.moveTo(-9,-25);q.lineTo(-3,-22);q.lineTo(0,-18.5);q.lineTo(3,-22);q.lineTo(9,-25);q.lineTo(2,-26);q.lineTo(0,-30);q.lineTo(-2,-26);q.closePath();q.fill();q.stroke()},
  cookie(q){q.fillStyle='#dba055';q.beginPath();q.arc(0,-13,13,0,TAU);q.fill();q.stroke();q.fillStyle='#f0bd75';q.beginPath();q.ellipse(-3,-19,6,2.6,-.4,0,TAU);q.fill();q.fillStyle='#5d3020';for(const[x,y,r]of[[-6,-12,2.4],[2,-17,2],[6,-9,2.5],[-1,-6,2],[8,-17,1.6]]){q.beginPath();q.arc(x,y,r,0,TAU);q.fill()}},
  melon(q){q.fillStyle='#3f9c43';q.beginPath();q.arc(0,-16,17,0,Math.PI);q.closePath();q.fill();q.stroke();q.fillStyle='#eaf7d0';q.beginPath();q.arc(0,-16,14.4,0,Math.PI);q.fill();q.fillStyle='#ff5b6e';q.beginPath();q.arc(0,-16,12.6,0,Math.PI);q.fill();q.fillStyle=INK;for(const[x,y]of[[-7,-12],[0,-10],[7,-12],[-3,-6],[4,-6.4]]){q.beginPath();q.ellipse(x,y,.9,1.6,0,0,TAU);q.fill()}},
  cheese(q){q.fillStyle='#ffc933';q.beginPath();q.moveTo(-15,0);q.lineTo(-15,-9);q.lineTo(12,-20);q.quadraticCurveTo(17,-15,15,-9);q.lineTo(15,0);q.closePath();q.fill();q.stroke();q.fillStyle='#ffe07a';q.beginPath();q.moveTo(-15,-9);q.lineTo(12,-20);q.quadraticCurveTo(17,-15,15,-9);q.closePath();q.fill();q.stroke();q.fillStyle='#e59f1b';for(const[x,y,r]of[[-7,-4,2.2],[2,-5,2.8],[10,-3,1.7]]){q.beginPath();q.arc(x,y,r,0,TAU);q.fill()}},
  grape(q){q.fillStyle='#8a5bd6';for(const[x,y]of[[0,-5],[-6,-10],[6,-10],[0,-12],[-9,-18],[9,-18],[-3,-19],[4,-19]]){q.beginPath();q.arc(x,y,5.4,0,TAU);q.fill();q.stroke()}q.fillStyle='#c9acff';for(const[x,y]of[[-2,-7],[-8,-12],[4,-12],[-11,-20],[2,-21]]){q.beginPath();q.arc(x,y,1.4,0,TAU);q.fill()}q.strokeStyle='#5c7a2c';q.lineWidth=2.4;q.beginPath();q.moveTo(0,-23);q.lineTo(2,-30);q.stroke()},
  sugar(q){q.fillStyle='#dbe4fb';q.beginPath();q.roundRect(-9,-17,18,17,2);q.fill();q.stroke();q.fillStyle='#fff';q.beginPath();q.roundRect(-7.6,-15.6,15.2,9,1.6);q.fill();q.fillStyle='#b9c8f0';for(const[x,y]of[[-5,-4],[0,-3],[5,-5],[3,-11],[-4,-12]]){q.beginPath();q.arc(x,y,.9,0,TAU);q.fill()}},
  seed(q){q.fillStyle='#c8a05a';q.beginPath();q.ellipse(0,-6,9,5.6,.15,0,TAU);q.fill();q.stroke();q.lineWidth=1.2;q.beginPath();q.moveTo(-7,-7);q.quadraticCurveTo(0,-9,7,-5);q.moveTo(-6,-4);q.quadraticCurveTo(0,-5,6,-3);q.stroke()}};
function drawFood(q,s){q.save();q.translate(s.x,s.y+1.5);q.rotate(s.falling?s.rot*2:s.rot*.4);const k=.42+.58*Math.sqrt(s.n/s.max),w=s.squash*Math.sin(s.squash*30)*.7;q.scale(k*(1+w),k*(1-w));q.lineJoin='round';q.strokeStyle=INK;q.lineWidth=1.8;FOOD[s.kind](q);q.restore()}
function drawBug(q,b){q.save();q.translate(b.x,-moundAt(b.x)+1);q.scale(b.dir,1);q.strokeStyle=INK;q.lineCap='round';q.lineWidth=2.4;q.beginPath();for(let i=0;i<3;i++){const s=Math.sin(b.ph+i*2.1)*3.5;q.moveTo(-8+i*8,-8);q.lineTo(-11+i*10+s,0)}q.stroke();q.lineWidth=1.8;q.fillStyle='#2c8a83';q.beginPath();q.arc(14,-9,6,0,TAU);q.fill();q.stroke();q.fillStyle='#35b3a3';q.beginPath();q.moveTo(-17,-5);q.bezierCurveTo(-18,-27,11,-27,12,-5);q.closePath();q.fill();q.stroke();q.fillStyle='#8be3cf';q.beginPath();q.ellipse(-4,-18,7,2,-.1,0,TAU);q.fill();q.beginPath();q.moveTo(-16,-9);q.quadraticCurveTo(-2,-13,11.6,-9);q.stroke();q.fillStyle='#fff';q.beginPath();q.arc(16,-11,2.7,0,TAU);q.fill();q.stroke();q.fillStyle=INK;q.beginPath();q.arc(16.8,-10.6,1.3,0,TAU);q.fill();q.lineWidth=1.4;q.beginPath();q.moveTo(17,-14);q.quadraticCurveTo(20,-19,24,-18);if(b.flee){q.moveTo(14,-15);q.lineTo(12,-19)}q.stroke();q.restore()}
function drawShroom(q,s){const g=.25+s.g*.9;q.save();q.translate(s.x,s.y+1);q.scale(g,g);q.strokeStyle=INK;q.lineWidth=1.3/g;q.fillStyle='#f6e7d6';q.beginPath();q.roundRect(-2.2,-11,4.4,12,2);q.fill();q.stroke();q.fillStyle=s.g>=1?'#ff6b8b':'#e8577a';q.beginPath();q.moveTo(-8.4,-9.5);q.bezierCurveTo(-8,-20,8,-20,8.4,-9.5);q.quadraticCurveTo(0,-7.6,-8.4,-9.5);q.fill();q.stroke();q.fillStyle='#fff';for(const[x,y,r]of[[-3.6,-13,1.4],[1,-15.4,1.6],[4.6,-12,1.1]]){q.beginPath();q.arc(x,y,r,0,TAU);q.fill()}q.restore()}


/* ───────── sky ───────── */
const SKY=[[0,'#16204f','#3b4a86'],[.17,'#1c2a63','#51589a'],[.25,'#f58a6b','#ffd79a'],[.33,'#4fc4ea','#d5f3e4'],[.67,'#4fc4ea','#d5f3e4'],[.76,'#e8637a','#ffc27a'],[.84,'#1c2a63','#51589a'],[1,'#16204f','#3b4a86']];
function drawSky(q){let i=0;while(i<SKY.length-2&&SKY[i+1][0]<day)i++;const A=SKY[i],B=SKY[i+1],t=(day-A[0])/(B[0]-A[0]),n=dark();
  const g=q.createLinearGradient(0,SK,0,0);g.addColorStop(0,mixCol(A[1],B[1],t));g.addColorStop(1,mixCol(A[2],B[2],t));q.fillStyle=g;q.fillRect(V.l,SK-2,V.w,-SK+6);
  if(n>0){q.fillStyle='#fff';q.globalAlpha=n;for(let k=0;k<V.w/13;k++){const s=.6+hash(k,1)*1.1;q.beginPath();q.arc(V.l+hash(k,2)*V.w,SK+hash(k,3)*-SK*.7,s*(calm?1:.8+.3*Math.sin(clock*2+k)),0,TAU);q.fill()}q.globalAlpha=1}
  const orb=(p,moon)=>{if(p<0||p>1)return;const x=V.l+V.w*(.08+.84*p),y=-18-Math.sin(p*Math.PI)*(-SK-62);if(moon){q.fillStyle='#fff3c9';q.beginPath();q.arc(x,y,15,0,TAU);q.fill();q.fillStyle='#e6d49a';for(const[a,b,r]of[[-4,-4,3],[5,2,4],[-3,7,2]]){q.beginPath();q.arc(x+a,y+b,r,0,TAU);q.fill()}}else{q.fillStyle='#fff2a855';q.beginPath();q.arc(x,y,30,0,TAU);q.fill();q.fillStyle='#ffd840';q.beginPath();q.arc(x,y,19,0,TAU);q.fill();q.fillStyle='#ffeb8a';q.beginPath();q.arc(x-5,y-5,8,0,TAU);q.fill()}};
  orb((day-.2)/.6);orb(day>.8?(day-.8)/.4:(day+.2)/.4,1);
  q.fillStyle=mixCol('#ffffff','#6a74b0',n);for(let k=0;k<Math.ceil(V.w/210)+1;k++){const span=V.w+160,x=V.l-80+((k*230+hash(k,9)*90+(calm?0:clock*(3+k%2*2)))%span),y=SK+74+hash(k,4)*Math.max(10,-SK-130);q.beginPath();for(const[a,b,r]of[[0,0,11],[13,-6,14],[29,-2,12],[42,2,8]])q.arc(x+a,y+b,r,0,TAU);q.fill()}
  /* hills, then a meadow seen from ant height */
  for(const[col,nc,h,s]of[['#a6dfb4','#3c4f86',34,1],['#79c98a','#33477a',20,2]]){q.fillStyle=mixCol(col,nc,n*.85);q.beginPath();q.moveTo(V.l-5,4);for(let x=V.l-5;x<V.r+10;x+=8)q.lineTo(x,-h-wave((x-(V.l+V.w/2)*(s===1?.8:.6))*1.6,s*3,9));q.lineTo(V.r+10,4);q.fill()}
  const sway=k=>calm?0:Math.sin(clock*.9+k*1.7)*4;q.lineCap='round';
  for(let k=Math.floor(V.l/64)-1;k<V.r/64+1;k++){const h=hash(k+90,7),x=k*64+h*50+8,H=52+hash(k+90,2)*40,w=sway(k);q.strokeStyle=mixCol('#4f9f46','#2b4a5e',n*.7);q.lineWidth=3.4;q.beginPath();q.moveTo(x,2);q.quadraticCurveTo(x+3,-H*.5,x+w,-H);q.stroke();
    q.fillStyle=q.strokeStyle;q.beginPath();q.ellipse(x+7,-H*.38,8,3,-.6,0,TAU);q.fill();
    const P=[['#ffffff','#ffc933'],['#ff8fb0','#ffe08a'],['#ffd84f','#e8893a'],['#b79bff','#fff2b0']][h*4|0],X=x+w,Y=-H;q.fillStyle=mixCol(P[0],'#7a83b8',n*.6);q.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+k;q.moveTo(X,Y);q.ellipse(X+Math.cos(a)*7,Y+Math.sin(a)*7,5,3.1,a,0,TAU)}q.fill();q.fillStyle=mixCol(P[1],'#8a7a90',n*.5);q.beginPath();q.arc(X,Y,4.4,0,TAU);q.fill()}}
function drawMound(q){const i0=Math.max(1,Math.floor((V.l-X0)/C)-1),i1=Math.min(GX-2,Math.ceil((V.r-X0)/C)+1);let on=0;q.lineJoin='round';
  const seg=(a,b)=>{q.beginPath();q.moveTo(X0+a*C,1.5);for(let i=a;i<=b;i++)q.lineTo(X0+i*C,-mound[i]-(mound[i]>2?hash(i,4)*1.2:0));q.lineTo(X0+b*C,1.5);q.closePath();q.fillStyle='#b5643a';q.fill();q.strokeStyle=INK;q.lineWidth=2;q.stroke();q.fillStyle='#d1824d';for(let i=a+1;i<b;i++)if(mound[i]>5&&hash(i,8)>.4){q.beginPath();q.arc(X0+i*C,-mound[i]*(.35+hash(i,9)*.45),1.7,0,TAU);q.fill()}};
  for(let i=i0;i<=i1;i++){if(mound[i]>.7){if(!on)on=i}else if(on){seg(on-1,i);on=0}}if(on)seg(on-1,i1)}
function drawGrass(q){const n=dark();q.lineWidth=2.2;q.lineCap='round';for(const s of[0,1]){q.strokeStyle=mixCol(s?'#8fd14f':'#5fae3b','#2f5a5a',n*.45);q.beginPath();for(let k=Math.floor(V.l/7);k<V.r/7;k++){if((k&1)!==s)continue;const x=k*7+hash(k+300,1)*5,g=clamp(Math.round((x-X0)/C),0,GX-1);if(hole[g]||mound[g]>5)continue;const h=5+hash(k+300,2)*8,w=(calm?0:Math.sin(clock*1.6+x*.05)*1.6)+(hash(k,3)-.5)*5,y=1.5-mound[g];q.moveTo(x,y);q.quadraticCurveTo(x,y-h*.6,x+w,y-h)}q.stroke()}}


/* In a crowd, or from far away, ants are stamped from a sheet of ready-drawn poses instead of drawn one by one */
const sheet = document.createElement('canvas'), shx = sheet.getContext('2d'); let poses = new Map(), sheetK = 0;
function stampAnt(q, a) {
  const K = Math.pow(1.35, Math.ceil(Math.log(V.k) / Math.log(1.35))); if (K !== sheetK) { sheetK = K; poses = new Map(); sheet.width = sheet.height = 2048 }
  const zz = a.sleep > 0, fr = zz ? 8 : a.moving ? (a.phase / TAU * 8 | 0) & 7 : 9, tint = a.age < 25 ? 0 : a.age < 55 ? 1 : 2, key = a.job + fr + tint + (a.hue > .5), w = Math.ceil(46 * K), h = Math.ceil(36 * K), cols = Math.floor(2048 / w); let n = poses.get(key);
  if (n === undefined) { n = poses.size; if ((Math.floor(n / cols) + 1) * h > 2048) { poses.clear(); shx.setTransform(1, 0, 0, 1, 0, 0); shx.clearRect(0, 0, 2048, 2048); n = 0 } poses.set(key, n); shx.setTransform(K, 0, 0, K, (n % cols) * w + 22 * K, Math.floor(n / cols) * h + 29 * K); drawAnt(shx, { still: 1, id: 1, job: a.job, px: 0, py: 0, ux: 0, uy: -1, sx: 1, phase: (fr + .5) / 8 * TAU, moving: fr < 8, sleep: zz ? 1 : 0, act: 0, greet: 0, hue: a.hue, age: [10, 40, 500][tint] }) }
  const jig = a.act === 3 ? Math.sin(clock * 7 + a.id) : 0; q.save(); q.translate(a.px, a.py); q.rotate(ang(a) + jig * .16); q.scale(a.sx || .01, 1); q.drawImage(sheet, (n % cols) * w, Math.floor(n / cols) * h, w, h, -22, -29 - Math.abs(jig) * 3.5, w / K, h / K); q.restore();
}

/* ───────── one frame ───────── */
const seen2 = (o, m = 30) => o.x > V.l - m && o.x < V.r + m && o.y > V.t - m && o.y < V.b + m;
function label(q, s, x, y, z, col) { q.font = `800 ${z}px Grandstander,"Comic Sans MS",sans-serif`; q.strokeStyle = INK; q.lineWidth = 4.5 / V.s; q.strokeText(s, x, y); q.fillStyle = col; q.fillText(s, x, y) }
function render() {
  const q = c; q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = V.t < 0 ? '#4fc4ea' : '#5b3357'; q.fillRect(0, 0, cv.width, cv.height);
  world(q); if (V.t < 4) { drawSky(q); drawMound(q) }
  drawTiles(); world(q);
  q.fillStyle = '#b8f07a'; for (const p of trail) if (seen2(p, 2)) { q.globalAlpha = Math.min(.55, p.t * .12); q.beginPath(); q.arc(p.x, p.y, 1.3, 0, TAU); q.fill() } q.globalAlpha = 1;
  for (const o of rooms) for (const s of o.shrooms) if (seen2(s)) drawShroom(q, s);
  for (const it of items) if (!it.held && seen2(it, 10)) drawItem(q, it);
  for (const s of foods) if (seen2(s, 40)) drawFood(q, s); if (bug) drawBug(q, bug);
  const on = a => a.px > V.l - 45 && a.px < V.r + 45 && a.py > V.t - 45 && a.py < V.b + 45;
  if (follow) { q.strokeStyle = '#ffe08a'; q.lineWidth = 2.4; const r = (follow.job === 'queen' ? 32 : 17) + Math.sin(clock * 5) * 1.5; q.beginPath(); q.arc(follow.px + follow.ux * 8, follow.py + follow.uy * 8, r, 0, TAU); q.stroke() }
  const crowd = ants.filter(on), stampy = crowd.length > 90 || V.k < 1.15; if (queen && on(queen)) drawAnt(q, queen); for (const a of crowd) if (a !== queen) { stampy && a !== follow ? stampAnt(q, a) : drawAnt(q, a); if (a.carry) drawItem(q, a.carry) }
  if (V.t < 4) drawGrass(q);
  for (const p of parts) { q.globalAlpha = Math.min(1, p.life * 3); q.fillStyle = p.col; q.beginPath(); q.arc(p.x, p.y, p.r, 0, TAU); q.fill() } q.globalAlpha = 1;
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
  for (const o of rooms) {
    const z = 13.5 / V.s * (1 + (o.pop || 0) * .5), s = o.role && o.joined ? ROLE[o.role].name : !o.joined ? 'Cut off' : !o.reach ? `Needs ${o.need} ants` : 'New room', y = Math.max(o.top - 9, 14);
    if (o.x > V.l - 60 && o.x < V.r + 60 && y > V.t && y < V.b + 20) label(q, s, o.x, y, z, !o.joined ? '#ffb0a0' : !o.reach ? '#c9b3e0' : o.role ? '#fff4dc' : '#ffe08a');
  }
  for (const a of ants) if ((a.mine || a === follow) && on(a)) label(q, a.name, a.px + a.ux * 6, a.py + a.uy * 6 - (a.job === 'queen' ? 42 : 24), 12.5 / V.s, '#ffe08a');
  for (const a of ants) if (a.bubT > 0 && on(a)) {
    const up = a.job === 'queen' ? 36 : 23, X = a.px + a.ux * up + (a.job === 'queen' ? 12 : 3), Y = a.py + a.uy * up, k = Math.min(1, a.bubT * 5); q.save(); q.translate(X, Y); q.scale(k, k);
    if (a.bub === 'z') { q.fillStyle = '#cfe0ff'; q.font = '800 10px Grandstander,sans-serif'; q.fillText('z', Math.sin(clock * 2 + a.id) * 2, -(2 - a.bubT) * 5); q.font = '800 7px Grandstander,sans-serif'; q.fillText('z', 5, -(2 - a.bubT) * 5 - 7) }
    else if (a.bub === 'n') { const y = -(1.4 - a.bubT) * 9; q.strokeStyle = q.fillStyle = '#ffe08a'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(2, y); q.lineTo(2, y - 9); q.quadraticCurveTo(3, y - 6, 6, y - 6); q.stroke(); q.beginPath(); q.ellipse(0, y, 2.6, 2, -.3, 0, TAU); q.fill() }
    else if (a.bub === 'h') heart(q, 0, -(1.6 - Math.min(1.6, a.bubT)) * 7, 4.6, '#ff5c8d');
    else { q.fillStyle = '#fff'; q.strokeStyle = INK; q.lineWidth = 1.6; q.beginPath(); q.arc(0, 0, 7.2, 0, TAU); q.fill(); q.stroke(); q.fillStyle = a.bub === '!' ? '#d9432b' : INK; q.font = '800 11px Grandstander,sans-serif'; q.fillText(a.bub, 0, 1) } q.restore();
  }
  /* where a tap would drop food, and what is next on the menu */
  const m = mark2 || hover; if (m) {
    const g = -moundAt(m.x), y = Math.max(V.t + 30 / V.s, Math.min(g - 46, m.y + 12)); q.globalAlpha = .85; q.strokeStyle = '#fff'; q.lineWidth = 2; q.setLineDash([4, 5]); q.beginPath(); q.moveTo(m.x, y + 4); q.lineTo(m.x, g - 4); q.stroke(); q.beginPath(); q.ellipse(m.x, g - 1, 17, 5, 0, 0, TAU); q.stroke(); q.setLineDash([]); drawFood(q, { kind: MENU[menuI % MENU.length], n: 1, max: 1, x: m.x, y, falling: 0, rot: 0, squash: 0 }); q.globalAlpha = 1;
  }
  if (stroke && stroke.on) { q.strokeStyle = stroke.fill ? '#ffb35c' : '#fff8e6aa'; q.lineWidth = 2; q.setLineDash([5, 5]); q.beginPath(); q.arc(stroke.x, stroke.y, TUN + 3, 0, TAU); q.stroke(); q.setLineDash([]) }
}
function portrait(el, a, z, x, y) { const q = el.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, el.width, el.height); q.setTransform(z, 0, 0, z, x, y); drawAnt(q, { id: 3, px: 0, py: 0, ux: 0, uy: -1, sx: 1, phase: 1, age: 500, hue: 1, moving: 0, sleep: 0, act: 0, greet: 0, ...a }) }
