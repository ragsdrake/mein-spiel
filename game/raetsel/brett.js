/**
 * game/raetsel/brett.js
 * Rules of the match-three puzzle, without any screen. A move returns the
 * phases it runs through ("burst", "fall", "shuffle"); each phase carries a
 * snapshot, so the screen can play them one after another.
 *
 * Cells are numbered row by row. Stones have an `art` (colour) or, for the
 * special ones, a `kind`: besenH / besenV sweep a line, kessel blasts a
 * diamond, kugel collects one colour.
 *
 * Garlic (`knob`, the castle's obstacle) is a crate that grows: it goes when a
 * match happens next to it, and after RUHE moves without that one bulb more
 * takes over a neighbouring stone.
 */

export const ARTEN = ['kuerbis', 'geist', 'trank', 'mond', 'fledermaus', 'pilz'];

/** Moves the garlic waits before it spreads. */
export const RUHE = 2;

let nextId = 1;
const at = (b, x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? -1 : y * b.w + x);
const xy = (b, i) => [i % b.w, Math.floor(i / b.w)];
const open = (b, i) => i >= 0 && !b.loch[i];
/** A stone that can be moved and matched. */
const free = (b, i) => open(b, i) && b.kiste[i] === 0 && b.steine[i] != null;

/** Small seeded generator, so tests and level layouts repeat. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const newStone = (b) => ({ id: nextId++, art: b.arten[Math.floor(b.rnd() * b.arten.length)], kind: null });

export function newBoard(level, rnd = Math.random) {
  const { w, h, loch, netz, kiste, knob } = level;
  const b = {
    w, h, rnd, loch: [...loch], netz: [...netz], kiste: [...kiste], knob: knob ? [...knob] : Array(w * h).fill(false), ruhe: 0, steine: Array(w * h).fill(null),
    arten: level.arten ?? ARTEN.slice(0, level.farben), zuege: level.zuege, ziele: { ...level.ziele }, made: 0, used: 0, count: {},
  };
  do { fillFresh(b); } while (!hasMove(b));
  return b;
}

/** Fill every free cell without creating a match; special stones stay. */
function fillFresh(b) {
  for (let i = 0; i < b.steine.length; i++) {
    if (b.loch[i] || b.kiste[i] || b.steine[i]?.kind) continue;
    const [x, y] = xy(b, i);
    let s;
    do { s = newStone(b); } while (
      (x > 1 && b.steine[i - 1]?.art === s.art && b.steine[i - 2]?.art === s.art)
      || (y > 1 && b.steine[i - b.w]?.art === s.art && b.steine[i - 2 * b.w]?.art === s.art));
    b.steine[i] = s;
  }
}

const clone = (b, rnd = b.rnd) => ({
  ...b, rnd, loch: b.loch, netz: [...b.netz], kiste: [...b.kiste], knob: [...b.knob], steine: b.steine.map(s => s && { ...s }), ziele: { ...b.ziele }, count: { ...b.count },
});
export { clone as cloneBoard };

/** What the screen needs to draw one moment. */
export const snapshot = (b) => ({
  steine: b.steine.map((s, i) => s && { id: s.id, art: s.art, kind: s.kind, i }).filter(Boolean),
  netz: [...b.netz], kiste: [...b.kiste], knob: [...b.knob], ziele: { ...b.ziele }, zuege: b.zuege,
});

export const solved = (b) => Object.values(b.ziele).every(n => n <= 0);

// ─── finding matches ─────────────────────────────────────────────────────────
function runs(b) {
  const out = [];
  const scan = (start, step, n) => {
    let from = 0;
    for (let k = 1; k <= n; k++) {
      const a = start + from * step, c = start + k * step;
      const same = k < n && free(b, c) && free(b, a) && b.steine[a].art && b.steine[c].art === b.steine[a].art;
      if (same) continue;
      if (k - from >= 3 && free(b, a) && b.steine[a].art) out.push({ step, cells: Array.from({ length: k - from }, (_, j) => a + j * step) });
      from = k;
    }
  };
  for (let y = 0; y < b.h; y++) scan(y * b.w, 1, b.w);
  for (let x = 0; x < b.w; x++) scan(x, b.w, b.h);
  return out;
}

