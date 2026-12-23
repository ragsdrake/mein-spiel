/**
 * game/haus/sonnenhotel.js
 * The takeover of the human hotel across the street, room by room. Every
 * guest there fears one thing; sending the right monster earns special
 * stones for the puzzle. A won puzzle turns the room for good.
 */
import { doneSteps } from './herrichten';

/** What people fear, and which monsters are good at it. */
export const ANGST = {
  laerm:    { name: 'Lautes Heulen',   icon: 'volume-high',   monster: ['gespenst', 'banshee'] },
  scherben: { name: 'Gepolter',        icon: 'glass-fragile', monster: ['poltergeist', 'ritter'] },
  adel:     { name: 'Blasser Besuch',  icon: 'crown',         monster: ['graf', 'koenigin'] },
};

/** In the order they fall. rect: same grid as our house; foot: where the guest stands. `ab`: finished steps in our house. */
export const SONNE = [
  { id: 'gruft1',       raum: 'Doppelzimmer', ab: 9,  level: 6,  figur: 'tourist',  name: 'Knips-Klaus',        angst: 'laerm',    rect: [120, 1098, 520, 1392], foot: [420, 1376], sagt: 'Schön leise hier. Bei Krach bekomme ich nämlich Gänsehaut!' },
  { id: 'gruft2',       raum: 'Yogaraum',     ab: 11,  level: 8,  figur: 'sportler', name: 'Yoga-Yannick',       angst: 'scherben', rect: [530, 1098, 962, 1392], foot: [800, 1376], sagt: 'Atme ein … atme aus. Und bitte nichts fallen lassen!' },
  { id: 'mondschein',   raum: 'Wellness',     ab: 14, level: 12, figur: 'dame',     name: 'Frau von Wannenbad', angst: 'adel',     rect: [120, 796, 612, 1086],  foot: [500, 1070], sagt: 'Ein Bad ohne Grafen, die durch die Wand kommen. Herrlich!' },
  { id: 'spinnweben',   raum: 'Büro',         ab: 17, level: 14, figur: 'chef',     name: 'Direktor Tabelle',   angst: 'laerm',    rect: [622, 796, 962, 1086],  foot: [730, 1070], sagt: 'Ruhe! Ich zähle gerade unsere Gäste. Und das Geld.' },
  { id: 'bar',          raum: 'Saftbar',      ab: 20, level: 17, figur: 'tourist',  name: 'Smoothie-Sven',      angst: 'scherben', rect: [630, 1404, 962, 1738], foot: [730, 1720], sagt: 'Vorsicht mit den Gläsern, die sind neu!' },
  { id: 'turm',         raum: 'Kinderzimmer', ab: 24, level: 20, figur: 'sportler', name: 'Animateur Ali',      angst: 'adel',     rect: [674, 452, 982, 782],   foot: [740, 766],  sagt: 'Wir spielen Schloss. Aber ohne echte Könige, ja?' },
  { id: 'koenigsgruft', raum: 'Suite',        ab: 28, level: 24, figur: 'dame',     name: 'Prinzessin Rosalie', angst: 'laerm',    rect: [118, 478, 658, 782],   foot: [540, 766],  sagt: 'Ich brauche zwölf Stunden Schlaf. Ohne einen Mucks!' },
  { id: 'empfang',      raum: 'Empfang',      ab: 32, level: 30, figur: 'sonnenschein', name: 'Herr Sonnenschein', angst: 'adel', rect: [120, 1404, 622, 1738], foot: [500, 1722], sagt: 'MEIN Hotel bekommt ihr nie! Nie, nie, nie!' },
];
/** Permanent extra income per room taken over. */
export const SONNE_BONUS = 0.04;
export const genommen = (h) => SONNE.filter(z => h.sonne?.[z.id]).length;
export const sonneFaktor = (h) => 1 + genommen(h) * SONNE_BONUS;
/** The next room to haunt, or null when the hotel is ours. */
export const naechstes = (h) => SONNE.find(z => !h.sonne?.[z.id]) ?? null;
export const sonneOffen = (h) => { const z = naechstes(h); return Boolean(z && doneSteps(h.renov) >= z.ab); };
/** Special stones the monster brings along. */
export const bonusVon = (z, monster) => (ANGST[z.angst].monster.includes(monster) ? ['besenH', 'kessel', 'kugel'] : ['besenH']);
