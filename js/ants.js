/* Ants and their jobs, brood, food, dirt clumps and the beetle. */

let items = [], foods = [], ants = [], parts = [], trail = [], queen = null, bug = null, shaft = null;
let bugT = 80, seedT = 30, day = .3, clock = 0, DT = .016, menuI = 0, uid = 1, stroke = null;
const onDeath = [];

/* ───────── things ───────── */
const item = (type, x, y, o = {}) => ({ id: uid++, type, x, y, vy: 0, t: 0, fed: 0, hungry: 0, yum: 0, fall: 0, top: 0, dead: 0, slot: 0, kind: undefined, room: null, held: null, by: null, skip: 0, at: 0, rest: 0, ...o });   /* all fields are listed so every item has the same shape. That is faster */
const KIND = {
  berry: { n: 'strawberry', col: '#e8324a', bites: 12 }, cookie: { n: 'cookie', col: '#d99a4e', bites: 14 }, cheese: { n: 'cheese', col: '#ffc933', bites: 14 }, melon: { n: 'melon', col: '#ff5b6e', bites: 18 },
  sugar: { n: 'sugar', col: '#f4f7ff', bites: 9 }, grape: { n: 'grapes', col: '#8a5bd6', bites: 10 }, seed: { n: 'seed', col: '#c8a05a', bites: 4 }, shroom: { n: 'mushroom', col: '#f3d6c0', bites: 1 }
};
const THING = { food: 'some food', egg: 'an egg', larva: 'a larva', pupa: 'a cocoon', dirt: 'a clump of dirt', loot: 'treasure', twig: 'a twig', husk: 'a food scrap', body: 'a dead ant' };
const MENU = ['berry', 'cookie', 'melon', 'cheese', 'grape', 'sugar'];
function dropFood(x, kind, o = {}) { const k = kind || MENU[menuI++ % MENU.length]; foods.push({ id: uid++, kind: k, x: clamp(x, B.l + 20, B.r - 20), y: V.t - 20, vy: 60, falling: 1, n: KIND[k].bites, max: KIND[k].bites, known: 0, squash: 0, rot: rnd(-.2, .2), ...o }); if (foods.length > 40) foods.shift().n = 0 }
function puff(x, y, col, slow) { if (parts.length < 260) parts.push({ x, y, vx: rnd(-40, 40) * (slow ? .7 : 1), vy: rnd(-70, -10) * (slow ? .6 : 1), life: rnd(.4, .9), col, r: rnd(1.2, 3), g: slow ? 40 : 240 }) }
const stored = () => items.filter(i => i.type === 'food' && !i.held);
const isBrood = i => i.type === 'egg' || i.type === 'larva' || i.type === 'pupa';
function gone(it) { lift(it); if (it.held) it.held.carry = null; it.dead = 1; let i = it.at; if (items[i] !== it) i = items.indexOf(it); if (i < 0) return; const last = items.pop(); if (last !== it) { items[i] = last; last.at = i } }   /* the last item takes its place, so nothing has to move up */

