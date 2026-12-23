/**
 * game/haus/rohre.js
 * The burst pipe: turn the pieces until the water runs from the tap on the
 * left to the drain on the right. Directions: 0 up, 1 right, 2 down, 3 left.
 */
export const N = 5;
export const FORMEN = { i: [0, 2], l: [0, 1], t: [0, 1, 3] };
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const arme = (z) => FORMEN[z.form].map(a => (a + z.dreh) % 4);

/** Random way through the grid, not too short. */
function weg(von, nach, rnd) {
  for (;;) {
    const seen = new Set([von * N]), path = [von * N];
    for (;;) {
      const i = path[path.length - 1], x = i % N, y = Math.floor(i / N);
      if (x === N - 1 && y === nach && path.length >= 8) return path;
      const next = [0, 1, 2, 3].map(d => [x + DX[d], y + DY[d]]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(b * N + a));
      if (!next.length || (x === N - 1 && y === nach)) break;
      const [a, b] = next[Math.floor(rnd() * next.length)];
      seen.add(b * N + a); path.push(b * N + a);
    }
  }
}
const richtung = (a, b) => (b === a - N ? 0 : b === a + 1 ? 1 : b === a + N ? 2 : 3);

export function neueRohre(rnd = Math.random) {
  const von = Math.floor(rnd() * N), nach = Math.floor(rnd() * N), path = weg(von, nach, rnd);
  const zellen = Array.from({ length: N * N }, () => ({ form: ['i', 'l', 'l', 't'][Math.floor(rnd() * 4)], dreh: Math.floor(rnd() * 4) }));
  path.forEach((i, k) => {
    const rein = k ? richtung(i, path[k - 1]) : 3, raus = k < path.length - 1 ? richtung(i, path[k + 1]) : 1;
    zellen[i] = { form: rnd() < 0.2 ? 't' : (rein + raus) % 2 ? 'l' : 'i', dreh: Math.floor(rnd() * 4) };
  });
  const b = { von, nach, zellen, weg: path };
  while (fluss(b).dicht) path.forEach(i => { zellen[i].dreh = (zellen[i].dreh + 1 + Math.floor(rnd() * 3)) % 4; });
  return b;
}
/** Where the water gets to, and whether it reaches the drain. */
export function fluss({ von, nach, zellen }) {
  const nass = new Set(), offen = [];
  if (arme(zellen[von * N]).includes(3)) { nass.add(von * N); offen.push(von * N); }
  let dicht = false;
  while (offen.length) {
    const i = offen.pop(), x = i % N, y = Math.floor(i / N);
    for (const d of arme(zellen[i])) {
      const a = x + DX[d], b = y + DY[d];
      if (a === N && b === nach) dicht = true;
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const j = b * N + a;
      if (!nass.has(j) && arme(zellen[j]).includes((d + 2) % 4)) { nass.add(j); offen.push(j); }
    }
  }
  return { nass, dicht };
}
