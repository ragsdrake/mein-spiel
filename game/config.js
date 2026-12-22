/**
 * game/config.js
 * Generic balancing formulas and the shared floor plan (world units, y = up).
 * Every hotel uses the same floor plan; hotels differ in look, guests and a
 * price multiplier `pm` (see game/hotels.js).
 * The floor spans x 0..14 and z 0..12; the camera looks from +x/+z, so the
 * walls at x = 0 and z = 0 are the "back" walls.
 */

// ─── tempo ───────────────────────────────────────────────────────────────────
/**
 * Growth numbers behind the formulas below. The dollhouse (game/haus) pays
 * more per guest and swaps in its own set with applyTempo(); everything that
 * shows a price keeps calling the same functions.
 */
const TEMPO = {
  roomPrice: 1.45, roomCost: 30, roomGrowth: 1.75, barPrice: 1.5, barUnlock: 250, barCost: 120, barGrowth: 1.8,
  deskCost: 80, deskGrowth: 1.9, attraction: [600, 1500, 4000], attractionGrowth: 4,
};

// ─── hotel rating ────────────────────────────────────────────────────────────
/** Lifetime earnings (per hotel, before `pm`) needed for 1..5 stars. */
export const STAR_THRESHOLDS = [300, 2500, 15000, 90000, 600000];
export const GEMS_PER_STAR = 15;

export const starsFor = (earned, pm = 1) =>
  STAR_THRESHOLDS.filter(t => earned >= t * pm).length;

/** 0..1 progress towards the next star (1 when maxed). */
export function starProgress(earned, pm = 1) {
  const stars = starsFor(earned, pm);
  if (stars >= STAR_THRESHOLDS.length) return 1;
  const from = stars === 0 ? 0 : STAR_THRESHOLDS[stars - 1] * pm;
  return (earned - from) / (STAR_THRESHOLDS[stars] * pm - from);
}

// ─── rooms ───────────────────────────────────────────────────────────────────
export const ROOM_MAX_LEVEL = 10;
export const ROOM_UNLOCK_COST = [0, 60, 400, 2500, 15000, 90000, 400000, 1500000, 5000000, 16000000];
export const roomPrice       = (level, pm = 1) => Math.round(10 * pm * Math.pow(TEMPO.roomPrice, level - 1));
export const roomUpgradeCost = (index, level, pm = 1) =>
  Math.round(TEMPO.roomCost * pm * Math.pow(TEMPO.roomGrowth, level) * (1 + index * 0.8));
export const roomUnlockCost  = (index, pm = 1) => Math.round(ROOM_UNLOCK_COST[index] * pm);
export const STAY_SECONDS = 9;

// ─── bar ─────────────────────────────────────────────────────────────────────
export const BAR_MAX_LEVEL = 10;
export const drinkPrice     = (level, pm = 1) => Math.round(5 * pm * Math.pow(TEMPO.barPrice, level - 1));
export const barStools      = (level) => Math.min(4, 2 + Math.floor((level - 1) / 3));
export const barUpgradeCost = (level, pm = 1) =>
  Math.round(pm * (level === 0 ? TEMPO.barUnlock : TEMPO.barCost * Math.pow(TEMPO.barGrowth, level)));
export const DRINK_SECONDS = 3.5;
export const BAR_VISIT_CHANCE = 0.65;

// ─── reception ───────────────────────────────────────────────────────────────
export const RECEPTION_MAX_LEVEL = 10;
export const spawnInterval        = (level) => Math.max(2.2, 7 - 0.5 * (level - 1));
export const autoCheckinSeconds   = (level) => 1.6 / (1 + 0.15 * (level - 1));
export const receptionUpgradeCost = (level, pm = 1) => Math.round(TEMPO.deskCost * pm * Math.pow(TEMPO.deskGrowth, level));