/* ───────── ants ───────── */
const JOB = {
  queen: { n: 'Queen', one: 'Queen', d: 'Lays the eggs.' },
  nurse: { n: 'Nurses', one: 'Nurse', d: 'Feed the queen and the larvae. Move the eggs.' },
  digger: { n: 'Diggers', one: 'Digger', d: 'Move dirt and treasure. Build scaffolding.' },
  forager: { n: 'Foragers', one: 'Forager', d: 'Find food and bring it to the nest.' },
  guard: { n: 'Guards', one: 'Guard', d: 'Guard the entrance. Chase beetles away.' },
  cleaner: { n: 'Cleaners', one: 'Cleaner', d: 'Move food scraps and dead ants to the trash room.' },
  gardener: { n: 'Gardeners', one: 'Gardener', d: 'Grow mushrooms for food.' }
};
const NAMES = 'Pip,Biscuit,Dot,Marbles,Tater,Clementine,Beans,Olive,Waffles,Juniper,Crumb,Moss,Pickle,Tully,Fig,Nugget,Hazel,Bramble,Sprout,Mochi,Otis,Pebble,Dill,Peach,Boots,Clover,Noodle,Rusty,Maple,Ziggy,Fern,Button,Radish,Poppy,Gus,Toast,Sesame,Twig,Ginger,Pudding,Ollie,Saffron,Bean,Midge,Cricket,Tilly,Barley,Plum,Socks,Acorn,Lentil,Birdie,Cocoa,Fennel,Wren,Muffin,Basil,Turnip,Domino,Honey,Scout,Truffle,Cashew,Goose,Minnow,Paprika,Rolo,Sorrel,Tango,Umber,Velvet,Widget,Yam,Zest,Kiwi,Lark,Nettle,Pesto,Quill,Rhubarb,Smudge,Thistle,Bun,Comet,Dumpling,Echo,Flea,Gravy,Hopper,Inky,Jellybean,Kernel'.split(',');
const ROYAL = ['Queen Marigold', 'Queen Beatrix', 'Queen Tallulah', 'Queen Persimmon', 'Queen Dolores', 'Queen Clementine', 'Queen Antoinette', 'Queen Bertha'];
const NOSTATS = () => ({ food: 0, dirt: 0, fed: 0, eggs: 0, bugs: 0, tidy: 0, shrooms: 0, loot: 0, built: 0 });
function freshName(job) { if (job === 'queen') return pick(ROYAL); const more = () => pick(NAMES) + ' ' + pick(['II', 'III', 'Jr.']); if (ants.length > 1000) return more(); const used = new Set(ants.map(a => a.name)), l = NAMES.filter(n => !used.has(n)); return l.length ? pick(l) : more() }
function newAnt(job, x, y, o = {}) {
  const a = { id: uid++, job, next: null, x, y, px: x, py: y, ox: x, oy: y, ux: 0, uy: -1, face: 1, dir: 1, sx: 1, vx: 0, vy: 0, phase: rnd(9), age: 0, life: rnd(1900, 3400), e: rnd(.6, 1), tired: rnd(.7), starve: 0, sp: rnd(.86, 1.16), pause: 0, cool: rnd(4), carry: null, res: null, goal: null, visit: null, bub: null, bubT: 0, sleep: 0, act: 0, moving: 0, fed: .7, hue: rnd(), doing: 'Waiting', st: NOSTATS(), mine: 0, fun: rnd(.4, 1), hob: pick(HOBBY), at: null, seat: 0, piece: null, knows: 0, lay: 0, layT: 0, greet: 0, rush: 0, scout: 0, far: 0, last: clock, dead: 0, brain: null, name: '', ...o };
  a.name = a.name || freshName(job); a.brain = brain(a); ants.push(a); nearby.push(a); if (job === 'queen') queen = a; return a;
}
const say = (a, b, t = 1.6) => { a.bub = b; a.bubT = t };
const onTop = a => a.y < -1;
const reserve = (a, o) => { o.by = a; a.res = o };
const free = a => { if (a.res && a.res.by === a) a.res.by = null; a.res = null; a.goal = null; a.at = null; if (a.piece) { a.piece.by = null; a.piece = null } };
function grab(a, it) { lift(it); it.held = a; it.by = null; it.fall = 0; a.carry = it; a.res = null }
function* wait(a, t) { a.moving = 0; while (t > 0) { t -= DT; yield } }
function speed(a) { let s = 45 * a.sp; if (a.job === 'queen') s = 15; if (a.age < 60 && a.job !== 'queen') s *= .8; if (a.carry) s *= a.carry.type === 'loot' ? .55 : .82; s *= a.fun > .6 ? 1.08 : a.fun < .1 ? .9 : 1; if (a.e < .12) s *= .6; if (a.rush) s *= 1.55; return s }
/* Walk to a node. Ends early (false) if called away or the way is filled in; `stop` ends the walk early, for example when a forager finds food */
function* walk(a, goal, stop) {
  const s = nearNav(a.x, a.y); if (s < 0 || goal < 0) { yield* wait(a, .6); return false }
  while (thinking <= 0) { a.moving = 0; yield }   /* route planning gets a few milliseconds a frame, and ants queue for it */
  const t0 = performance.now(), p = route(nearNav(a.x, a.y), goal, 0, a.far && ants.length > 400); thinking -= performance.now() - t0; if (!p) { yield* wait(a, .6); return false }
  let i = Math.min(1, p.length - 1);
  while (i < p.length) {
    if (a.visit && !a.carry || stop && stop() || !nav[p[i]]) { a.moving = 0; return false }
    if (a.pause > 0) { a.pause -= DT; a.moving = 0; yield; continue }
    if (!a.rush && a.job !== 'queen' && rnd() < DT * .12) a.pause = rnd(.15, .5);
    a.moving = 1; let left = speed(a) * DT;
    while (left > 0 && i < p.length) {
      const k = Math.min(i + 1, p.length - 1), tx = (nx(p[i]) + nx(p[k])) / 2, ty = (ny(p[i]) + ny(p[k])) / 2, dx = tx - a.x, dy = ty - a.y, d = len(dx, dy);
      if (d <= left + .01) { a.x = tx; a.y = ty; left -= d; i++ } else { a.x += dx / d * left; a.y += dy / d * left; left = 0 }
      if (d > .01) { a.vx = lerp(a.vx, dx / d, .35); a.vy = lerp(a.vy, dy / d, .35) }
    }
    yield;
  }
  a.moving = 0; return true;
}
/* if an ant is under new dirt or cut off from the queen, it digs straight to the nearest tunnel in use */
const trapped = a => { const n = nearNav(a.x, a.y, 2); return n < 0 || comp[n] !== mainComp && !onTop(a) };
function* burrow(a) {
  a.doing = 'Digging out of the dirt'; const to = nearTunnel(a.x, a.y);
  if (to < 0) { yield* wait(a, 1); return } say(a, '!', 1);
  for (let t = 0; t < 40; t += DT) {
    const dx = nx(to) - a.x, dy = ny(to) - a.y, d = len(dx, dy), s = 24 * DT; a.moving = 1; if (d <= s) { a.x += dx; a.y += dy; break }
    a.x += dx / d * s; a.y += dy / d * s; a.vx = dx / d; a.vy = dy / d; if (rnd() < DT * 9) puff(a.px, a.py - 5, pick(['#c4693a', '#8d5537'])); yield;
  }
  a.moving = 0;
}
const toItem = (a, it) => walk(a, nearNav(it.x, it.y - 1), () => it.dead);
const settledAt = i => { const n = nearNav(i.x, i.y - 1); return n >= 0 && !!known[n] };
/* Lists made once per update and shared by all ants. shelf: things lying around, by type. crowd: how many ants are doing what */
let shelf = null, crowd = null;
const SHELF = { food: 'food', dirt: 'dirt', loot: 'loot', egg: 'brood', larva: 'brood', pupa: 'brood', husk: 'trash', body: 'trash' };
function shelves() {
  if (shelf && roleMemo) return shelf; const s = { food: [], stores: new Map(), build: toBuild(), loose: [], dirt: [], loot: [], brood: [], trash: [] };
  for (const i of items) { if (i.held) continue; const k = SHELF[i.type]; if (!k) continue; s[k].push(i); if (k !== 'food') continue; if (!i.room) s.loose.push(i); else { const l = s.stores.get(i.room); l ? l.push(i) : s.stores.set(i.room, [i]) } } return shelf = s;
}
function census() {
  if (crowd && roleMemo) return crowd; const s = { goal: new Map(), at: new Map(), scouts: 0, food: 0 };
  for (const a of ants) { if (a.goal) { s.goal.set(a.goal, (s.goal.get(a.goal) || 0) + 1); if (a.goal.max) s.food++ } if (a.carry && a.carry.type === 'food') s.food++; if (a.at) { const l = s.at.get(a.at); l ? l.push(a) : s.at.set(a.at, [a]) } if (a.scout) s.scouts++ } return crowd = s;
}
const busy = q => census().goal.get(q) || 0, seated = s => { const l = census().at.get(s); return l ? l.filter(b => b.at === s) : [] };
function setGoal(a, q) { const s = census(); a.goal = q; s.goal.set(q, (s.goal.get(q) || 0) + 1); if (q.max) s.food++ }
const toPlace = a => near(a, shelves().build.filter(p => !p.by && !p.done));
const canTake = i => !i.held && !i.by && !i.dead && i.skip < clock;
/* the nearest thing an ant can take that passes the test. better: a score that comes before distance */
function nearest(a, list, test, better) {
  let b = null, bd = 1e18, bs = -1; for (const i of list) { if (!canTake(i) || !test(i)) continue; const x = a.x - i.x, y = a.y - i.y, d = x * x + y * y, s = better ? better(i) : 0; if ((s > bs || s === bs && d < bd) && settledAt(i)) { bd = d; bs = s; b = i } } return b;
}
function* fetch1(a, it) { if (!it) return false; reserve(a, it); if ((yield* toItem(a, it)) && it.by === a && !it.dead && hyp(a, it) < 45) { grab(a, it); yield* wait(a, .25); return true } it.skip = clock + (a.visit ? 0 : 6); free(a); return false }
function larder(a) {
  const s = shelves(); let it = null;
  if (ants.length < 1000) it = nearest(a, s.food, i => !i.fall);
  /* in a big colony, find the nearest room with food first */
  else while (s.stores.size && !it) { const o = near(a, s.stores.keys()); it = nearest(a, s.stores.get(o), i => i.room === o); if (!it) s.stores.delete(o) } if (!it) return null; const o = it.room; if (!o) return it;
  let b = it; for (const q of o.items) if (q && q.type === 'food' && !q.by && o.slots[q.slot].c === o.slots[it.slot].c && o.slots[q.slot].k > o.slots[b.slot].k) b = q; return b;
}
function* storeIn(a, list) {
  for (let k = 0; k < 3; k++) {
    const o = near(a, list().filter(o => roomLeft(o) > 0)); if (!o) return false;
    const s = o.slots[freeSlot(o)]; if (yield* walk(a, nearNav(s.x, s.y))) { const it = a.carry; if (it && belongs(o, it) && put(o, it)) { a.carry = null; yield* wait(a, .2); return true } }
  } return false;
}
function dropHere(a) { const it = a.carry; if (!it) return; if (it.type === 'twig') { gone(it); return } if (nearNav(a.x, a.y, 2) < 0) return;   /* inside dirt: keep holding it until out */
  it.held = null; it.x = a.px; it.y = a.py - 4; it.fall = 1; it.skip = clock + 8; a.carry = null }
