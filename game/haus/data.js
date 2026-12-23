/**
 * game/haus/data.js
 * The dollhouses: where everything is in the house picture (pixels of the
 * 1080 × 1920 render, tools/blender/nachtruh.py and burg.py), what makes each
 * room special and how well a guest's wishes fit. Room order matches `rooms`
 * of the hotel in game/hotels.js.
 *
 * ROOMS, LOBBY, … always describe the open house: setHaus() (called by
 * haeuser.js) swaps them, and the screen is mounted afresh with it.
 */
import { getHotel } from '../hotels';

export const IMG = { w: 1080, h: 1920 };

/** What a room can offer and a guest can wish for. */
export const TRAITS = {
  dunkel:  { name: 'dunkel',         wish: 'Bitte schön dunkel!',        icon: 'lightbulb-off',        color: '#5b4a8c' },
  feucht:  { name: 'feucht',         wish: 'Gern etwas feucht!',         icon: 'water',                color: '#1f9d8f' },
  mond:    { name: 'Mondblick',      wish: 'Ich brauche Mondlicht!',     icon: 'moon-waning-crescent', color: '#2f6fd0' },
  spinnen: { name: 'Spinnen',        wish: 'Mit Spinnen, bitte!',        icon: 'spider',               color: '#b03a56' },
  still:   { name: 'ganz still',     wish: 'Bloß kein Lärm!',            icon: 'volume-off',           color: '#66707f' },
  prunk:   { name: 'königlich',      wish: 'Es darf edel sein!',         icon: 'crown',                color: '#c07a10' },
  sarg:    { name: 'mit Sarg',       wish: 'Ohne Sarg kein Schlaf!',     icon: 'coffin',               color: '#8e2436' },
  kopf:    { name: 'kopfüber',       wish: 'Ich hänge gern ab!',         icon: 'bat',                  color: '#7a3fb0' },
};

/** A room gains its 2nd and 3rd trait at these levels. */
export const TRAIT_LEVELS = [1, 3, 6];

const NACHTRUH = {
  ROOMS: [
    { id: 'gruft1',       rect: [126, 1106, 514, 1386],  door: [458, 1338], bed: [272, 1296],  clean: [330, 1372], traits: ['dunkel', 'still', 'spinnen'] },
    { id: 'gruft2',       rect: [540, 1106, 954, 1386],  door: [592, 1338], bed: [798, 1304],  clean: [660, 1376], traits: ['feucht', 'spinnen', 'dunkel'] },
    { id: 'mondschein',   rect: [126, 804, 604, 1080],   door: [544, 1056], bed: [380, 1010],  clean: [440, 1072], traits: ['mond', 'prunk', 'still'] },
    { id: 'spinnweben',   rect: [630, 804, 954, 1080],   door: [678, 1056], bed: [832, 1004],  clean: [800, 1070], traits: ['spinnen', 'dunkel', 'prunk'] },
    { id: 'turm',         rect: [682, 462, 974, 776],    door: [722, 776],  bed: [862, 706],   clean: [840, 768],  traits: ['still', 'mond', 'feucht'] },
    { id: 'koenigsgruft', rect: [126, 488, 650, 776],    door: [574, 776],  bed: [334, 704],   clean: [470, 768],  traits: ['prunk', 'still', 'mond'] },
  ],
  LOBBY: { rect: [126, 1412, 612, 1730], stairs: [246, 1650], desk: [488, 1716], deskTop: 1586, idle: [352, 1722] },
  BAR: { rect: [638, 1412, 954, 1730], door: [682, 1652], keeper: [828, 1738], counterTop: 1592, stools: [[748, 1700], [838, 1694], [912, 1704], [690, 1722]] },
  // waiting guests stand in the front garden, first in line next to the steps
  QUEUE: [[146, 1876], [294, 1890], [442, 1880], [590, 1892]],
  GATE: [-90, 1884], EXIT: [1190, 1886], VILLAIN: [838, 1892],
  // places for live-event collectibles and tips
  SPOTS: [[210, 440], [540, 440], [200, 1716], [430, 1600], [650, 1850], [960, 1850], [30, 1850], [330, 1722]],
  ATTRACTIONS: [[556, 1838], [380, 410], [930, 1625]],
  // tapping here opens the attractions: the attic and the garden
  OPS: [[150, 200, 640, 460], [640, 1740, 1080, 1920]],
  MORGEN: null,
};

