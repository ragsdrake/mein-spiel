/**
 * game/haus/data.js
 * The dollhouses: where everything is in the house picture (pixels of the
 * 1080 × 2224 render, tools/blender/nachtruh.py and burg.py), what makes each
 * room special and how well a guest's wishes fit. Room order matches `rooms`
 * of the hotel in game/hotels.js.
 *
 * ROOMS, LOBBY, … always describe the open house: setHaus() (called by
 * haeuser.js) swaps them, and the screen is mounted afresh with it.
 */
import { getHotel } from '../hotels';

export const IMG = { w: 1080, h: 2224 };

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
    { id: 'gruft1',       rect: [126, 1410, 514, 1690],  door: [458, 1642], bed: [272, 1600],  clean: [330, 1676], traits: ['dunkel', 'still', 'spinnen'] },
    { id: 'gruft2',       rect: [540, 1410, 954, 1690],  door: [592, 1642], bed: [798, 1608],  clean: [660, 1680], traits: ['feucht', 'spinnen', 'dunkel'] },
    { id: 'mondschein',   rect: [126, 1108, 604, 1384],   door: [544, 1360], bed: [380, 1314],  clean: [440, 1376], traits: ['mond', 'prunk', 'still'] },
    { id: 'spinnweben',   rect: [630, 1108, 954, 1384],   door: [678, 1360], bed: [832, 1308],  clean: [800, 1374], traits: ['spinnen', 'dunkel', 'prunk'] },
    { id: 'turm',         rect: [682, 462, 974, 776],    door: [722, 776],  bed: [862, 706],   clean: [840, 768],  traits: ['still', 'mond', 'feucht'] },
    { id: 'koenigsgruft', rect: [126, 488, 650, 776],    door: [574, 776],  bed: [334, 704],   clean: [470, 768],  traits: ['prunk', 'still', 'mond'] },
    { id: 'bibliothek',   rect: [126, 804, 476, 1080],   door: [430, 1056], bed: [270, 1008],  clean: [352, 1072], traits: ['still', 'spinnen', 'dunkel'] },
    { id: 'nebelbad',     rect: [500, 804, 954, 1080],   door: [558, 1056], bed: [808, 1006],  clean: [640, 1072], traits: ['feucht', 'mond', 'prunk'] },
  ],
  LOBBY: { rect: [126, 1716, 612, 2034], stairs: [246, 1954], desk: [488, 2020], deskTop: 1890, idle: [352, 2026] },
  BAR: { rect: [638, 1716, 954, 2034], door: [682, 1956], keeper: [828, 2042], counterTop: 1896, stools: [[748, 2004], [838, 1998], [912, 2008], [690, 2026]] },
  // waiting guests stand in the front garden, first in line next to the steps
  QUEUE: [[146, 2180], [294, 2194], [442, 2184], [590, 2196]],
  GATE: [-90, 2188], EXIT: [1190, 2190], VILLAIN: [838, 2196],
  // places for live-event collectibles and tips
  // rechts unten frei lassen, dort liegt der Raetsel-Knopf
  SPOTS: [[210, 440], [540, 440], [200, 2020], [430, 1904], [560, 2154], [740, 2140], [30, 2154], [330, 2026]],
  ATTRACTIONS: [[556, 2142], [380, 410], [930, 1929]],
  // tapping here opens the attractions: the attic and the garden
  OPS: [[150, 200, 640, 460], [640, 2044, 1080, 2224]],
  MORGEN: null,
};

/** Mirrored: guests come from the left and the steps are on the right. */
const DRACULA = {
  ROOMS: [
    { id: 'kerker',     rect: [126, 1390, 450, 1660], door: [412, 1614], bed: [244, 1588], clean: [350, 1650], traits: ['dunkel', 'still', 'sarg'] },
    { id: 'rot',        rect: [474, 1390, 954, 1660], door: [530, 1614], bed: [822, 1590], clean: [640, 1650], traits: ['sarg', 'prunk', 'dunkel'] },
    { id: 'ahnen',      rect: [126, 1092, 634, 1362],  door: [577, 1340], bed: [286, 1312], clean: [470, 1354], traits: ['still', 'prunk', 'kopf'] },
    { id: 'loft',       rect: [658, 1092, 954, 1362],  door: [695, 1340], bed: [854, 1308], clean: [760, 1354], traits: ['kopf', 'dunkel', 'mond'] },
    { id: 'turmgemach', rect: [126, 474, 390, 764],   door: [350, 760],  bed: [222, 710],  clean: [320, 758],  traits: ['mond', 'kopf', 'still'] },
    { id: 'suite',      rect: [422, 474, 954, 764],   door: [483, 760],  bed: [788, 710],  clean: [596, 758],  traits: ['prunk', 'sarg', 'mond'] },
    { id: 'blutmond',   rect: [126, 788, 530, 1058],  door: [488, 1036], bed: [262, 1006], clean: [420, 1050], traits: ['mond', 'dunkel', 'kopf'] },
    { id: 'nachtfluegel', rect: [554, 788, 954, 1058], door: [593, 1036], bed: [812, 986], clean: [650, 1050], traits: ['prunk', 'sarg', 'still'] },
  ],
  LOBBY: { rect: [486, 1694, 954, 2030], stairs: [830, 1952], desk: [614, 2024], deskTop: 1892, idle: [756, 2026] },
  BAR: { rect: [126, 1694, 462, 2030], door: [424, 1958], keeper: [250, 2038], counterTop: 1904, stools: [[182, 2008], [256, 2006], [332, 2016], [404, 2024]] },
  QUEUE: [[934, 2182], [786, 2194], [638, 2186], [490, 2196]],
  GATE: [1170, 2188], EXIT: [-110, 2190], VILLAIN: [236, 2196],
  SPOTS: [[500, 420], [800, 420], [700, 2030], [560, 1804], [420, 2154], [90, 2154], [740, 2154], [300, 2026]],
  ATTRACTIONS: [[520, 2130], [262, 2104], [330, 350]],
  OPS: [[60, 200, 430, 460], [0, 2044, 680, 2224]],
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
