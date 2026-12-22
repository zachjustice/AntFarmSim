/* Drawing for when very many things are in view. Copying pictures with drawImage takes too long then, so this writes the
   colors of each ant and item straight into one image, which is put on the screen once. The pictures come from the same drawings. */

const layer = { on: false, cv: null, q: null, im: null, P: null, W: 0, H: 0 };
function crowdAt() { return V.k > 2.3 ? 1200 : 260 }   /* things in view before this is used. Big pictures are slow to copy this way, so then it takes more */
const ANGLES = [24, 32, 64];                    /* directions an ant can face, when small, medium and large on the screen */
let masters = new Map(), poses = [], posesOld = [], posePix = 0, poseN = 24, poseLow = true;
const scratch = document.createElement('canvas'), sq = scratch.getContext('2d', { willReadFrequently: true });

function forgetCrowd() { poses = []; posesOld = []; posePix = 0 }
function startLayer() {
  const W = cv.width, H = cv.height; if (!layer.im || layer.W !== W || layer.H !== H) { layer.cv = layer.cv || document.createElement('canvas'); layer.cv.width = W; layer.cv.height = H; layer.q = layer.cv.getContext('2d', { willReadFrequently: true }); layer.im = layer.q.createImageData(W, H); layer.P = new Uint32Array(layer.im.data.buffer); layer.W = W; layer.H = H; for (const s of cells.values()) s.pix = null; forgetCrowd() } else layer.P.fill(0);
  layer.on = true;
}
function endLayer() { layer.on = false; layer.q.putImageData(layer.im, 0, 0); c.drawImage(layer.cv, 0, 0) }

/* A picture as a list of places and colors, measured from its anchor. Solid colors first, then see-through ones */
const OFF = new Int32Array(1 << 20), COL = new Uint32Array(1 << 20), OFF2 = new Int32Array(1 << 20), COL2 = new Uint32Array(1 << 20);
function pack32(n, m, l, t, r, b) { const off = new Int32Array(n + m), col = new Uint32Array(n + m); off.set(OFF.subarray(0, n)); off.set(OFF2.subarray(0, m), n); col.set(COL.subarray(0, n)); col.set(COL2.subarray(0, m), n); return { off, col, n, l, t, r, b } }
function readPix(img, ox, oy, z) {
  const w = Math.max(1, Math.ceil(img.width * z)), h = Math.max(1, Math.ceil(img.height * z)); if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h) }
  sq.setTransform(1, 0, 0, 1, 0, 0); sq.clearRect(0, 0, w, h); sq.drawImage(img, 0, 0, img.width * z, img.height * z); const d = new Uint32Array(sq.getImageData(0, 0, w, h).data.buffer), x0 = Math.round(ox * z), y0 = Math.round(oy * z), W = layer.W; let n = 0, m = 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const v = d[i], a = v >>> 24; if (a > 250) { OFF[n] = (y - y0) * W + x - x0; COL[n++] = v | 0xff000000 } else if (a > 6) { OFF2[m] = (y - y0) * W + x - x0; COL2[m++] = v } } return pack32(n, m, -x0, -y0, w - x0, h - y0);
}
function mix(P, i, v) {
  const d = P[i], a = v >>> 24; if (!d) { P[i] = v; return } const e = d >>> 24, out = e === 255 ? 255 : a + e - (a * e / 255 | 0), w = e === 255 ? a + (a >> 7) : (a * 256 / out | 0), u = 256 - w;
  P[i] = (out << 24 | (Math.imul(d & 0xff00ff, u) + Math.imul(v & 0xff00ff, w)) >>> 8 & 0xff00ff | (Math.imul(d >>> 8 & 255, u) + Math.imul(v >>> 8 & 255, w)) & 0xff00) >>> 0;
}
function blit(s, X, Y) {
  const W = layer.W, H = layer.H, P = layer.P, off = s.off, col = s.col, n = s.n, z = off.length; if (X + s.r <= 0 || Y + s.b <= 0 || X + s.l >= W || Y + s.t >= H) return; const o = Y * W + X;
  if (X + s.l >= 0 && Y + s.t >= 0 && X + s.r <= W && Y + s.b <= H) { let i = 0; for (; i < n; i++) P[o + off[i]] = col[i]; for (; i < z; i++) mix(P, o + off[i], col[i]); return }
  /* partly outside the screen */
  const h = W >> 1; for (let i = 0; i < z; i++) { const y = Math.floor((off[i] + h) / W), x = off[i] - y * W + X; if (x < 0 || x >= W || y + Y < 0 || y + Y >= H) continue; mix(P, o + off[i], col[i]) }
}
/* items, mushrooms and bubbles: pictures from cell(), at up to 8 sizes */
function blitCell(s, X, Y, z) { const g = Math.min(8, Math.round(z * 8)); if (g < 1) return; const l = s.pix || (s.pix = []); blit(l[g] || (l[g] = readPix(s.img, s.x, s.y, g / 8)), Math.round(X), Math.round(Y)) }