function* deliver(a) {
  const it = a.carry, t = it.type; a.doing = 'Carrying ' + (t === 'food' ? KIND[it.kind].n : THING[t]);
  if (t === 'food') { if ((yield* storeIn(a, () => rolesOf('pantry'))) || (yield* storeIn(a, () => rolesOf('queen')))) a.st.food++; else dropHere(a) }
  else if (isBrood(it)) { if (!(yield* storeIn(a, () => rolesOf('nursery'))) && !(yield* storeIn(a, () => rolesOf('queen')))) dropHere(a) }
  else if (t === 'dirt') {
    const d = near(a, doors) || { x: a.x }, spread = 26 + Math.min(90, digs / 40);
    if (yield* walk(a, surf(d.x + pick([-1, 1]) * rnd(26, 46 + spread)))) { a.carry = null; gone(it); a.st.dirt++; if (moundAt(a.x) < 46) heap(a.x, 4.2); for (let i = 0; i < 5; i++) puff(a.px + rnd(-4, 4), a.py - 6, '#b5643a'); yield* wait(a, .35) } else dropHere(a);
  } else if (t === 'loot') { a.doing = `Carrying a ${FIND[it.kind].n.toLowerCase()}`; if (yield* storeIn(a, () => rolesOf('treasure'))) { it.by1 = a.name; a.st.loot++; say(a, 'h') } else dropHere(a) }
  else if (t === 'twig') {
    const p = a.piece && !a.piece.done ? a.piece : toPlace(a); if (!p) { gone(it); return } a.piece = p; p.by = a; a.doing = 'Building scaffolding';
    if ((yield* walk(a, nearNav(p.x, p.y))) && a.piece) { a.act = 1; yield* wait(a, .9); a.act = 0; const q = a.piece; if (a.carry) gone(it); if (q && placeWood(q)) a.st.built++ } else if (a.carry) dropHere(a);
  } else if (yield* storeIn(a, () => rolesOf('trash'))) a.st.tidy++;
  else { const d = near(a, doors) || { x: a.x }; if (yield* walk(a, surf(d.x + pick([-1, 1]) * rnd(120, 180)))) { a.carry = null; a.st.tidy++; it.held = null; it.top = 1; it.x = a.px; it.y = 0; it.t = 0 } else dropHere(a) }
}
function* rest(a) {
  a.doing = 'Going to sleep'; const o = near(a, rolesOf('bunks')) || pick(rooms.filter(r => r.reach && r.role !== 'trash')); if (o && !(yield* walk(a, pick(o.floor)))) return;
  a.doing = 'Sleeping'; a.sleep = rnd(7, 13); while (a.sleep > 0) { a.sleep -= DT; a.moving = 0; if (a.visit || trapped(a)) { a.sleep = 0; return } if (a.bubT <= 0) say(a, 'z', 2); yield } a.tired = 0;
}
function* eat(a) {
  a.doing = 'Going to eat'; const it = larder(a); if (!it) return false; reserve(a, it);
  if ((yield* toItem(a, it)) && it.by === a) {
    a.doing = 'Eating ' + KIND[it.kind].n; for (let t = 0; t < 1.8; t += DT) { a.act = 1; yield } a.act = 0; a.e = 1; a.starve = 0;
    if (!it.dead) { if (rnd() < .55) { const { x, y } = it; gone(it); if (rnd() < .45) items.push(item('husk', x, y - 2, { fall: 1, col: KIND[it.kind].col })) } else it.by = null }
  } free(a); return true;
}
function* idle(a) {
  /* idle ants help move dirt, food and treasure */
  if (a.job !== 'guard' && rnd() < .55) {
    const s = shelves(), l = []; if (s.dirt.length) l.push(nearest(a, s.dirt, i => !i.fall)); if (s.loose.length && canStore()) l.push(nearest(a, s.loose, i => !i.fall && !i.room)); if (s.loot.length) l.push(nearest(a, s.loot, i => !i.fall && wantsLoot(i))); const it = near(a, l.filter(Boolean));
    if (it) { a.doing = it.type === 'dirt' ? 'Getting dirt' : it.type === 'loot' ? 'Getting treasure' : 'Getting loose food'; if (yield* fetch1(a, it)) yield* deliver(a); return }
  }
  if (a.job !== 'guard' && a.job !== 'nurse' && rnd() < .5 && (yield* buildUp(a))) return;
  a.doing = 'Walking around';
  const home = { nurse: ['nursery', 'queen'], guard: ['guards'], gardener: ['garden'], cleaner: ['pantry', 'trash'], digger: null, forager: ['pantry'] }[a.job]; let o = null;
  if (home && rnd() < .6) o = pick(home.flatMap(rolesOf)); const n = o ? pick(o.floor) : tunnels.length ? pick(tunnels) : surf(0);
  yield* walk(a, n); if (rnd() < .35) { a.act = 1; yield* wait(a, rnd(.8, 1.6)); a.act = 0 } else yield* wait(a, rnd(.6, 2.8));
}
const wantsLoot = i => !i.room && rolesOf('treasure').some(o => roomLeft(o) > 0);
/* bring one twig down from the grass and fix it in place */
function* buildUp(a) {
  if (!doors.length) return false; const p = toPlace(a); if (!p) return false; a.piece = p; p.by = a; a.doing = 'Getting a twig';
  if (!(yield* walk(a, surf(near(a, doors).x + pick([-1, 1]) * rnd(40, 130))))) return true; a.act = 1; yield* wait(a, .9); a.act = 0; const it = item('twig', a.x, a.y, { held: a }); items.push(it); a.carry = it; yield* deliver(a); return true;
}
/* ants with low fun go to the hobby room */
const PLAYING = { music: 'Dancing', paint: 'Painting', checkers: 'Playing checkers', ball: 'Playing with a ball', knit: 'Knitting', book: 'Reading' };
function* relax(a) {
  const o = near(a, rolesOf('hobby')); if (!o) return false; a.doing = 'Going to the hobby room'; const open = o.fun.filter(s => seated(s).length < SEATS[s.kind]), s = open.find(s => s.kind === a.hob) || pick(open);
  let seat = 0; const mates = s ? seated(s) : []; while (mates.some(b => b.seat === seat)) seat++; a.seat = seat; const off = !s ? 0 : s.kind === 'music' ? [-15, 15, -25, 25, 9][seat] : s.kind === 'checkers' || s.kind === 'ball' ? [-12, 12][seat] : -11; if (s) { a.at = s; const m = census().at, l = m.get(s); l ? l.push(a) : m.set(s, [a]) }
  if (!(yield* walk(a, s ? nearNav(s.x + off, s.y - 4) : pick(o.floor)))) return true; a.doing = s ? PLAYING[s.kind] : 'Resting in the hobby room'; if (s) a.dir = off > 0 ? -1 : 1;
  for (let t = rnd(11, 19); t > 0; t -= DT) { a.moving = 0; if (a.visit || trapped(a)) break; a.fun = Math.min(1, a.fun + DT / (s ? 13 : 24)); a.act = s && s.kind === 'music' ? 3 : (clock + a.id) % 2.4 < 1.2 ? 1 : 0; if (a.bubT <= 0 && rnd() < DT * .5) say(a, s && s.kind === 'music' ? 'n' : 'h', 1.4); yield }
  a.act = 0; a.at = null; return true;
}
function* inspect(a) {
  const o = a.visit; a.visit = null; if (!rooms.includes(o)) return; a.doing = 'Checking a new room'; a.rush = 1; const ok = yield* walk(a, pick(o.floor)); a.rush = 0;
  if (!ok) { o.sent = Math.max(0, o.sent - 1); return }
  for (let k = 0; k < 2; k++) { say(a, '?', 1.3); a.act = 1; yield* wait(a, rnd(.5, .9)); a.act = 0; yield* walk(a, pick(o.floor)) } o.votes++;
}
const canStore = () => { let n = -census().food; for (const o of rolesOf('pantry')) n += roomLeft(o); for (const o of rolesOf('queen')) n += roomLeft(o); return n > 0 };
/* larger colonies search for food further away */
const forageRange = () => 230 + ants.length * 5;
const inRange = q => doors.length && Math.abs(near({ x: q.x, y: 0 }, doors).x - q.x) < forageRange();
const JOBS = {
  *forager(a) {
    if (!doors.length) return false;
    const smell = () => onTop(a) && foods.some(q => !q.falling && q.n > 0 && !q.known && Math.abs(q.x - a.x) < 105);
    const target = () => near(a, foods.filter(q => !q.falling && q.n > 0 && (inRange(q) || onTop(a) && Math.abs(q.x - a.x) < 110) && (q.known || a.knows === q.id || onTop(a) && Math.abs(q.x - a.x) < 110) && busy(q) < Math.min(q.n, 7)));
    if (!canStore()) return false; let q = target();
    if (!q) {
      if (census().scouts >= Math.min(24, Math.max(2, Math.ceil(ants.length * .14)))) return false;
      a.scout = 1; census().scouts++; a.doing = 'Looking for food'; const R = forageRange();
      for (let k = 0; k < 3 && !q; k++) { yield* walk(a, surf(pick(doors.length ? doors : [{ x: 0 }]).x + rnd(-R, R)), smell); if (a.visit) break; q = target(); if (!q) { a.act = 1; yield* wait(a, rnd(.3, 1)); a.act = 0 } } a.scout = 0; if (!q) return true;
    }
    setGoal(a, q); a.doing = 'Going to the ' + KIND[q.kind].n; if (!q.known && a.knows !== q.id) say(a, '!', 1.2); a.knows = q.id;
    const side = Math.sign(a.x - q.x) || 1; if (!(yield* walk(a, surf(q.x + side * rnd(3, 11)), () => q.n <= 0))) { a.goal = null; return true }
    a.act = 1; yield* wait(a, rnd(.5, .9)); a.act = 0; if (q.n <= 0) { a.goal = null; return true }
    q.n--; q.squash = .25; a.e = Math.max(a.e, .9); a.starve = 0; const it = item('food', a.x, a.y, { kind: q.kind, held: a }); items.push(it); a.carry = it; a.goal = null; a.lay = 1; for (let i = 0; i < 3; i++) puff(a.px, a.py - 6, KIND[q.kind].col);
    yield* deliver(a); a.lay = 0; q.known = 1; return true;
  },
  *digger(a) {
    const it = nearest(a, shelves().loot, i => !i.fall && wantsLoot(i)) || rnd() < .5 && nearest(a, shelves().dirt, i => !i.fall); if (!it) { if (yield* buildUp(a)) return true; return false } a.doing = it.type === 'loot' ? 'Getting treasure' : 'Getting dirt'; if (yield* fetch1(a, it)) yield* deliver(a); return true },
  *nurse(a) {
    const nur = rolesOf('nursery').some(o => roomLeft(o) > 0); let it;
    if (queen && queen.fed < (ants.length > 120 ? .8 : .55) && busy(queen) < 1 + ants.length / 90) {
      const m = larder(a);
      if (m) {
        setGoal(a, queen); a.doing = 'Feeding the queen';
        if (yield* fetch1(a, m)) { a.goal = queen; if (yield* walk(a, nearNav(queen.x + pick([-14, 14]), queen.y))) { gone(m); a.carry = null; a.st.fed++; queen.fed = Math.min(1, queen.fed + .5); say(a, 'h'); say(queen, 'h'); a.act = 1; yield* wait(a, 1); a.act = 0 } else yield* deliver(a) }
        a.goal = null; return true;
      }
    }
    it = nearest(a, shelves().brood, i => i.type === 'larva' && i.hungry > .5 && i.fed < 2, i => i.fed);
    if (it) {
      const m = larder(a);
      if (m) {
        a.doing = 'Feeding the larvae';
        if (yield* fetch1(a, m)) {
          if (!it.by && !it.dead) reserve(a, it);
          if (!it.dead && (yield* toItem(a, it))) { gone(m); a.carry = null; a.st.fed++; for (const q of [it, ...shelves().brood.filter(q => q !== it && q.type === 'larva' && !q.dead && q.fed < 2 && q.hungry > .3 && !q.held && hyp(q, it) < 34).slice(0, 2)]) { q.fed++; q.hungry = 0; q.yum = 1 } say(a, 'h'); a.act = 1; yield* wait(a, .9); a.act = 0 }
          else if (a.carry) yield* deliver(a);
        } return true;
      }
    }
    it = nearest(a, shelves().brood, i => !i.fall && (!i.room || nur && i.room.role !== 'nursery'));
    if (it && (nur || !it.room)) { a.doing = 'Moving the babies'; if (yield* fetch1(a, it)) yield* deliver(a); return true }
    { const l = shelves().brood; it = null; for (let k = 0; k < 8 && l.length && !it; k++) { const i = pick(l); if (!i.held && !i.dead && settledAt(i)) it = i } }
    if (it && rnd() < .75) { a.doing = 'Tending the babies'; if (yield* toItem(a, it)) { a.act = 1; yield* wait(a, rnd(1, 2)); a.act = 0; if (rnd() < .2) say(a, 'h', 1) } return true }
    return false;
  },
  *guard(a) {
    const alarm = () => bug && bug.seen && !bug.flee;
    if (alarm()) { a.doing = 'Chasing a beetle'; a.rush = 1; say(a, '!', 1); const x = bug.x + Math.sign(a.x - bug.x || 1) * 16; yield* walk(a, surf(x), () => !alarm() || Math.abs(bug.x - x) > 26); a.rush = 0; if (bug && Math.abs(bug.x - a.x) < 34) { a.dir = Math.sign(bug.x - a.x) || 1; a.act = 1; yield* wait(a, .3); a.act = 0 } return true }
    if (rnd() < .3 && rolesOf('guards').length) { a.doing = 'Resting in the guard room'; yield* walk(a, pick(pick(rolesOf('guards')).floor), alarm); yield* wait(a, rnd(1, 3)); return true }
    const d = pick(doors); if (!d) return false; a.doing = 'Guarding the entrance'; yield* walk(a, surf(d.x + pick([-1, 1]) * rnd(20, 44)), alarm);
    for (let t = rnd(2, 6); t > 0 && !a.visit && !alarm(); t -= DT) { a.moving = 0; if (rnd() < DT * .5) a.dir *= -1; yield } return true;
  },
  *cleaner(a) { const it = nearest(a, shelves().trash, i => !i.fall && !i.top && !(i.room && i.room.role === 'trash')); if (!it) return false; a.doing = 'Getting trash'; if (yield* fetch1(a, it)) yield* deliver(a); return true },
  *gardener(a) {
    const o = near(a, rolesOf('garden')); if (!o || !o.shrooms.length) return false; const s = o.shrooms.reduce((b, q) => !q.by && (!b || q.g > b.g) ? q : b, null); if (!s) return false; reserve(a, s); a.doing = 'Tending the mushrooms';
    if (yield* walk(a, nearNav(s.x + pick([-6, 6]), s.y - 3))) {
      a.act = 1; yield* wait(a, rnd(1.2, 2.2)); a.act = 0;
      if (s.g >= 1 && canStore()) { s.g = .08; a.st.shrooms++; const it = item('food', a.x, a.y, { kind: 'shroom', held: a }); items.push(it); a.carry = it; free(a); yield* deliver(a) } else { s.g = Math.min(1, s.g + .2); puff(s.x, s.y - 8, '#9fe3d0', 1) }
    } free(a); return true;
  }
};
function* reign(a) {
  const o = rolesOf('queen')[0];
  const spot = o ? o.floor.reduce((b, n) => Math.abs(nx(n) - o.x) < Math.abs(nx(b) - o.x) ? n : b) : -1;
  if (o && (Math.abs(a.x - nx(spot)) > 12 || roomOf[nodeAt(a.x, a.y)] !== o.id)) { a.doing = 'Walking to her room'; yield* walk(a, spot); yield* wait(a, 1); return }
  a.doing = o ? 'Resting' : 'Waiting for a room'; yield* wait(a, rnd(5, 9) / (1 + ants.length / 110)); let brood = items.filter(i => isBrood(i) && (i.held || settledAt(i))).length;
  if (o && a.fed > .2 && ants.length + brood < popCap() && brood < Math.min(6 + rolesOf('nursery').length * 14, 4 + ants.length * .6)) {
    a.doing = 'Laying an egg'; for (let t = 0; t < 1.2; t += DT) { a.act = 2; yield } a.act = 0; for (let k = 0; k <= ants.length / 500 && (!k || ants.length + brood < popCap()); k++, brood++) { const e = item('egg', a.px - a.dir * (20 + k % 4 * 5), a.py - 7, { fall: 1 }); if (!put(o, e)) e.room = null; items.push(e); a.st.eggs++ } a.fed -= .07; say(a, 'h', 1);   /* the queen of a big colony lays several eggs at once */
  } else if (rnd() < .4) a.dir *= -1;
}
function* brain(a) {
  for (; ;) {
    if (trapped(a)) { if (!stroke) yield* burrow(a); else yield* wait(a, .3); yield; continue }
    if (a.carry) yield* deliver(a); free(a); a.scout = 0; a.rush = 0; a.act = 0;
    if (a.job === 'queen') { yield* reign(a); yield; continue }
    if (a.next) { a.job = a.next; a.next = null; for (let i = 0; i < 6; i++) puff(a.px, a.py - 12, '#fff', 1) }
    if (a.visit) yield* inspect(a);
    else if (a.e < .38 && (yield* eat(a))) { }
    else if (a.tired > 1 && !(a.job === 'guard' && bug)) yield* rest(a);
    else if (a.fun < .25 && !(a.job === 'guard' && bug) && rolesOf('hobby').length) yield* relax(a);
    else if (!(yield* JOBS[a.job](a))) yield* idle(a);
    yield;
  }
}

