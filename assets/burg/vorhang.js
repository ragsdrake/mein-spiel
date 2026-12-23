/** Vorhaenge je Zimmer, erzeugt von tools/blender/burg_vorhang.py. box = geschlossener Vorhang, glas = Scheibe, im Hausbild. */
export const VORHANG = {
  kerker: { src: require('./vorhang/kerker.webp'), b: require('./vorhang/kerker-b.webp'), c: require('./vorhang/kerker-c.webp'), box: [240, 1028, 410, 1307], glas: [299, 1098, 351, 1193] },
  rot: { src: require('./vorhang/rot.webp'), b: require('./vorhang/rot-b.webp'), c: require('./vorhang/rot-c.webp'), box: [550, 1017, 738, 1307], glas: [609, 1087, 679, 1216] },
  ahnen: { src: require('./vorhang/ahnen.webp'), b: require('./vorhang/ahnen-b.webp'), c: require('./vorhang/ahnen-c.webp'), box: [373, 746, 558, 1033], glas: [431, 816, 499, 945] },
  loft: { src: require('./vorhang/loft.webp'), b: require('./vorhang/loft-b.webp'), c: require('./vorhang/loft-c.webp'), box: [693, 779, 862, 1033], glas: [751, 825, 804, 920] },
  turmgemach: { src: require('./vorhang/turmgemach.webp'), b: require('./vorhang/turmgemach-b.webp'), c: require('./vorhang/turmgemach-c.webp'), box: [132, 464, 333, 759], glas: [191, 519, 274, 635] },
  suite: { src: require('./vorhang/suite.webp'), b: require('./vorhang/suite-b.webp'), c: require('./vorhang/suite-c.webp'), box: [491, 463, 684, 759], glas: [550, 526, 625, 662] },
};
export const MORGEN = { src: require('./morgen.webp'), box: [0, 0, 1080, 1740] };
export const STRAHL = require('./strahl.webp');