/* Each ant pose is drawn once, large and upright. Turned and smaller copies are made from that */
function master(look, p, k) {
  let m = 1, step = 0; while (m < k * 2) { m *= 1.25; step++ } const key = (look * 23 + p) * 32 + step; let s = masters.get(key); if (s) return s; if (masters.size > 1500) masters = new Map();
  const a = lookOf(look), Q = a.job === 'queen', l = Q ? -40 : -18, r = Q ? 32 : 22, u = Q ? -36 : -24, d = Q ? 5 : 4, w = Math.ceil((r - l) * m), h = Math.ceil((d - u) * m); if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h) }
  sq.setTransform(1, 0, 0, 1, 0, 0); sq.clearRect(0, 0, w, h); sq.setTransform(m, 0, 0, m, -l * m, -u * m); drawAnt(sq, posed(a, p, 1, 0, -1)); s = { d: sq.getImageData(0, 0, w, h).data, w, h, m, l, r, u, b: d }; masters.set(key, s); return s;
}
function turned(look, p, turn, k) {
  const M = master(look, p, k), D = M.d, m = M.m, f = 1, t = turn / poseN * TAU, co = Math.cos(t), si = Math.sin(t), W = layer.W; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const x of [M.l * f, M.r * f]) for (const y of [M.u, M.b]) { const X = (x * co - y * si) * k, Y = (x * si + y * co) * k; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y) }
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1); const S = k > .8 ? 2 : 3, S2 = S * S, z = m / k, ax = co * z * f, bx = si * z * f, ay = -si * z, by = co * z, cx = -M.l * m, cy = -M.u * m; let n = 0, e = 0, l1 = 0, t1 = 0, r1 = 0, b1 = 0;
  for (let y = y0; y < y1; y++) {
    /* the part of this row that is inside the upright picture */
    let a = x0, b = x1; const cut = (s, o, max) => { if (s > 1e-4 || s < -1e-4) { const p = (-2 - o) / s, q = (max + 2 - o) / s; a = Math.max(a, Math.floor(Math.min(p, q)) - 1); b = Math.min(b, Math.ceil(Math.max(p, q)) + 1) } }; cut(ax, (y + .5) * bx + cx, M.w); cut(ay, (y + .5) * by + cy, M.h);
    for (let x = a; x < b; x++) {
    let R = 0, G = 0, B = 0, A = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = x + (i + .5) / S, dy = y + (j + .5) / S, u = dx * ax + dy * bx + cx, v = dx * ay + dy * by + cy; if (u < 0 || v < 0 || u >= M.w || v >= M.h) continue; const q = ((v | 0) * M.w + (u | 0)) * 4, w = D[q + 3]; if (w) { R += D[q] * w; G += D[q + 1] * w; B += D[q + 2] * w; A += w } }
    const al = A / S2; if (al < 7) continue; const v = (Math.round(al) << 24 | B / A << 16 | G / A << 8 | R / A) >>> 0; if (x < l1) l1 = x; if (x >= r1) r1 = x + 1; if (y < t1) t1 = y; if (y >= b1) b1 = y + 1; if (al > 250) { OFF[n] = y * W + x; COL[n++] = (v | 0xff000000) >>> 0 } else { OFF2[e] = y * W + x; COL2[e++] = v }
  } }
  return pack32(n, e, l1, t1, r1, b1);
}
/* Only a quarter circle of ants facing right is made with turned(). The rest are the same colors in other places */
function getPose(look, p, left, turn) {
  const key = ((look * 23 + p) * 2 + left) * poseN + turn; let s = poses[key]; if (s) return s; s = posesOld[key];
  if (!s) {
    const v = left ? (poseN - turn) % poseN : turn, four = poseN / 4, q = v / four | 0; if (!left && !q) s = turned(look, p, turn, picK);
    else {
      const b = getPose(look, p, 0, v % four), W = layer.W, h = W >> 1, z = b.off.length, off = new Int32Array(z); let l = 0, t = 0, r = 0, d = 0;
      for (let i = 0; i < z; i++) { let y = Math.floor((b.off[i] + h) / W), x = b.off[i] - y * W; for (let k = 0; k < q; k++) { const o = x; x = -y - 1; y = o } if (left) x = -x - 1; if (x < l) l = x; if (x >= r) r = x + 1; if (y < t) t = y; if (y >= d) d = y + 1; off[i] = y * W + x }
      s = { off, col: b.col, n: b.n, l, t, r, b: d };
    }
  }
  posePix += s.off.length; if (posePix > 9e6) { posesOld = poses; poses = []; posePix = 0 } return poses[key] = s;
}
function crowdScale() { poseLow = picK < .8; poseN = ANGLES[picK < .8 ? 0 : picK < 1.6 ? 1 : 2]; forgetCrowd() }
function blitAnt(a, x, y) {
  let p = poseOf(a), ux = a.ux, uy = a.uy, t = 0, up = 0; if (poseLow) { if (p < 8) p &= 6; else if (p < 13) p = 8; else if (p > 14) p -= 1 - (p & 1) }   /* fewer pictures when ants are small */
  if (a.act === 3) { const d = Math.sin(clock * 7 + a.id); t = d * .16; up = Math.abs(d) * 3.5 }
  const left = a.sx < 0 ? 1 : 0, look = lookNo(a), turn = (Math.round((Math.atan2(ux, -uy) + t) / TAU * poseN) + poseN) % poseN, s = poses[((look * 23 + p) * 2 + left) * poseN + turn] || getPose(look, p, left, turn);
  blit(s, Math.round((x + ux * up - V.l) * V.k), Math.round((y + uy * up - V.t) * V.k));
}