/* who does what: driven by what the colony needs, and by age (young ants nurse, older ones go outside) */
function staff() { const n = {}; for (const i of items) { if (isBrood(i)) n.brood = (n.brood || 0) + 1; else if (i.type === 'dirt') n.dirt = (n.dirt || 0) + 1; else if ((i.type === 'husk' || i.type === 'body') && !i.top && !(i.room && i.room.role === 'trash')) n.trash = (n.trash || 0) + 1 } staffOne(n, 1 + Math.floor(ants.length / 60)) }
function staffOne({ brood = 0, dirt = 0, trash = 0 }, moves) {
  const w = ants.filter(a => a.job !== 'queen'), n = w.length; if (!n) return;
  const want = { nurse: 1 + Math.ceil(brood / 3), digger: clamp(Math.ceil(dirt / 2) + Math.ceil(rooms.reduce((s, o) => s + (o.reach && o.plan ? o.plan.filter(p => !p.done).length : 0), 0) / 3), 1, Math.ceil(n * .4)), forager: Math.max(2, Math.round(n * .3)), guard: n > 7 ? clamp(Math.round(n * .08), 1, 16) : 0, cleaner: n > 8 ? 1 + Math.floor(trash / 4) : 0, gardener: rolesOf('garden').length * 2 };
  want.nurse = Math.min(want.nurse, Math.ceil(n * .45)); if (foods.some(q => q.known)) want.forager += Math.round(n * .12);
  const spare = n - Object.values(want).reduce((p, v) => p + v, 0); if (spare > 1) { want.forager += Math.floor(spare * .4); want.digger += Math.floor(spare * .35); want.cleaner += Math.floor(spare * .12) }
  const have = {}; for (const k in want) have[k] = 0; for (const a of w) have[a.next || a.job]++;
  const pre = { nurse: 0, gardener: .3, cleaner: .4, digger: .4, guard: .8, forager: 1 };
  /* a big colony looks at only some of its ants for each move */
  const some = Math.min(n, 400), best = (ok, age) => { let b = null, bd = 1e9; for (let k = 0, i = n > some ? Math.random() * n | 0 : 0; k < some; k++, i = (i + 1) % n) { const a = w[i], d = Math.abs(a.age / 1500 - age); if (d < bd && !a.next && ok(a)) { bd = d; b = a } } return b };
  while (moves--) {
    const short = Object.keys(want).filter(k => have[k] < want[k]).sort((a, b) => have[a] / want[a] - have[b] / want[b])[0]; if (!short) return;
    const a = best(a => have[a.job] > want[a.job] + (want[a.job] ? 0 : -1) && a.job !== short, pre[short]) || have[short] === 0 && best(a => have[a.job] > 1, pre[short]); if (!a) { if (n > some) continue; return }
    have[a.job]--; have[short]++; a.next = short;
  }
}
function hatch(it) { gone(it); const a = newAnt('nurse', it.x, it.y, { age: 0, e: .7, doing: 'Just hatched' }); say(a, 'h', 2); for (let i = 0; i < 10; i++) puff(it.x, it.y, pick(['#fff', '#ffe9b8']), 1) }

