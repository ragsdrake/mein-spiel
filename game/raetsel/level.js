/**
 * game/raetsel/level.js
 * The puzzle levels. Layouts are drawn as 7 × 8 pictures; the number of moves
 * comes from game/raetsel/zuege.js, which tools/haus/raetsel.mjs works out
 * with a test player. After the last level the harder ones come round again.
 */

import { ARTEN } from './brett';
import { ZUEGE, ZUEGE_BURG } from './zuege';

export const W = 7, H = 8;

/** '#' = no cell */
const FORM = {
  voll:    ['.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......'],
  ecken:   ['#.....#', '.......', '.......', '.......', '.......', '.......', '.......', '#.....#'],
  taille:  ['.......', '.......', '.......', '#.....#', '#.....#', '.......', '.......', '.......'],
  sarg:    ['##...##', '#.....#', '.......', '.......', '.......', '#.....#', '#.....#', '##...##'],
  fenster: ['.......', '.......', '.......', '...#...', '...#...', '.......', '.......', '.......'],
  kelch:   ['.......', '.......', '.......', '.......', '.......', '#.....#', '##...##', '##...##'],
};
/** 'o' = covered (cobweb or crate) */
const MUSTER = {
  mitte:   ['.......', '.......', '.......', '..ooo..', '..ooo..', '.......', '.......', '.......'],
  block:   ['.......', '.......', '..ooo..', '..ooo..', '..ooo..', '..ooo..', '.......', '.......'],
  kreuz:   ['.......', '...o...', '...o...', '.ooooo.', '...o...', '...o...', '.......', '.......'],
  rand:    ['.......', 'o.....o', 'o.....o', 'o.....o', 'o.....o', 'o.....o', 'o.....o', '.......'],
  boden:   ['.......', '.......', '.......', '.......', '.......', '.......', 'ooooooo', 'ooooooo'],
  sohle:   ['.......', '.......', '.......', '.......', '.......', '.......', '.......', 'ooooooo'],
  schach:  ['.......', '.......', '.o.o.o.', 'o.o.o.o', '.o.o.o.', 'o.o.o.o', '.......', '.......'],
  treppe:  ['.......', '......o', '.....oo', '....oo.', '...oo..', '..oo...', '.oo....', 'oo.....'],
  saeulen: ['.......', '.......', '.o...o.', '.o...o.', '.o...o.', '.o...o.', '.......', '.......'],
  punkte:  ['.......', '.......', '.o...o.', '.......', '...o...', '.......', '.o...o.', '.......'],
  ecken:   ['.......', '.oo.oo.', '.o...o.', '.......', '.......', '.o...o.', '.oo.oo.', '.......'],
  paar:    ['.......', '.......', '.......', '.o...o.', '.......', '.......', '.......', '.......'],
  knolle:  ['.......', '.......', '...o...', '..ooo..', '...o...', '.......', '.......', '.......'],
  gitter:  ['.......', 'o..o..o', '.......', 'o..o..o', '.......', 'o..o..o', '.......', '.......'],
  voll:    ['.......', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', '.......'],
};

const K = 'kuerbis', G = 'geist', T = 'trank', M = 'mond', F = 'fledermaus', P = 'pilz';
/** [colours, stones to collect, { form, netz: [pattern, layers], kiste: [pattern, layers], tipp, schwer }] */
const NACHTRUH = [
  [4, { [K]: 12 }, { tipp: 'Tausche zwei Steine, sodass drei gleiche in einer Reihe liegen!' }],
  [4, { [G]: 14, [T]: 14 }, { tipp: 'Vier in einer Reihe werden zum Hexenbesen. Er fegt eine ganze Linie leer!' }],
  [4, { [M]: 14 }, { netz: ['mitte', 1], tipp: 'Weg mit den Spinnweben! Bilde Dreier auf den Feldern darunter.' }],
  [5, { [K]: 16, [F]: 16 }, { form: 'ecken', tipp: 'Fünf über Eck ergeben einen Hexenkessel. Er sprengt alles ringsum!' }],
  [5, {}, { kiste: ['sohle', 1], tipp: 'Kisten gehen auf, wenn du direkt daneben einen Dreier bildest.' }],
  [5, { [G]: 18, [M]: 18 }, { form: 'taille', tipp: 'Fünf in einer Reihe ergeben die Kristallkugel. Tausche sie mit einer Farbe!' }],
  [5, { [T]: 18 }, { netz: ['kreuz', 1] }],
  [5, { [F]: 20 }, { form: 'sarg', netz: ['mitte', 2], schwer: true }],
  [5, { [K]: 18, [T]: 18 }, { kiste: ['punkte', 1] }],
  [5, {}, { form: 'ecken', netz: ['schach', 1] }],
  [5, { [M]: 24, [G]: 24 }, { form: 'fenster' }],
  [5, { [P]: 0 }, { kiste: ['boden', 1], schwer: true }],
  [5, { [K]: 20 }, { netz: ['rand', 1], kiste: ['punkte', 1] }],
  [6, { [P]: 14, [G]: 14 }, { form: 'voll' }],
  [5, {}, { netz: ['block', 2] }],
  [5, { [T]: 22, [F]: 22 }, { form: 'kelch', kiste: ['mitte', 1] }],
  [5, { [M]: 16 }, { netz: ['treppe', 1], kiste: ['sohle', 1] }],
  [5, {}, { form: 'taille', netz: ['voll', 1], schwer: true }],
  [6, { [K]: 14, [P]: 14 }, { netz: ['saeulen', 1] }],
  [5, { [G]: 26, [T]: 26 }, { form: 'sarg' }],
  [5, {}, { kiste: ['schach', 1] }],
  [5, { [F]: 20 }, { netz: ['kreuz', 2], form: 'ecken' }],
  [5, { [M]: 20 }, { kiste: ['rand', 1], netz: ['mitte', 1] }],
  [6, { [P]: 16, [T]: 16 }, { kiste: ['gitter', 1], schwer: true }],
  [5, { [K]: 28, [G]: 28 }, { form: 'fenster' }],
  [5, {}, { kiste: ['sohle', 1], netz: ['block', 1] }],
  [5, { [T]: 18 }, { form: 'kelch', netz: ['schach', 1] }],
  [6, { [F]: 14, [M]: 14, [P]: 14 }, {}],
  [5, {}, { netz: ['voll', 1], kiste: ['punkte', 2], schwer: true }],
  [5, { [G]: 24 }, { kiste: ['saeulen', 2] }],
  [5, { [K]: 20, [F]: 20 }, { form: 'taille', netz: ['treppe', 1] }],
  [6, { [P]: 18 }, { netz: ['block', 1], form: 'ecken' }],
  [5, {}, { kiste: ['gitter', 2], netz: ['sohle', 1] }],
  [5, { [M]: 26, [T]: 26 }, { form: 'sarg', kiste: ['mitte', 1] }],
  [5, { [G]: 20 }, { netz: ['rand', 2], schwer: true }],
  [6, { [K]: 16, [G]: 16, [P]: 16 }, { form: 'kelch' }],
];
/** Which stones come first when a level has few colours: at the castle, bats and moons. */
const ARTEN_BURG = [F, M, T, G, K, P];
/** The castle brings garlic: `knob` is a pattern of bulbs that spread. */
const DRACULA = [
  [4, { [F]: 14 }, { tipp: 'Fang Irrlichter für die Burg! Fledermäuse mögen es, wenn man sie sammelt.' }],
  [4, { [M]: 12 }, { knob: 'paar', tipp: 'Igitt, Knoblauch! Bilde direkt daneben einen Dreier. Wer trödelt, dem wächst er davon.' }],
  [4, { [T]: 16, [F]: 16 }, { form: 'ecken' }],
  [5, { [M]: 14 }, { knob: 'punkte' }],
  [5, { [G]: 18 }, { netz: ['mitte', 1], form: 'fenster' }],
  [5, { [K]: 16 }, { knob: 'knolle' }],
  [5, { [F]: 22, [M]: 22 }, { form: 'sarg' }],
  [5, { [F]: 22 }, { knob: 'saeulen', schwer: true }],
  [5, { [T]: 18 }, { kiste: ['sohle', 1], netz: ['kreuz', 1] }],
  [5, { [M]: 20 }, { knob: 'punkte', form: 'ecken' }],
  [6, { [P]: 14, [F]: 14 }, { form: 'kelch' }],
  [5, {}, { netz: ['rand', 1], knob: 'knolle' }],
  [5, { [G]: 24, [T]: 24 }, { form: 'taille' }],
  [5, { [F]: 18 }, { kiste: ['boden', 1], knob: 'paar', schwer: true }],
  [5, { [M]: 26, [K]: 26 }, { form: 'fenster' }],
  [5, { [T]: 22 }, { knob: 'ecken' }],
  [6, { [P]: 16, [G]: 16 }, { knob: 'paar' }],
  [5, { [T]: 20 }, { netz: ['schach', 1], form: 'ecken' }],
  [5, {}, { kiste: ['gitter', 1], netz: ['block', 1] }],
  [5, { [F]: 24 }, { knob: 'saeulen', form: 'taille', schwer: true }],
  [5, { [K]: 24, [M]: 24 }, { kiste: ['mitte', 1], form: 'sarg' }],
  [5, {}, { netz: ['voll', 1], knob: 'paar' }],
  [6, { [P]: 18, [F]: 18 }, { knob: 'knolle' }],
  [5, { [G]: 22 }, { kiste: ['saeulen', 2] }],
  [5, { [T]: 20, [M]: 20 }, { knob: 'punkte', netz: ['sohle', 1], form: 'kelch', schwer: true }],
  [5, {}, { kiste: ['schach', 1], form: 'ecken' }],
  [6, { [F]: 16, [G]: 16, [P]: 16 }, { form: 'voll' }],
  [5, { [K]: 20 }, { knob: 'ecken', form: 'fenster' }],
];
const HAEUSER = { nachtruh: [NACHTRUH, ZUEGE], dracula: [DRACULA, ZUEGE_BURG] };
let offen = 'nachtruh';
export function setHaus(id) { offen = id; }
export const levelZahl = (haus = offen) => HAEUSER[haus][0].length;
const REPEAT_FROM = 12;
/** Level for "Knoblauch in der Küche" (a number of the castle's list). */
export const KNOBLAUCH_LEVEL = 5;

const cells = (rows, ch) => rows.join('').split('').map(c => c === ch);

/** Level by number, counted from 0; endless. Without a house: the open one. */
export function getLevel(n, haus = offen) {
  const [LISTE, zuege] = HAEUSER[haus], LEVELS = LISTE.length;
  const k = n < LEVELS ? n : REPEAT_FROM + ((n - LEVELS) % (LEVELS - REPEAT_FROM));
  const [farben, sammeln, extra] = LISTE[k];
  const loch = cells(FORM[extra.form ?? 'voll'], '#');
  const layer = (def) => (def ? cells(MUSTER[def[0]], 'o').map((on, i) => (on && !loch[i] ? def[1] : 0)) : Array(W * H).fill(0));
  const knob = extra.knob ? cells(MUSTER[extra.knob], 'o').map((on, i) => on && !loch[i]) : null;
  const kiste = layer(extra.kiste).map((v, i) => (knob?.[i] ? 1 : v));
  const netz = layer(extra.netz).map((v, i) => (kiste[i] ? 0 : v));
  const ziele = Object.fromEntries(Object.entries(sammeln).filter(([, v]) => v > 0));
  const nNetz = netz.filter(Boolean).length, nKnob = knob?.filter(Boolean).length, nKiste = kiste.filter(Boolean).length - (nKnob ?? 0);
  if (nNetz) ziele.netz = nNetz;
  if (nKiste) ziele.kiste = nKiste;
  if (nKnob) ziele.knoblauch = nKnob;
  return { nr: n + 1, w: W, h: H, farben, arten: haus === 'dracula' ? ARTEN_BURG.slice(0, farben) : undefined, loch, netz, kiste, knob, ziele, zuege: zuege[k] ?? 25, schwer: Boolean(extra.schwer), tipp: n < LEVELS ? extra.tipp : undefined };
}

export { ARTEN };
