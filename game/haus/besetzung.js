/** Who plays in which shot of the opening films (components/haus/Film.js draws them, Akteure.js explains the fields). */

const froh = [[0, 'froh']], muede = [[0, 'muede']];
const TEAM = [
  { f: 'knochenbert', ort: [488, 2020], schnitt: 1890, art: 'winkt' },
  { f: 'kathi', ort: [828, 2042], schnitt: 1896 },
];
/** Nachtruh in its best days: nobody goes to bed before sunrise. */
const FEST = [
  ...TEAM,
  { f: 'gespenst', posen: [[0, 'froh'], [1.4, 'buh'], [3.2, 'froh'], [6.4, 'buh']], art: 'schwebt', ort: [230, 1990], nach: [340, 1930], ab: 0.4, dauer: 3 },
  { f: 'graf', posen: [[0, 'muede'], [3.6, 'buh'], [5.2, 'froh']], ort: [712, 2016], links: true },
  { f: 'poltergeist', posen: froh, art: 'springt', ort: [270, 1604] },
  { f: 'banshee', posen: [[0, 'froh'], [2.4, 'buh'], [4.2, 'froh']], art: 'schwebt', ort: [690, 1640], nach: [840, 1590], ab: 1, dauer: 4 },
  { f: 'koenigin', posen: froh, ort: [390, 1322], art: 'winkt' },
  { f: 'ritter', posen: [[0, 'froh'], [5.6, 'buh']], ort: [810, 1366], art: 'springt' },
  { f: 'gespenst', posen: froh, art: 'schwebt', ort: [190, 1050], nach: [390, 1040], ab: 2.5, dauer: 5 },
  { f: 'banshee', posen: froh, ort: [812, 1000], art: 'schwebt', g: 0.92 },
  { f: 'graf', posen: [[0, 'froh'], [7, 'buh']], ort: [330, 704], art: 'winkt' },
  { f: 'poltergeist', posen: froh, ort: [852, 708], art: 'springt' },
];
const EINZUG = [
  { f: 'ritter', posen: muede, art: 'geht', ort: [1180, 2196], nach: [560, 2190], ab: 0.2, dauer: 4.6, links: true },
  { f: 'gespenst', posen: [[0, 'muede'], [4.6, 'froh']], art: 'schwebt', ort: [1010, 2180], nach: [300, 2176], ab: 0, dauer: 5 },
  { f: 'graf', posen: muede, art: 'geht', ort: [1420, 2196], nach: [780, 2196], ab: 0.4, dauer: 5.4, links: true },
];
const MENSCHEN = [
  { f: 'tourist', ort: [420, 1380], art: 'winkt' },
  { f: 'sportler', ort: [790, 1376], art: 'springt' },
  { f: 'dame', ort: [500, 1070], art: 'winkt' },
  { f: 'chef', ort: [730, 1070] },
  { f: 'sportler', ort: [740, 766], art: 'springt' },
  { f: 'dame', ort: [540, 766] },
  { f: 'tourist', art: 'geht', ort: [1190, 1890], nach: [430, 1880], ab: 0.5, dauer: 7, links: true },
  { f: 'sportler', art: 'rennt', ort: [-120, 1896], nach: [1200, 1896], ab: 2, dauer: 5.5 },
];
const FLUCHT_HAUS = [
  { f: 'gespenst', posen: muede, art: 'schwebt', ort: [470, 1960], nach: [-190, 1930], ab: 0.3, dauer: 4 },
  { f: 'graf', posen: muede, art: 'geht', ort: [720, 2026], nach: [-60, 2026], ab: 0.9, dauer: 4.4, links: true },
  { f: 'ritter', posen: muede, art: 'schwebt', ort: [560, 1330], nach: [-160, 1300], ab: 0.6, dauer: 4.4 },
];
const fledermaeuse = (x, y, ab, weit, dauer, n = 5) => Array.from({ length: n }, (_, i) => ({
  art: 'fliegt', f: 'schwarm', ort: [x + (i * 53) % 130, y + (i * 71) % 170], nach: [x + weit + ((i * 97) % 300 - 150), y - 260 - (i * 83) % 340], ab: ab + i * 0.22, dauer, g: 0.42 + 0.06 * (i % 3), links: weit < 0, da: ab + i * 0.22 + 0.01,
}));
const STURM = [
  ...fledermaeuse(420, 560, 0.5, 700, 3.4, 6),
  { f: 'gespenst', posen: [[0, 'buh']], art: 'schwebt', ort: [380, 640], nach: [1240, 380], ab: 0.4, dauer: 2.6 },
  { f: 'poltergeist', posen: [[0, 'buh']], art: 'rennt', ort: [560, 1350], nach: [1240, 1350], ab: 0.9, dauer: 2.4 },
  { f: 'knochenbert', art: 'zittert', ort: [560, 712] },
];
const NEUANFANG = [
  { f: 'knochenbert', art: 'winkt', ort: [230, 1650] },
  { f: 'gespenst', posen: [[0, 'muede'], [2.2, 'froh']], art: 'schwebt', ort: [1180, 1560], nach: [560, 1630], ab: 0, dauer: 3 },
];