/** Runs that share a cell belong together; the shape decides the special stone. */
function groups(b) {
  const left = runs(b), out = [];
  while (left.length) {
    const g = [left.pop()];
    for (let grown = true; grown;) {
      grown = false;
      for (let i = left.length - 1; i >= 0; i--) {
        if (g.some(r => r.cells.some(c => left[i].cells.includes(c)))) { g.push(...left.splice(i, 1)); grown = true; }
      }
    }
    const cells = [...new Set(g.flatMap(r => r.cells))];
    const longest = g.reduce((a, r) => (r.cells.length > a.cells.length ? r : a));
    const kind = longest.cells.length >= 5 ? 'kugel' : g.length > 1 ? 'kessel' : longest.cells.length === 4 ? (longest.step === 1 ? 'besenV' : 'besenH') : null;
    const cross = cells.find(c => g.filter(r => r.cells.includes(c)).length > 1);
    out.push({ cells, kind, home: cross ?? longest.cells[Math.floor(longest.cells.length / 2)] });
  }
  return out;
}

const neighbours = (b, i) => { const [x, y] = xy(b, i); return [at(b, x - 1, y), at(b, x + 1, y), at(b, x, y - 1), at(b, x, y + 1)].filter(j => open(b, j)); };

function swapStones(b, i, j) { [b.steine[i], b.steine[j]] = [b.steine[j], b.steine[i]]; }

/** All swaps that do something: [from, to]. Special stones can also be tapped. */
export function moves(b) {
  const out = [];
  for (let i = 0; i < b.steine.length; i++) {
    if (!free(b, i)) continue;
    const [x, y] = xy(b, i);
    if (b.steine[i].kind) out.push([i, i]);
    for (const j of [at(b, x + 1, y), at(b, x, y + 1)]) {
      if (!free(b, j)) continue;
      const p = b.steine[i], q = b.steine[j];
      if (p.kind === 'kugel' || q.kind === 'kugel' || (p.kind && q.kind)) { out.push([i, j]); continue; }
      if (p.art && p.art === q.art) continue;
      swapStones(b, i, j);
      if (touches(b, i) || touches(b, j)) out.push([i, j]);
      swapStones(b, i, j);
    }
  }
  return out;
}
/** Is cell i part of a run of three? Cheaper than looking for all runs. */
function touches(b, i) {
  const s = b.steine[i];
  if (!s?.art) return false;
  const [x, y] = xy(b, i);
  const len = (dx, dy) => { let n = 0, X = x + dx, Y = y + dy, j; while ((j = at(b, X, Y)) >= 0 && free(b, j) && b.steine[j].art === s.art) { n++; X += dx; Y += dy; } return n; };
  return len(1, 0) + len(-1, 0) >= 2 || len(0, 1) + len(0, -1) >= 2;
}
export const hasMove = (b) => moves(b).length > 0;

// ─── blasting ────────────────────────────────────────────────────────────────
const row = (b, y) => Array.from({ length: b.w }, (_, x) => at(b, x, y));
const col = (b, x) => Array.from({ length: b.h }, (_, y) => at(b, x, y));
const diamond = (b, i, r) => {
  const [x, y] = xy(b, i), out = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) out.push(at(b, x + dx, y + dy));
  return out;
};
function commonArt(b) {
  const n = {};
  for (const s of b.steine) if (s?.art) n[s.art] = (n[s.art] ?? 0) + 1;
  return Object.keys(n).sort((p, q) => n[q] - n[p])[0];
}

/** Removes cells, sets off special stones on the way and counts the goals. */
function burst(b, first, { matched = [], keep = [] } = {}) {
  const effects = [], gone = new Set(), hit = new Set(), queue = first.map(c => (typeof c === 'number' ? { cell: c } : c));
  const count = (goal) => { if (b.ziele[goal] > 0) b.ziele[goal]--; };
  const crate = (i) => {
    if (hit.has(i) || !b.kiste[i]) return;
    hit.add(i);
    if (--b.kiste[i] > 0) return;
    if (!b.knob[i]) { count('kiste'); return; }
    b.knob[i] = false; b.ruhe = -1; count('knoblauch'); b.count.knoblauch = (b.count.knoblauch ?? 0) + 1;
  };
  const collect = (art, from) => {
    const cells = b.steine.flatMap((s, i) => (s?.art === art ? [i] : []));
    effects.push({ kind: 'kugel', i: from, cells });
    queue.push(...cells.map(cell => ({ cell })));
  };
  while (queue.length) {
    const { cell: i, effect } = queue.shift();
    if (effect) { effects.push(effect); queue.push(...effect.cells.filter(c => open(b, c)).map(cell => ({ cell }))); continue; }
    if (!open(b, i) || gone.has(i)) continue;
    if (b.kiste[i]) { crate(i); continue; }
    gone.add(i);
    const s = b.steine[i];
    if (b.netz[i]) { b.netz[i]--; if (b.netz[i] === 0) count('netz'); }
    if (!s) continue;
    b.steine[i] = null;
    if (s.art) { count(s.art); b.count[s.art] = (b.count[s.art] ?? 0) + 1; }
    const [x, y] = xy(b, i);
    if (s.kind === 'besenH') queue.push({ effect: { kind: 'reihe', i, y, cells: row(b, y) } });
    if (s.kind === 'besenV') queue.push({ effect: { kind: 'spalte', i, x, cells: col(b, x) } });
    if (s.kind === 'kessel') queue.push({ effect: { kind: 'knall', i, r: 2, cells: diamond(b, i, 2) } });
    if (s.kind === 'kugel') { const art = commonArt(b); if (art) collect(art, i); }
    if (s.kind) b.used++;
  }
  for (const i of matched) for (const j of neighbours(b, i)) crate(j);
  for (const { i, stone } of keep) { b.steine[i] = stone; b.made++; }
  return { type: 'burst', effects, cells: [...gone], snap: snapshot(b) };
}

