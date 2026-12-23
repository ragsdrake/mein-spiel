/** Vorhaenge je Zimmer, erzeugt von tools/blender/burg_vorhang.py. box = geschlossener Vorhang, glas = Scheibe, im Hausbild. */
export const VORHANG = {
  kerker: { src: require('./vorhang/kerker.webp'), b: require('./vorhang/kerker-b.webp'), c: require('./vorhang/kerker-c.webp'), box: [240, 1327, 410, 1605], glas: [299, 1397, 351, 1492] },
  rot: { src: require('./vorhang/rot.webp'), b: require('./vorhang/rot-b.webp'), c: require('./vorhang/rot-c.webp'), box: [550, 1315, 738, 1605], glas: [609, 1386, 679, 1515] },
  ahnen: { src: require('./vorhang/ahnen.webp'), b: require('./vorhang/ahnen-b.webp'), c: require('./vorhang/ahnen-c.webp'), box: [373, 1044, 558, 1331], glas: [431, 1114, 499, 1243] },
  loft: { src: require('./vorhang/loft.webp'), b: require('./vorhang/loft-b.webp'), c: require('./vorhang/loft-c.webp'), box: [693, 1053, 862, 1320], glas: [751, 1123, 804, 1218] },
  turmgemach: { src: require('./vorhang/turmgemach.webp'), b: require('./vorhang/turmgemach-b.webp'), c: require('./vorhang/turmgemach-c.webp'), box: [132, 467, 333, 768], glas: [191, 537, 274, 653] },
  suite: { src: require('./vorhang/suite.webp'), b: require('./vorhang/suite-b.webp'), c: require('./vorhang/suite-c.webp'), box: [491, 474, 684, 769], glas: [550, 544, 625, 680] },
  blutmond: { src: require('./vorhang/blutmond.webp'), b: require('./vorhang/blutmond-b.webp'), c: require('./vorhang/blutmond-c.webp'), box: [301, 778, 498, 1058], glas: [360, 838, 439, 967] },
  nachtfluegel: { src: require('./vorhang/nachtfluegel.webp'), b: require('./vorhang/nachtfluegel-b.webp'), c: require('./vorhang/nachtfluegel-c.webp'), box: [595, 779, 770, 1058], glas: [654, 840, 711, 963] },
};
export const MORGEN = { src: require('./morgen.webp'), box: [0, 0, 1080, 2044] };
export const STRAHL = require('./strahl.webp');