/* ───────── ants take their turns ─────────
   Ants in view get a turn every update. The others get one longer turn every few updates.
   nearby: the ants in view. While the view is still, the rest are only looked at when it is their turn. */
let strain = 1;                                 /* above 1 on a device that can not keep up. Then turns are further apart */
let nearby = [], seenStep = 1, stepT = .016, thrift = 230, tiring = 0; const sight = { l: 0, r: 0, t: 0, b: 0, list: null };
const sameView = () => sight.list === ants && sight.l === V.l && sight.r === V.r && sight.t === V.t && sight.b === V.b;
const holdAt = (a, it) => { const s = a.job === 'guard' ? 1.15 : 1, lx = 13 * a.sx * s, ly = -8.5 * s; it.x = a.px - lx * a.uy - ly * a.ux; it.y = a.py + lx * a.ux - ly * a.uy };
function takeTurns(full) {
  const n = ants.length, far = Math.round(clamp(n / 250, 6, 16) * strain), big = n > 1000, all = n < 600 || !sameView(), was = nearby; nearby = [];
  /* when very many ants are in view and small, those take turns too, and drawCrowd() moves them in between */
  seenStep = V.s > 1.2 ? 1 : clamp(Math.ceil(was.length * strain / (V.s > .8 ? 1200 : 900)), 1, V.s > .8 ? 2 : 4); stepT = full; thrift = 230 * (1 + n / 60); tiring = (1 + dark() * .7) / 130;
  roleMemo = {}; if (!big || tick % 8 === 0) shelf = crowd = null; Object.assign(sight, { l: V.l, r: V.r, t: V.t, b: V.b, list: ants });
  if (all) for (let i = n - 1; i >= 0; i--) { const a = ants[i]; if (a) turn(a, (a.id + tick) % far === 0) }
  else { for (const a of was) if (!a.dead) turn(a, true); for (let i = tick % far; i < ants.length; i += far) if (ants[i].far) turn(ants[i], true) }
  for (const a of [queen, follow]) if (a && !a.dead && a.last !== clock) turn(a, true);
  roleMemo = null;
}
function turn(a, due) {
  const seen = a.x > V.l - 70 && a.x < V.r + 70 && a.y > V.t - 70 && a.y < V.b + 70; if (seen) nearby.push(a);
  if ((seen ? !a.far && seenStep > 1 && (a.id + tick) % seenStep : !due) && a !== queen && a !== follow) { if (!seen) a.far = true; return } const d = DT = clamp(clock - a.last, 0, 2); a.last = clock; if (!d) return;
  a.age += d; a.cool -= d; a.bubT -= d; a.e -= d / thrift; a.tired += d * tiring; if (a.moving) a.fun = Math.max(0, a.fun - d / (a.carry ? 170 : 230));
  if (a.job === 'queen') { a.fed = Math.max(0, a.fed - d / 120); a.e = a.fun = 1; a.tired = 0 }
  else {
    if (a.e < 0) { a.e = 0; a.starve += d }
    if ((a.age > a.life || a.starve > 150) && ants.length > 6 && !a.carry) { free(a); a.dead = 1; ants.splice(ants.indexOf(a), 1); if (seen) nearby.pop(); items.push(item('body', a.px, a.py - 5, { fall: onTop(a) ? 0 : 1, top: onTop(a) ? 1 : 0 })); onDeath.forEach(h => h(a)); return }
  }
  a.brain.next(); a.ox = a.px; a.oy = a.py;
  if (seen || a === queen) { pose(a, a.far ? 1 : d); if (a.far) { a.ox = a.px; a.oy = a.py } } else { a.px = a.x; a.py = a.y; if (a.y < 0) a.py -= moundAt(a.x) }
  a.far = !seen; if (a.carry) holdAt(a, a.carry); if (a.lay && (a.layT = (a.layT || 0) - d) < 0) { a.layT = .22; if (trail.length < 500) trail.push({ x: a.px, y: a.py, t: 7 }) }
}