/** Stones drop, new ones follow from above (or from below a crate). */
function fall(b) {
  const from = {};
  for (let x = 0; x < b.w; x++) {
    let hole = [];
    const settle = (top) => { hole.forEach((i, k) => { const s = newStone(b); from[s.id] = top - 1 - k; b.steine[i] = s; }); hole = []; };
    let segTop = 0;
    for (let y = b.h - 1; y >= -1; y--) {
      const i = y < 0 ? -1 : at(b, x, y);
      if (y < 0 || b.kiste[i]) { segTop = y + 1; settle(segTop); continue; }
      if (b.loch[i]) continue;
      if (!b.steine[i]) { hole.push(i); continue; }
      if (hole.length) { b.steine[hole.shift()] = b.steine[i]; b.steine[i] = null; hole.push(i); }
    }
  }
  return { type: 'fall', from, snap: snapshot(b) };
}

/** Everything that follows until the board is quiet again. */
function settleBoard(b, phases, home = []) {
  let round = 0;
  for (let guard = 0; guard < 40; guard++) {
    const gs = groups(b);
    if (!gs.length) break;
    const keep = [], cells = [];
    for (const g of gs) {
      cells.push(...g.cells);
      if (g.kind) keep.push({ i: home.find(c => g.cells.includes(c)) ?? g.home, stone: { id: nextId++, art: null, kind: g.kind } });
    }
    phases.push({ ...burst(b, cells, { matched: cells, keep }), round: ++round });
    phases.push(fall(b));
    home = [];
  }
  if (!solved(b) && !hasMove(b)) phases.push(shuffle(b));
  return phases;
}

export function shuffle(b) {
  let tries = 0;
  do {
    b.steine = b.steine.map(s => (s?.kind ? s : null));
    fillFresh(b);
  } while (!hasMove(b) && ++tries < 60);
  return { type: 'shuffle', snap: snapshot(b) };
}

/** One more bulb next to an old one; it takes the place of an ordinary stone. */
function spread(b) {
  const spots = b.knob.flatMap((on, i) => (on ? neighbours(b, i).filter(j => free(b, j) && b.steine[j].art && !b.netz[j]) : []));
  if (!spots.length) return null;
  const i = spots[Math.floor(b.rnd() * spots.length)];
  b.steine[i] = null; b.kiste[i] = 1; b.knob[i] = true; b.ziele.knoblauch = (b.ziele.knoblauch ?? 0) + 1;
  return { type: 'stink', cells: [i], snap: snapshot(b) };
}

/** Swap two neighbours, or tap a special stone (i === j). Null when nothing would happen. */
export function play(b, i, j = i) {
  const phases = move(b, i, j);
  if (!phases || !b.knob.some(Boolean) || solved(b)) return phases;
  if (++b.ruhe >= RUHE && b.zuege > 0) {
    b.ruhe = 0;
    const p = spread(b);
    if (p) phases.push(p);
    if (!hasMove(b)) phases.push(shuffle(b));
  }
  return phases;
}
function move(b, i, j) {
  if (!free(b, i) || !free(b, j)) return null;
  const p = b.steine[i], q = b.steine[j], phases = [];
  if (i === j) {
    if (!p.kind) return null;
    b.zuege--;
    phases.push({ ...burst(b, [i]), round: 1 }, fall(b));
    return settleBoard(b, phases);
  }
  if (!neighbours(b, i).includes(j)) return null;
  swapStones(b, i, j);
  if (!p.kind && !q.kind && !touches(b, i) && !touches(b, j)) { swapStones(b, i, j); return null; }
  b.zuege--;
  phases.push({ type: 'swap', snap: snapshot(b) });
  if (p.kind || q.kind) {
    phases.push({ ...burst(b, combo(b, i, j, p, q)), round: 1 }, fall(b));
    return settleBoard(b, phases);
  }
  return settleBoard(b, phases, [j, i]);
}