/** Mirrored: guests come from the left and the steps are on the right. */
const DRACULA = {
  ROOMS: [
    { id: 'kerker',     rect: [126, 1086, 450, 1356], door: [412, 1310], bed: [244, 1284], clean: [350, 1346], traits: ['dunkel', 'still', 'sarg'] },
    { id: 'rot',        rect: [474, 1086, 954, 1356], door: [530, 1310], bed: [822, 1286], clean: [640, 1346], traits: ['sarg', 'prunk', 'dunkel'] },
    { id: 'ahnen',      rect: [126, 788, 634, 1058],  door: [577, 1036], bed: [286, 1008], clean: [470, 1050], traits: ['still', 'prunk', 'kopf'] },
    { id: 'loft',       rect: [658, 788, 954, 1058],  door: [695, 1036], bed: [854, 1004], clean: [760, 1050], traits: ['kopf', 'dunkel', 'mond'] },
    { id: 'turmgemach', rect: [126, 474, 390, 764],   door: [350, 760],  bed: [222, 710],  clean: [320, 758],  traits: ['mond', 'kopf', 'still'] },
    { id: 'suite',      rect: [422, 474, 954, 764],   door: [483, 760],  bed: [788, 710],  clean: [596, 758],  traits: ['prunk', 'sarg', 'mond'] },
  ],
  LOBBY: { rect: [486, 1390, 954, 1726], stairs: [830, 1648], desk: [614, 1720], deskTop: 1588, idle: [756, 1722] },
  BAR: { rect: [126, 1390, 462, 1726], door: [424, 1654], keeper: [250, 1734], counterTop: 1600, stools: [[182, 1704], [256, 1702], [332, 1712], [404, 1720]] },
  QUEUE: [[934, 1878], [786, 1890], [638, 1882], [490, 1892]],
  GATE: [1170, 1884], EXIT: [-110, 1886], VILLAIN: [236, 1892],
  SPOTS: [[500, 420], [800, 420], [870, 1716], [560, 1500], [420, 1850], [90, 1850], [1040, 1850], [300, 1722]],
  ATTRACTIONS: [[520, 1826], [262, 1800], [330, 350]],
  OPS: [[60, 200, 430, 460], [0, 1740, 680, 1920]],
  /** The rule of this house, in seconds: before every sunrise the curtains must be closed (sim.js). */
  MORGEN: { erste: 35, nacht: [95, 135], warnung: 18, tag: 12, coins: 20, energy: 8, speed: 1.5, sonne: 0.25 },
};

const HAEUSER = { nachtruh: NACHTRUH, dracula: DRACULA };
export const HAUS_IDS = Object.keys(HAEUSER);
/** The open house: its id and the price factor of its hotel. */
export let HAUS = 'nachtruh', PM = 1;
export let { ROOMS, LOBBY, BAR, QUEUE, GATE, EXIT, VILLAIN, SPOTS, ATTRACTIONS, OPS, MORGEN } = NACHTRUH;
export function setHaus(id) {
  HAUS = id; PM = getHotel(id).pm;
  ({ ROOMS, LOBBY, BAR, QUEUE, GATE, EXIT, VILLAIN, SPOTS, ATTRACTIONS, OPS, MORGEN } = HAEUSER[id]);
}

/** Traits a room offers at a level. */
export const traitsOf = (room, level) => ROOMS[room].traits.filter((_, i) => level >= TRAIT_LEVELS[i]);

/** 'perfekt' (every wish), 'gut' (some) or 'naja' (none). */
export function matchOf(wishes, room, level) {
  const have = traitsOf(room, level);
  const hits = wishes.filter(w => have.includes(w)).length;
  if (hits === wishes.length) return 'perfekt';
  return hits > 0 ? 'gut' : 'naja';
}

/** Recovery speed, pay factor and spook energy per fit. */
export const FIT = {
  perfekt: { speed: 1.5, pay: 1.8,   energy: 4, color: '#38c96a', icon: 'emoticon-excited', text: 'Perfekt!' },
  gut:     { speed: 1,   pay: 1.1,  energy: 2, color: '#f0b429', icon: 'emoticon-happy',   text: 'Ganz gut' },
  naja:    { speed: 0.6, pay: 0.6,  energy: 1, color: '#d0574a', icon: 'emoticon-sad',     text: 'Na ja …' },
};
/** Every perfect match in a row adds 5 % pay, up to +50 %. */
export const SERIES_STEP = 0.05;
export const SERIES_MAX = 10;
/** Tapping a rested ghost lets it show its best scare: extra pay and energy. */
export const BOO = { pay: 1.25, energy: 2, wait: 4.5 };

/** Energy for the great spook that chases the villain away. */
export const energyNeeded = (chases) => Math.min(220, 40 + chases * 24);
export const SPOOK = { incomeSeconds: 45, minCoins: 60, boostSeconds: 20 };

/** Perfect stays of one guest type until the next part of its story. */
export const STORY_AT = [1, 6, 18];
/** Every finished story brings +5 % income for good. */
export const HEALED_BONUS = 0.05;

/** Rarer guests pay more, but less steeply than in the old view. */
export const guestPay = (mult) => Math.round(Math.sqrt(mult) * 10) / 10;

/** Tempo of the dollhouse, tuned with tools/haus/tempo.mjs. */
export const HAUS_TEMPO = {
  roomPrice: 1.32, roomCost: 32, roomGrowth: 1.85, barPrice: 1.32, barUnlock: 900, barCost: 260, barGrowth: 1.95,
  deskCost: 90, deskGrowth: 2.1, attraction: [1500, 7000, 30000], attractionGrowth: 5,
  stars: [400, 3000, 16000, 110000, 700000],
  unlock: [0, 0, 320, 3200, 26000, 160000],
  staff: { cleaner: 600, reception: 1800, bar: 4500 },
};
