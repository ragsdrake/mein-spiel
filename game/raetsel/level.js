/**
 * game/raetsel/level.js
 * The puzzle levels. Layouts are drawn as 7 × 8 pictures; the number of moves
 * comes from game/raetsel/zuege.js, which tools/haus/raetsel.mjs works out
 * with a test player. After the last level the harder ones come round again.
 */

import { ARTEN } from './brett';
import { ZUEGE } from './zuege';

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
  gitter:  ['.......', 'o..o..o', '.......', 'o..o..o', '.......', 'o..o..o', '.......', '.......'],
  voll:    ['.......', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', '.......'],
};

const K = 'kuerbis', G = 'geist', T = 'trank', M = 'mond', F = 'fledermaus', P = 'pilz';
/** [colours, stones to collect, { form, netz: [pattern, layers], kiste: [pattern, layers], tipp, schwer }] */
const LISTE = [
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
export const LEVELS = LISTE.length;
const REPEAT_FROM = 12;

const cells = (rows, ch) => rows.join('').split('').map(c => c === ch);

/** Level by number, counted from 0; endless. */
export function getLevel(n) {
  const k = n < LEVELS ? n : REPEAT_FROM + ((n - LEVELS) % (LEVELS - REPEAT_FROM));
  const [farben, sammeln, extra] = LISTE[k];
  const loch = cells(FORM[extra.form ?? 'voll'], '#');
  const layer = (def) => (def ? cells(MUSTER[def[0]], 'o').map((on, i) => (on && !loch[i] ? def[1] : 0)) : Array(W * H).fill(0));
  const kiste = layer(extra.kiste);
  const netz = layer(extra.netz).map((v, i) => (kiste[i] ? 0 : v));
  const ziele = Object.fromEntries(Object.entries(sammeln).filter(([, v]) => v > 0));
  const nNetz = netz.filter(Boolean).length, nKiste = kiste.filter(Boolean).length;
  if (nNetz) ziele.netz = nNetz;
  if (nKiste) ziele.kiste = nKiste;
  return { nr: n + 1, w: W, h: H, farben, loch, netz, kiste, ziele, zuege: ZUEGE[k] ?? 25, schwer: Boolean(extra.schwer), tipp: n < LEVELS ? extra.tipp : undefined };
}

export { ARTEN };