/* ───────── one tick of the world ───────── */
const meet0 = new Int32Array(8192), meet1 = new Int32Array(65536);   /* moving ants in view, grouped by place */
let grown = 0, growT = 0, staffT = 2, sendT = 0, navT = 0, sealT = 0, thinking = 8, tick = 0, navCost = 0, landLate = false;
function update(d) {
  DT = d; clock += d; day = (day + d / 300) % 1; navT -= d; landT -= d; thinking = 3.5; tick++;
  /* in a very large nest, wait until the stroke ends before updating paths */
  if (navDirty && navT <= 0 && !(stroke && navCost > 7)) { const t = performance.now(); rebuildNav(true); landLate = true; navCost = performance.now() - t; navT = Math.max(.12, navCost * .008); if (landStep < 4) { landStep = 9; job = null } }
  /* one big job per tick */
  else if (roomsDirty && !stroke && !navDirty) { rebuildRooms(true); landLate = true }
  else if (landLate) landLate = !territoryPart(5);
  else if (!stroke && !navDirty && (landStep < 4 || landDirty && landT <= 0)) { if (landStep > 3) landT = 2.5; survey(2) }
  if (ants.length > peak) { peak = ants.length; grown = 1 } if (grown && !navDirty && (growT -= d) < 0) { grown = 0; growT = tunnels.length / 2e4; if (unused) landLate = true }
  if ((staffT -= d) < 0) { staffT = 1.6; staff() }
  if ((sendT -= d) < 0) {
    sendT = .5; for (const o of rooms) if (!o.role && o.reach && o.sent < 3) { const l = near(o, ants.filter(a => a.job !== 'queen' && !a.carry && !a.visit && !a.goal && a.sleep <= 0)); if (l) { l.visit = o; o.sent++ } }
    for (const o of rooms) if (!o.role && o.sent >= 3 && o.votes < 3 && clock - o.born > 25) { o.sent = o.votes; o.born = clock } decide();
  }
  escape(d);
  takeTurns(d); DT = d;
  /* passing ants stop to touch antennae */
  if (tick % 4 === 0) {
    meet0.fill(-1); for (let i = 0; i < nearby.length; i++) { const a = nearby[i]; if (a.cool > 0 || !a.moving || a.job === 'queen') continue; const gx = Math.floor(a.px / 17), gy = Math.floor(a.py / 17); let hit = false; for (let y = gy - 1; y <= gy + 1 && !hit; y++) for (let x = gx - 1; x <= gx + 1 && !hit; x++) for (let j = meet0[(x * 73 + y * 1031) & 8191]; j >= 0; j = meet1[j]) { const b = nearby[j], dx = b.px - a.px, dy = b.py - a.py; if (b.cool <= 0 && dx * dx + dy * dy < 290 && a.vx * b.vx + a.vy * b.vy < -.5 && dx * a.vx + dy * a.vy > 0) { a.pause = b.pause = rnd(.35, .7); a.cool = b.cool = rnd(5, 12); a.greet = b.greet = .6; hit = true; break } } if (!hit) { const k = (gx * 73 + gy * 1031) & 8191; meet1[i] = meet0[k]; meet0[k] = i } }
  }
  const full = d, many = items.length > 800;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]; if (!it) continue; it.at = i;
    if (it.held) continue;
    /* things that lie still in a room take turns */
    let d = full; if (many && it.rest && it.room) { if ((it.id + tick) & 7) continue; d *= 8 }
    if (it.room) { const s = it.room.slots[it.slot]; if (s && (it.x !== s.x || it.y !== s.y)) { const k = Math.min(1, d * 9); it.x = lerp(it.x, s.x, k); it.y = lerp(it.y, s.y, k); if (Math.abs(it.x - s.x) + Math.abs(it.y - s.y) < .1) { it.x = s.x; it.y = s.y } } else it.rest = 1; if (it.type === 'food' || it.type === 'loot') continue }
    else if (it.fall) {
      it.vy = Math.min(220, it.vy + 420 * d); it.y += it.vy * d;
      const deck = nodeAt(it.x, it.y + 3); if (wood[deck] === 1) { it.y = ny(deck) - 1.5; it.fall = 0; it.vy = 0 }
      else if (sample(f, it.x, it.y + 3) <= 0) { let k = 0; while (sample(f, it.x, it.y + 3) <= 0 && k++ < 30) it.y -= .5; it.fall = 0; it.vy = 0; const o = rooms.find(r => r.id === roomOf[nodeAt(it.x, it.y)]); if (o && !it.by && o.role && o.role !== 'queen' && belongs(o, it)) put(o, it) }
    }
    if (it.top) { it.t += d; if (it.t > 70) gone(it); continue }
    if ((it.type === 'husk' || it.type === 'body') && it.room) { it.t += d; if (it.t > 160) gone(it) }
    if (isBrood(it)) {
      it.t += d; if (it.yum > 0) it.yum -= d;
      if (it.type === 'egg' && it.t > 20) { it.type = 'larva'; it.t = 0 }
      else if (it.type === 'larva') { it.hungry = Math.min(1, it.hungry + d / 11); it.t = Math.min(it.t, 13 * (it.fed + .6)); if (it.fed >= 2 && it.t > 28) { it.type = 'pupa'; it.t = 0 } }
      else if (it.type === 'pupa' && it.t > 20 && !it.held && !it.by) hatch(it);
    }
  }
  for (const o of rooms) { o.pop = Math.max(0, (o.pop || 0) - d * 1.8); for (const s of o.shrooms) s.g = Math.min(1, s.g + d * .006) }
  for (const q of foods.slice()) {
    q.squash = Math.max(0, q.squash - d); const g = -moundAt(q.x);
    if (q.falling) { q.vy += 520 * d; q.y += q.vy * d; if (q.y >= g) { q.y = g; if (q.vy > 150) { q.vy *= -.28; q.squash = .3; for (let i = 0; i < 5; i++) puff(q.x + rnd(-8, 8), g - 2, '#8fd14f') } else { q.falling = 0; for (const a of ants) if (a.job === 'forager' && onTop(a) && Math.abs(a.x - q.x) < 170) a.knows = q.id } } } else q.y = g;
    if (q.n <= 0) foods.splice(foods.indexOf(q), 1);
  }
  if ((seedT -= d) < 0) { seedT = rnd(35, 60); if (doors.length ? !foods.some(inRange) : !foods.length) dropFood((doors.length ? pick(doors).x : 0) + rnd(-150, 150), 'seed') }
  let k = 0; for (const p of trail) if ((p.t -= d) > 0) trail[k++] = p; trail.length = k;
  k = 0; for (const p of parts) { p.life -= d; p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; if (p.life > 0) parts[k++] = p } parts.length = k;
  beetle(d);
}
/* If the way out gets filled in, the colony digs a new one. If the queen loses every room she can walk to,
   they tunnel back to the nearest one that is still standing. */
