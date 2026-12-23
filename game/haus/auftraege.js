/**
 * game/haus/auftraege.js
 * Requests from the people in the house. Three lie on the board: one about
 * the hotel, one about the puzzle and a special one, which alternates between
 * "hot or cold" (find something in the house) and the hotel inspector (a
 * guest who needs a perfect room before the time runs out).
 */

import { ROOMS } from './data';

/** Counting requests: `stat` is a lifetime counter in the store. */
const NACHTRUH = { HOTEL: [
  { stat: 'perfekt',  from: 'knochenbert', n: 6,  text: n => `Bring ${n} Gäste perfekt unter`,       say: 'Ein passendes Zimmer ist die halbe Erholung!' },
  { stat: 'buh',      from: 'gespenst',    n: 8,  text: n => `Lass ${n} Gäste „Buh!“ machen`,        say: 'Ich brauche Vorbilder. Laute Vorbilder!' },
  { stat: 'cleans',   from: 'modrine',     n: 6,  text: n => `Mach ${n} Zimmer sauber`,              say: 'Schleim ist schön. Aber nicht im Bett.' },
  { stat: 'spuk',     from: 'sonnenschein-angst', n: 1, max: 2, text: n => `Verjage mich ${n === 1 ? 'einmal' : `${n}-mal`}`, say: 'Wagt es ja nicht, mich noch mal zu erschrecken!' },
  { stat: 'upgrades', from: 'knochenbert', n: 3,  text: n => `Baue ${n}-mal etwas aus`,              say: 'Meine Knochen sagen: Da geht noch was.' },
  { stat: 'unfall',   from: 'modrine',     n: 1,  max: 3, text: n => (n === 1 ? 'Behebe einen Zwischenfall' : `Behebe ${n} Zwischenfälle`), say: 'Wenn es tropft, klirrt oder dunkel wird: Ich bin gleich da. Also morgen.' },
  { stat: 'drinks',   from: 'kathi',       n: 6,  text: n => `Serviere ${n} Tassen Nebeltee`,        say: 'Der Tee dampft. Oder raucht er?', bar: true },
], RAETSEL: [
  { stat: 'raetsel',    from: 'kathi',       n: 2,  max: 4, text: n => `Löse ${n} Rätsel`,                 say: 'Jedes Irrlicht zählt. Fang sie ein!' },
  { stat: 'st_kuerbis', from: 'kathi',       n: 40, text: n => `Sammle ${n} Kürbisse im Rätsel`,           say: 'Für die Suppe. Die Kürbisse wissen noch nichts davon.' },
  { stat: 'st_trank',   from: 'kathi',       n: 40, text: n => `Sammle ${n} Zaubertränke im Rätsel`,       say: 'Bitte nicht schütteln!' },
  { stat: 'st_mond',    from: 'koenigin-muede', n: 40, text: n => `Sammle ${n} Monde im Rätsel`,           say: 'Wir wünschen Mondlicht. Viel davon.' },
  { stat: 'sonder',     from: 'modrine',     n: 8,  text: n => `Zünde ${n} Sondersteine`,                  say: 'Besen, Kessel, Kugel: Hauptsache, es knallt!' },
  { stat: 'renov',      from: 'knochenbert', n: 2,  max: 3, text: n => `Richte ${n} Dinge her`,              say: 'Alles so grau hier. Fast wie ich.' },
], SUCHE: [
  { from: 'modrine',     icon: 'hand-back-right', what: 'Modrines Hand',    say: 'Meine linke Hand ist weg. Schon wieder.' },
  { from: 'knochenbert', icon: 'bone',            what: 'einen Knochen',    say: 'Mir fehlt eine Rippe. Es zieht!' },
  { from: 'kathi',       icon: 'cat',             what: 'den Kater',        say: 'Mein Kater Schatten versteckt sich im Haus.' },
  { from: 'koenigin-muede', icon: 'crown',        what: 'die Krone',        say: 'Unsere Krone! Eben war sie noch auf Unserem Kopf.' },
  { from: 'graf-muede',  icon: 'tooth',           what: 'das Gebiss',       say: 'Meim Gebimm ift weg. Bitte fuchen.' },
], PRUEFER: { from: 'graf-froh', typ: 'graf', say: 'Ich prüfe dieses Haus. Ich habe wenig Zeit und hohe Ansprüche.', seconds: 45 },
  VERSTECKE: [[230, 1994], [470, 1804], [380, 330], [560, 400], [830, 330], [420, 2134], [860, 2134], [70, 2004], [700, 1764]],
};
const DRACULA = {
  HOTEL: [
    { stat: 'perfekt',  from: 'igor',      n: 8,  text: n => `Bring ${n} Gäste perfekt unter`,          say: 'Der Herr Graf wünscht zufriedene Gäste. Und keine Krümel.' },
    { stat: 'buh',      from: 'lehrling',  n: 10, text: n => `Lass ${n} Gäste „Buh!“ machen`,           say: 'Ich schreibe mit. Für die Prüfung!' },
    { stat: 'cleans',   from: 'schrubbel', n: 8,  text: n => `Mach ${n} Zimmer sauber`,                 say: 'Schrubbel schrubbt. Aber Schrubbel hat nur zwei Hände. Meistens.' },
    { stat: 'vorhang',  from: 'nosferatu', n: 6,  text: n => `Zieh ${n} Vorhänge vor dem Morgen zu`,    say: 'Bitte. Ganz. Dunkel. Danke.' },
    { stat: 'dunkel',   from: 'dracula',   n: 2,  max: 4, text: n => `Schütze ${n} Nächte lang die ganze Burg vor der Sonne`, say: 'Ein einziger Sonnenstrahl, und ich muss drei Tage niesen.' },
    { stat: 'spuk',     from: 'hering-angst', n: 1, max: 2, text: n => `Verjage mich ${n === 1 ? 'einmal' : `${n}-mal`}`, say: 'Ihr macht mir keine Angst! Ich zittere nur, weil es zieht!' },
    { stat: 'upgrades', from: 'igor',      n: 4,  text: n => `Baue ${n}-mal etwas aus`,                 say: 'Es knarrt noch zu wenig, Meister.' },
    { stat: 'unfall',   from: 'schrubbel', n: 2,  max: 4, text: n => `Behebe ${n} Zwischenfälle`,       say: 'Fledermäuse. Knoblauch. Diebe. Und um fünf ist erst Pause.' },
    { stat: 'drinks',   from: 'vlad',      n: 8,  text: n => `Serviere ${n} Gläser Blutwein`,           say: 'Ein fruchtiger Jahrgang. 1348. Mit Kirsche.', bar: true },
  ],
  RAETSEL: [
    { stat: 'raetsel',       from: 'vlad',         n: 2,  max: 4, text: n => `Löse ${n} Rätsel`,             say: 'Rätsel sind wie Wein. Man braucht mehrere.' },
    { stat: 'st_knoblauch',  from: 'dracula',      n: 12, text: n => `Räum ${n} Knoblauchknollen weg`,       say: 'Weg damit! Weg! HATSCHI!' },
    { stat: 'st_fledermaus', from: 'fledermaus',   n: 45, text: n => `Sammle ${n} Fledermäuse im Rätsel`,    say: 'Das ist meine Reisegruppe. Die sind überall!' },
    { stat: 'st_mond',       from: 'werwolf',      n: 45, text: n => `Sammle ${n} Monde im Rätsel`,          say: 'Nur ein kleines Mondchen. Oder vierzig.' },
    { stat: 'st_trank',      from: 'vlad',         n: 45, text: n => `Sammle ${n} Zaubertränke im Rätsel`,   say: 'Mir geht der Nachtisch aus.' },
    { stat: 'sonder',        from: 'graefin',      n: 10, text: n => `Zünde ${n} Sondersteine`,              say: 'Ein Feuerwerk, Kindchen! Aber mit Geschmack.' },
    { stat: 'renov',         from: 'igor',         n: 2,  max: 3, text: n => `Richte ${n} Dinge her`,        say: 'Der Meister ist über das Loch im Boden gestolpert. Wieder.' },
  ],
  SUCHE: [
    { from: 'dracula-muede',   icon: 'tooth',       what: 'Draculas Ersatzzahn', say: 'Er ist mir beim Niefen herauffgefallen.' },
    { from: 'schrubbel',       icon: 'hand-back-right', what: 'Schrubbels Daumen', say: 'War eben noch dran.' },
    { from: 'graefin-muede',   icon: 'mirror',      what: 'den Handspiegel',     say: 'Ich sehe mich zwar nicht darin, aber er war teuer.' },
    { from: 'fledermaus-muede', icon: 'camera',     what: 'die Kamera',          say: 'Sie hing doch eben noch an der Decke!' },
    { from: 'igor',            icon: 'key-variant', what: 'den Gruftschlüssel',  say: 'Hundert Schlüssel. Und genau der fehlt.' },
  ],
  PRUEFER: { from: 'nosferatu-froh', typ: 'nosferatu', say: 'Hotel … prüfung. Ich … schaue nur. Bitte nicht hersehen.', seconds: 45 },
  VERSTECKE: [[180, 1994], [570, 1804], [240, 330], [540, 390], [890, 340], [430, 2134], [860, 2134], [1030, 2104], [330, 1764], [890, 1904]],
};
/** Always the open house, as in data.js. */
export let { HOTEL, RAETSEL, SUCHE, PRUEFER, VERSTECKE } = NACHTRUH;
export function setHaus(id) { ({ HOTEL, RAETSEL, SUCHE, PRUEFER, VERSTECKE } = id === 'dracula' ? DRACULA : NACHTRUH); }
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
  if (a.art === 'suche') { const s = SUCHE[a.k] ?? SUCHE[0]; return { ...s, title: `Finde ${s.what}`, sub: 'Heiß oder kalt: Tippe überall ins Haus!' }; }
  if (a.art === 'pruefer') return { ...PRUEFER, icon: 'clipboard-check', title: 'Überzeuge den Hotelprüfer', sub: `Perfektes Zimmer in ${PRUEFER.seconds} Sekunden` };
  const d = [...HOTEL, ...RAETSEL].find(x => x.stat === a.stat) ?? HOTEL[0];
  return { ...d, title: d.text(a.n), sub: null };
}
export const progressOf = (a, stats) => (a.art === 'zahl' ? Math.max(0, Math.min(a.n, (stats[a.stat] ?? 0) - a.start)) : a.done ? 1 : 0);
export const auftragDone = (a, stats) => (a.art === 'zahl' ? progressOf(a, stats) >= a.n : Boolean(a.done));

/** Hiding places: in open rooms, the hall, the attic and the garden. */
export function hidingPlace(rooms, rnd = Math.random) {
  const spots = [...VERSTECKE];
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
