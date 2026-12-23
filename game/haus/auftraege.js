/**
 * game/haus/auftraege.js
 * Requests from the people in the house. Three lie on the board: one about
 * the hotel, one about the puzzle and a special one, which alternates between
 * "hot or cold" (find something in the house) and the hotel inspector (a
 * guest who needs a perfect room before the time runs out).
 */

import { ROOMS } from './data';

/** Counting requests: `stat` is a lifetime counter in the store. */
const HOTEL = [
  { stat: 'perfekt',  from: 'knochenbert', n: 6,  text: n => `Bring ${n} Gäste perfekt unter`,       say: 'Ein passendes Zimmer ist die halbe Erholung!' },
  { stat: 'buh',      from: 'gespenst',    n: 8,  text: n => `Lass ${n} Gäste „Buh!“ machen`,        say: 'Ich brauche Vorbilder. Laute Vorbilder!' },
  { stat: 'cleans',   from: 'modrine',     n: 6,  text: n => `Mach ${n} Zimmer sauber`,              say: 'Schleim ist schön. Aber nicht im Bett.' },
  { stat: 'spuk',     from: 'sonnenschein-angst', n: 1, max: 2, text: n => `Verjage mich ${n === 1 ? 'einmal' : `${n}-mal`}`, say: 'Wagt es ja nicht, mich noch mal zu erschrecken!' },
  { stat: 'upgrades', from: 'knochenbert', n: 3,  text: n => `Baue ${n}-mal etwas aus`,              say: 'Meine Knochen sagen: Da geht noch was.' },
  { stat: 'unfall',   from: 'modrine',     n: 1,  max: 3, text: n => (n === 1 ? 'Behebe einen Zwischenfall' : `Behebe ${n} Zwischenfälle`), say: 'Wenn es tropft, klirrt oder dunkel wird: Ich bin gleich da. Also morgen.' },
  { stat: 'drinks',   from: 'kathi',       n: 6,  text: n => `Serviere ${n} Tassen Nebeltee`,        say: 'Der Tee dampft. Oder raucht er?', bar: true },
];
const RAETSEL = [
  { stat: 'raetsel',    from: 'kathi',       n: 2,  max: 4, text: n => `Löse ${n} Rätsel`,                 say: 'Jedes Irrlicht zählt. Fang sie ein!' },
  { stat: 'st_kuerbis', from: 'kathi',       n: 40, text: n => `Sammle ${n} Kürbisse im Rätsel`,           say: 'Für die Suppe. Die Kürbisse wissen noch nichts davon.' },
  { stat: 'st_trank',   from: 'kathi',       n: 40, text: n => `Sammle ${n} Zaubertränke im Rätsel`,       say: 'Bitte nicht schütteln!' },
  { stat: 'st_mond',    from: 'koenigin-muede', n: 40, text: n => `Sammle ${n} Monde im Rätsel`,           say: 'Wir wünschen Mondlicht. Viel davon.' },
  { stat: 'sonder',     from: 'modrine',     n: 8,  text: n => `Zünde ${n} Sondersteine`,                  say: 'Besen, Kessel, Kugel: Hauptsache, es knallt!' },
  { stat: 'renov',      from: 'knochenbert', n: 2,  max: 3, text: n => `Richte ${n} Dinge her`,              say: 'Alles so grau hier. Fast wie ich.' },
];
const SUCHE = [
  { from: 'modrine',     icon: 'hand-back-right', what: 'Modrines Hand',    say: 'Meine linke Hand ist weg. Schon wieder.' },
  { from: 'knochenbert', icon: 'bone',            what: 'einen Knochen',    say: 'Mir fehlt eine Rippe. Es zieht!' },
  { from: 'kathi',       icon: 'cat',             what: 'den Kater',        say: 'Mein Kater Schatten versteckt sich im Haus.' },
  { from: 'koenigin-muede', icon: 'crown',        what: 'die Krone',        say: 'Unsere Krone! Eben war sie noch auf Unserem Kopf.' },
  { from: 'graf-muede',  icon: 'tooth',           what: 'das Gebiss',       say: 'Meim Gebimm ift weg. Bitte fuchen.' },
];
export const PRUEFER = { from: 'graf-froh', say: 'Ich prüfe dieses Haus. Ich habe wenig Zeit und hohe Ansprüche.', seconds: 45 };
/** With this many taps or fewer the search pays double. */
export const SUCHE_GUT = 6;

const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
let serial = 0;

/** A new request for slot 0 (hotel), 1 (puzzle) or 2 (special). */
export function makeAuftrag(slot, { stats, nr, bar, last }, rnd = Math.random) {
  const uid = `${Date.now().toString(36)}${(serial++).toString(36)}`;
  const base = { uid, slot, booster: rnd() < 0.5 ? 'mopp' : 'besen' };
  if (slot === 2) {
    if (nr % 2 === 1) return { ...base, art: 'pruefer', licht: 1 };
    const k = Math.floor(rnd() * SUCHE.length);
    return { ...base, art: 'suche', k: k === last?.k ? (k + 1) % SUCHE.length : k, gems: 4 };
  }
  const list = (slot === 0 ? HOTEL : RAETSEL).filter(d => (!d.bar || bar) && d.stat !== last?.stat);
  const d = pick(list, rnd);
  const n = Math.min(d.max ?? 999, Math.round(d.n * (1 + Math.min(6, nr) * 0.25)));
  return { ...base, art: 'zahl', stat: d.stat, n, start: stats[d.stat] ?? 0, gems: 3 + Math.min(5, nr) };
}

/** Texts and picture of a request. */
export function describe(a) {
  if (a.art === 'suche') { const s = SUCHE[a.k]; return { ...s, title: `Finde ${s.what}`, sub: 'Heiß oder kalt: Tippe überall ins Haus!' }; }
  if (a.art === 'pruefer') return { ...PRUEFER, icon: 'clipboard-check', title: 'Überzeuge den Hotelprüfer', sub: `Perfektes Zimmer in ${PRUEFER.seconds} Sekunden` };
  const d = [...HOTEL, ...RAETSEL].find(x => x.stat === a.stat);
  return { ...d, title: d.text(a.n), sub: null };
}
export const progressOf = (a, stats) => (a.art === 'zahl' ? Math.max(0, Math.min(a.n, (stats[a.stat] ?? 0) - a.start)) : a.done ? 1 : 0);
export const auftragDone = (a, stats) => (a.art === 'zahl' ? progressOf(a, stats) >= a.n : Boolean(a.done));

/** Hiding places: in open rooms, the hall, the attic and the garden. */
export function hidingPlace(rooms, rnd = Math.random) {
  const spots = [[230, 1690], [470, 1500], [380, 330], [560, 400], [830, 330], [420, 1830], [860, 1830], [70, 1700], [700, 1460]];
  ROOMS.forEach((r, i) => { if (rooms[i] > 0) spots.push([r.rect[0] + 60, r.rect[1] + 70], [r.rect[2] - 60, r.rect[3] - 50], [r.bed[0], r.bed[1] - 30]); });
  const [x, y] = pick(spots, rnd);
  return { x: x + (rnd() - 0.5) * 50, y: y + (rnd() - 0.5) * 40 };
}
/** How warm a tap is: [text, colour kind]. */
export function warmth(d) {
  if (d < 95) return ['Gefunden!', 'perfekt'];
  if (d < 200) return ['Heiß!', 'naja'];
  if (d < 360) return ['Warm', 'gut'];
  if (d < 620) return ['Kalt', 'kalt'];
  return ['Eiskalt', 'kalt'];
}