// ─── staff: hire once, then level up (speed) ─────────────────────────────────
export const STAFF_ROLES = ['reception', 'cleaner', 'bar'];
export const STAFF_HIRE_COST = { reception: 150, cleaner: 500, bar: 1200 };
export const STAFF_MAX_LEVEL = 5;
export const staffUpgradeCost = (role, level, pm = 1) =>
  Math.round(STAFF_HIRE_COST[role] * pm * 2.2 * Math.pow(2.4, level - 1));
/** Speed factor of a staff member (1 at level 1). */
export const staffSpeed = (level) => 1 + 0.3 * (Math.max(1, level) - 1);
export const CLEAN_SECONDS_TAP    = 0.4;
export const CLEAN_SECONDS_STAFF  = 2;
export const SERVE_SECONDS_STAFF  = 1.2;

// ─── attractions (3 per hotel, 3 levels each) ────────────────────────────────
export const ATTRACTION_MAX_LEVEL = 3;
export const attractionCost = (slot, level, pm = 1) =>
  Math.round(pm * TEMPO.attraction[slot] * Math.pow(TEMPO.attractionGrowth, level));
/** Effect strength per level for each effect kind. */
export const ATTRACTION_EFFECT = {
  rooms: 0.25,   // +25 % room income per level
  bar:   0.3,    // +30 % drink income per level
  spawn: 0.12,   // −12 % time between guests per level
  tips:  0.08,   // +8 %-points tip chance per level
};

/**
 * Swap the tempo numbers. `t` may also hold `stars`, `unlock` and `staff`,
 * which replace the lists above in place. Returns a function that undoes it.
 */
export function applyTempo({ stars, unlock, staff, ...t }) {
  const old = { ...TEMPO, stars: [...STAR_THRESHOLDS], unlock: [...ROOM_UNLOCK_COST], staff: { ...STAFF_HIRE_COST } };
  Object.assign(TEMPO, t);
  if (stars) STAR_THRESHOLDS.splice(0, stars.length, ...stars);
  if (unlock) ROOM_UNLOCK_COST.splice(0, unlock.length, ...unlock);
  if (staff) Object.assign(STAFF_HIRE_COST, staff);
  return () => applyTempo(old);
}

// ─── tips ────────────────────────────────────────────────────────────────────
export const TIP_CHANCE = 0.12;
export const TIP_MULT = 3;
export const TIP_SECONDS = 4.5;

// ─── boost, gems & offline ───────────────────────────────────────────────────
export const BOOST_COST_GEMS = 10;
export const BOOST_SECONDS   = 5 * 60;
export const AD_BOOST_SECONDS     = 4 * 60;
export const AD_BOOST_CAP_SECONDS = 4 * 3600;
export const INSTANT_COST_GEMS = 20;
export const INSTANT_SECONDS   = 3600;
export const OFFLINE_CAP_SECONDS = 8 * 3600;
export const OFFLINE_MIN_SECONDS = 60;
/** Hotels you are not looking at earn this share of their estimate. */
export const PASSIVE_SHARE = 0.5;

// ─── movement ────────────────────────────────────────────────────────────────
export const GHOST_SPEED  = 2.6;
export const ZOMBIE_SPEED = 1.8;
export const MAX_QUEUE    = 4;

// ─── night clock: 1 real second = 1 in-game minute, night = 20:00 → 06:00 ────
export const NIGHT_START_MIN  = 20 * 60;
export const NIGHT_LENGTH_MIN = 10 * 60;

// ─── floor plan ──────────────────────────────────────────────────────────────
/**
 * Room layouts in room-local coordinates (x across the room, −z = back wall,
 * the front wall with the door at z = `front`). Beds lie along their local x
 * with the pillow at −x; `bedRot` turns them. Furniture is placed by the
 * scene (components/scene/Hotel.js) per layout.
 */
export const ROOM_LAYOUTS = [
  { doorX:  0.8,  bed: [-0.35, -0.9],  bedRot: 0,            clean: [0.3, 0.15] },
  { doorX: -0.8,  bed: [0.35, -0.9],   bedRot: Math.PI,      clean: [-0.3, 0.15] },
  { doorX:  0.75, bed: [-0.85, -0.35], bedRot: -Math.PI / 2, clean: [0, 0.4] },
  { doorX: -0.1,  bed: [0.8, -0.3],    bedRot: -Math.PI / 2, clean: [-0.3, -0.1] },
];