function escape(d) {
  if (stroke || navDirty || roomsDirty && !shaft || !queen) return;
  if (!shaft) {
    const lost = doors.length && !rolesOf('queen').length && !rooms.some(o => o.reach) && rooms.length; sealT = doors.length && !lost ? 0 : sealT + d; if (sealT < 6 || !tunnels.length) return;
    if (lost) { const o = near(queen, rooms), n = tunnels.reduce((a, b) => (nx(b) - o.x) ** 2 + (ny(b) - o.y) ** 2 < (nx(a) - o.x) ** 2 + (ny(a) - o.y) ** 2 ? b : a); shaft = { x: nx(n), y: ny(n), tx: nx(o.mid), ty: ny(o.mid), home: 1 } }
    else { const n = tunnels.reduce((a, b) => b < a ? b : a); shaft = { x: nx(n), y: ny(n), tx: nx(n) + rnd(-12, 12), ty: -4 } } shaft.go = 4;
  }
  const s = shaft, dx = s.tx - s.x, dy = s.ty - s.y, l = len(dx, dy), m = 20 * d; if (l < 3) { shaft = null; sealT = 0; return }
  s.x += dx / l * m; s.y += dy / l * m; if ((s.go += m) > 4) { s.go = 0; dig(s.x + rnd(-1.2, 1.2), Math.max(-3, s.y), 11) }
}
function beetle(d) {
  if (!bug) { if ((bugT -= d) < 0 && ants.length > 9 && doors.length) { const s = pick([-1, 1]), e = pick(doors); bug = { x: e.x + s * 340, dir: -s, ph: 0, scare: 0, seen: 0, flee: 0, t: 0 } } return }
  const b = bug; b.ph += d * (b.flee ? 26 : 9); b.t += d; const door = near({ x: b.x, y: 0 }, doors);
  if (b.flee) { b.x += b.dir * 85 * d; if (b.t - b.flee > 5) { bug = null; bugT = rnd(100, 190) } return }
  if (door && Math.abs(door.x - b.x) < 170) b.seen = 1;
  const g = []; for (const a of ants) if (a.job === 'guard' && onTop(a) && Math.abs(a.x - b.x) < 32) g.push(a);
  if (g.length) { b.scare += d * g.length; b.x += Math.sin(b.t * 40) * .4 } else if (door && Math.abs(door.x - b.x) > 18) { b.dir = Math.sign(door.x - b.x); b.x += b.dir * 17 * d } else b.scare += d * .25;
  if (b.scare > 1.4) { for (const a of g) a.st.bugs++; b.flee = b.t; b.dir = door && door.x > b.x ? -1 : 1; for (let i = 0; i < 8; i++) puff(b.x, -8, '#fff') }
}
const ang = a => Math.atan2(a.ux, -a.uy);
/* stand the ant on whichever wall it is nearest */
function pose(a, d) {
  let gx = sample(dt, a.x + 5, a.y) - sample(dt, a.x - 5, a.y), gy = sample(dt, a.x, a.y + 5) - sample(dt, a.x, Math.max(a.y - 5, -10));
  if (onTop(a) && !isHole(a.x)) { gx = -(moundAt(a.x + 4) - moundAt(a.x - 4)) / 8; gy = -1 }
  const at = nodeAt(a.x, a.y), wd = Math.abs(a.y - ny(at)) < 3 ? wood[at] : 0, l = len(gx, gy); let tx = a.ux, ty = a.uy; if (l > .35 || onTop(a) && l > 0) { tx = gx / l; ty = gy / l }
  if (wd === 1) { tx = 0; ty = -1 } else if (wd === 2) { tx = a.ux < 0 ? -1 : 1; ty = 0 }
  if (tx * a.ux + ty * a.uy < -.85) { tx += a.uy * .8; ty -= a.ux * .8 }
  const k = Math.min(1, d * 11); a.ux = lerp(a.ux, tx, k); a.uy = lerp(a.uy, ty, k); const m = len(a.ux, a.uy) || 1; a.ux /= m; a.uy /= m;
  let fx = a.x, fy = a.y, hit = 0; for (let s = Math.max(0, Math.min(11, (dt[at] - 1.6) * C - 3)); s <= 15; s += 1) { fx = a.x - a.ux * s; fy = a.y - a.uy * s; if (sample(f, fx, fy) <= 0) { hit = 1; break } }
  if (!hit) { fx = a.x - a.ux * 3; fy = a.y - a.uy * 3 }
  if (wd === 1) { fx = a.x; fy = ny(at) + 1.5 } else if (wd === 2) { fx = nx(at) + a.ux * 3; fy = a.y }
  if (fy < 2) fy -= moundAt(fx);
  const q = Math.min(1, d * 13), ox = a.px, oy = a.py; a.px = lerp(a.px, fx, q); a.py = lerp(a.py, fy, q);
  const t = a.vx * -a.uy + a.vy * a.ux; if (a.moving && Math.abs(t) > .3) a.dir = Math.sign(t); a.sx = lerp(a.sx, a.dir, Math.min(1, d * 14));
  a.phase += len(a.px - ox, a.py - oy) * .55; a.greet = Math.max(0, (a.greet || 0) - d);
}
const dark = () => clamp((Math.abs(day - .5) * 2 - .62) / .2, 0, 1);   /* 0 noon … 1 midnight */