const BURGFEST = [
  { f: 'igor', ort: [614, 2024], schnitt: 1892, art: 'winkt' },
  { f: 'vlad', ort: [250, 2038], schnitt: 1904 },
  { f: 'dracula', posen: [[0, 'froh'], [3.4, 'buh'], [5.4, 'froh']], ort: [770, 712], art: 'winkt' },
  { f: 'werwolf', posen: [[0, 'froh'], [5, 'buh'], [7.4, 'froh']], ort: [240, 712], art: 'springt' },
  { f: 'graefin', posen: froh, ort: [270, 1008], art: 'winkt' },
  { f: 'lehrling', posen: froh, ort: [800, 992], art: 'springt' },
  { f: 'nosferatu', posen: [[0, 'froh'], [4.2, 'buh']], ort: [400, 1350] },
  { f: 'fledermaus', posen: froh, ort: [820, 1330], art: 'schwebt' },
  { f: 'nosferatu', posen: froh, ort: [250, 1592] },
  { f: 'graefin', posen: froh, art: 'geht', ort: [560, 1652], nach: [820, 1652], ab: 1, dauer: 5 },
  { f: 'lehrling', posen: froh, art: 'geht', ort: [-80, 2194], nach: [500, 2190], ab: 0.5, dauer: 6 },
  ...fledermaeuse(180, 330, 0.8, 760, 5, 5),
];
const ERWACHT = [
  { f: 'dracula', posen: [[0, 'schlaf'], [4.1, 'buh'], [6, 'muede']], ort: [780, 712] },
  { f: 'graefin', posen: [[0, 'schlaf'], [4.3, 'buh'], [6.2, 'muede']], ort: [264, 1006] },
  { f: 'lehrling', posen: [[0, 'schlaf'], [4, 'buh'], [5.8, 'muede']], ort: [810, 988] },
  { f: 'nosferatu', posen: [[0, 'schlaf'], [4.4, 'buh'], [6.1, 'muede']], ort: [288, 1312] },
  { f: 'werwolf', posen: [[0, 'schlaf'], [4.2, 'buh'], [6, 'muede']], ort: [824, 1590] },
  { f: 'fledermaus', posen: [[0, 'froh'], [4, 'buh']], art: 'schwebt', ort: [820, 1330], nach: [700, 1300], ab: 4, dauer: 2 },
];
const FLUCHT_BURG = [
  { f: 'graefin', posen: muede, art: 'rennt', ort: [760, 2034], nach: [-200, 2034], ab: 0.4, dauer: 3.4, links: true },
  { f: 'lehrling', posen: [[0, 'buh']], art: 'rennt', ort: [940, 2034], nach: [-160, 2034], ab: 0.9, dauer: 3.2, links: true },
  { f: 'werwolf', posen: muede, art: 'rennt', ort: [760, 1350], nach: [-200, 1350], ab: 1.3, dauer: 3.8, links: true },
  { f: 'igor', art: 'steht', ort: [560, 1652], da: 4.6 },
  ...fledermaeuse(300, 520, 0.4, 620, 3.6, 7),
];
const BURG_NEU = [
  { f: 'igor', art: 'winkt', ort: [560, 1652] },
  { f: 'fledermaus', posen: [[0, 'muede'], [2.4, 'froh']], art: 'schwebt', ort: [-120, 1560], nach: [270, 1600], ab: 0, dauer: 3 },
];

export const BESETZUNG = {
  auftakt: [...FEST, ...EINZUG], fest: FEST, menschen: MENSCHEN, abschied: FLUCHT_HAUS, sturm: STURM, neuanfang: NEUANFANG,
  zimmer: [{ f: 'gespenst', posen: [[0, 'muede'], [4.4, 'schlaf']], art: 'schwebt', ort: [980, 1240], nach: [390, 1150], ab: 0.6, dauer: 3.2, g: 1.9 }],
  bote: fledermaeuse(-160, 900, 0.2, 1500, 3.2, 3).map(a => ({ ...a, g: 0.9 })),
  burgfest: BURGFEST, erwacht: ERWACHT, burgflucht: FLUCHT_BURG, burgneu: BURG_NEU,
};