/** room-local → world for a room centred at `c` turned by `rot` */
const toWorld = ([cx, cz], rot, [x, z]) => [
  cx + x * Math.cos(rot) + z * Math.sin(rot),
  cz - x * Math.sin(rot) + z * Math.cos(rot),
];

function room(side, center, rot, layout, front, corridor) {
  const L = ROOM_LAYOUTS[layout];
  return {
    side,                                             // 'back' | 'left' | 'right' (wing)
    center,                                           // room middle (for markers)
    rot,
    layout,
    front,                                            // local z of the front wall
    door:     toWorld(center, rot, [L.doorX, corridor]),   // corridor spot in front of the door
    entry:    toWorld(center, rot, [L.doorX, front - 0.55]), // just inside the door
    bed:      toWorld(center, rot, L.bed),            // where the guest sleeps
    bedFacing: rot + L.bedRot + Math.PI / 2,
    clean:    toWorld(center, rot, L.clean),          // where the cleaner mops
  };
}

/**
 * Guest rooms along the back wall (z = 0) and the left wall (x = 0); rooms 7+
 * sit in the east wing that bigger hotels add (x 14…20, see WING).
 * A hotel uses as many rooms as it has room names (game/hotels.js).
 */
export const ROOMS = [
  room('back',  [2, 1.5],    0,            0, 1.6, 2.4),
  room('back',  [5, 1.5],    0,            2, 1.6, 2.4),
  room('back',  [8, 1.5],    0,            1, 1.6, 2.4),
  room('back',  [11, 1.5],   0,            3, 1.6, 2.4),
  room('left',  [1.6, 5.2],  Math.PI / 2,  3, 1.5, 2.3),
  room('left',  [1.6, 8.2],  Math.PI / 2,  2, 1.5, 2.3),
  room('back',  [15.5, 1.5], 0,            1, 1.6, 2.4),
  room('back',  [18.5, 1.5], 0,            0, 1.6, 2.4),
  room('right', [18.4, 6.0], -Math.PI / 2, 2, 1.6, 2.3),
  room('right', [18.4, 9.0], -Math.PI / 2, 1, 1.6, 2.3),
];

/** East wing of the bigger hotels: x range and depth by room count. */
export const WING = { x0: 14, x1: 20, hallX: 16.1 };
export const wingDepth = (roomCount) => (roomCount > 8 ? 10.5 : roomCount > 6 ? 4.8 : 0);

export const P = {
  spawn:       [12.6, 17.1],
  door:        [12.6, 12.2],
  queue:       [[11, 9.8], [11.6, 10.7], [12.2, 11.5], [12.6, 12.6]],
  afterDesk:   [11.6, 8.2],
  corridorE:   [11.6, 3.9],
  corridorW:   [3.9, 3.9],
  stools:      [[8.6, 6.2], [7.4, 6.2], [6.2, 6.2], [5, 6.2]],
  exit:        [13.4, 17.1],
  reception:   [9.2, 9.6],
  bar:         [6.8, 4.5],
  cleanerIdle: [2.9, 10.2],
};

/** Front-garden spots where the three attractions of a hotel appear. */
export const ATTRACTION_SPOTS = [[1.5, 14.7], [5.3, 14.7], [9.1, 14.7]];
export const attractionSpots = () => ATTRACTION_SPOTS;

/**
 * The hotel stands on a toy-like diorama base: building, a narrow strip of
 * garden around it, a front garden and a short street. Nothing beyond it.
 */
export const STREET = { walk: 16.6, road: 17.6, far: 20.0 };
export const diorama = (roomCount) => ({
  x0: -2.4, x1: wingDepth(roomCount) > 0 ? 22.6 : 16.6, z0: -2.4, z1: 20.4,
});