/* the status line at the top of the screen */
function wish() {
  const n = stored().length, q = needs(), has = r => rooms.some(o => o.role === r), brood = items.filter(isBrood).length;
  if (ants.some(a => a.starve > 5) || (!n && !foods.length)) return 'The ants are hungry. Drop some food.';
  if (shaft && shaft.home) return 'Ants are digging back to the old rooms.'; if (shaft || !doors.length) return 'The entrance is blocked. Ants are digging out.';
  if (!has('queen')) return 'The queen needs a new room.';
  if (n < ants.length * .2 && !foods.some(q => q.kind !== 'seed')) return 'Food is low. Drop more food.';
  if (bug && bug.seen && !bug.flee) return 'There is a beetle near the entrance.';
  if (rooms.some(o => !o.joined)) return 'A room is cut off. Dig a tunnel to it.';
  if (rooms.some(o => !o.role && o.reach)) return 'Ants are checking a new room.';
  if (rolesOf('pantry').length && !canStore()) return 'The pantry is full. Dig a bigger one.';
  if (rooms.some(o => o.joined && !o.reach)) return 'Some rooms are empty until there are more ants.';
  if (ants.length < MAX_ANTS && ants.length + brood >= popCap()) return 'The nest is full. Dig more rooms.';
  if (q[0] && !has(q[0])) return `The colony needs ${ROLE[q[0]].want}.`;
  return dark() > .5 ? 'It is night. Some ants are asleep.' : 'The colony has what it needs.';
}