/** p was dragged from i onto j; both already stand on their new cells. */
function combo(b, i, j, p, q) {
  const [x, y] = xy(b, j), kinds = [p.kind, q.kind];
  const broom = kinds.filter(k => k?.startsWith('besen')).length, pot = kinds.filter(k => k === 'kessel').length, ball = kinds.filter(k => k === 'kugel').length;
  const clear = () => { b.steine[i] = { id: b.steine[i].id, art: null, kind: null }; b.steine[j] = { id: b.steine[j].id, art: null, kind: null }; b.used += 2; };
  if (ball === 2) { clear(); return [i, j, { effect: { kind: 'alles', i: j, cells: b.steine.map((_, k) => k) } }]; }
  if (ball === 1) {
    const other = p.kind === 'kugel' ? q : p;
    if (other.art) { clear(); return [i, j, { effect: { kind: 'kugel', i: j, cells: b.steine.flatMap((s, k) => (s?.art === other.art ? [k] : [])) } }].concat(countBack(b, other.art)); }
    // every stone of the most common colour turns into the other special stone
    const art = commonArt(b), cells = b.steine.flatMap((s, k) => (s?.art === art ? [k] : []));
    clear();
    for (const k of cells) b.steine[k] = { ...b.steine[k], kind: other.kind };
    return [i, j, { effect: { kind: 'kugel', i: j, cells } }];
  }
  if (broom === 2) { clear(); return [i, j, { effect: { kind: 'reihe', i: j, y, cells: row(b, y) } }, { effect: { kind: 'spalte', i: j, x, cells: col(b, x) } }]; }
  if (broom && pot) {
    clear();
    const lines = [-1, 0, 1].flatMap(d => [
      ...(y + d >= 0 && y + d < b.h ? [{ effect: { kind: 'reihe', i: j, y: y + d, cells: row(b, y + d) } }] : []),
      ...(x + d >= 0 && x + d < b.w ? [{ effect: { kind: 'spalte', i: j, x: x + d, cells: col(b, x + d) } }] : [])]);
    return [i, j, ...lines];
  }
  if (pot === 2) { clear(); return [i, j, { effect: { kind: 'knall', i: j, r: 3, cells: diamond(b, j, 3) } }]; }
  // one special stone with a normal one: it goes off where it landed
  return [p.kind ? j : i, ...groups(b).flatMap(g => g.cells)];
}
/** The coloured stone swapped onto the ball counts for its goal as well. */
function countBack(b, art) { if (b.ziele[art] > 0) b.ziele[art]--; b.count[art] = (b.count[art] ?? 0) + 1; return []; }

/** Boosters: the mop clears one cell, the broom a whole cross. They cost no move. */
export function boost(b, kind, i) {
  if (!open(b, i)) return null;
  if (kind === 'mopp' && !b.kiste[i] && !b.steine[i]) return null;
  const [x, y] = xy(b, i);
  const cells = kind === 'mopp' ? [i] : [{ effect: { kind: 'reihe', i, y, cells: row(b, y) } }, { effect: { kind: 'spalte', i, x, cells: col(b, x) } }];
  const phases = [{ ...burst(b, cells), round: 1 }, fall(b)];
  return settleBoard(b, phases);
}

/** Special stones laid on the board before the first move (winning streak, helpers). */
export function gift(b, kinds) {
  const normal = b.steine.flatMap((s, i) => (s?.art && !b.netz[i] ? [i] : []));
  for (const kind of kinds) {
    if (!normal.length) return;
    const i = normal.splice(Math.floor(b.rnd() * normal.length), 1)[0];
    b.steine[i] = { id: b.steine[i].id, art: null, kind };
  }
}

/** After a win every unused move turns a stone into fireworks. */
export function finale(b, max = 10) {
  const phases = [], normal = b.steine.flatMap((s, i) => (s?.art ? [i] : []));
  const cells = [];
  for (let k = Math.min(max, b.zuege); k > 0 && normal.length; k--) {
    const i = normal.splice(Math.floor(b.rnd() * normal.length), 1)[0];
    b.steine[i] = { id: b.steine[i].id, art: null, kind: ['besenH', 'besenV', 'kessel'][Math.floor(b.rnd() * 3)] };
    b.zuege--;
    cells.push(i);
  }
  if (cells.length) phases.push({ type: 'turn', cells, snap: snapshot(b) });
  const special = b.steine.flatMap((s, i) => (s?.kind ? [i] : []));
  if (special.length) phases.push({ ...burst(b, special), round: 1 }, fall(b));
  return phases;
}
