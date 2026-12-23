/**
 * game/haus/sim.js
 * The heart of the dollhouse version: exhausted monsters wait in the garden
 * with a wish, the player drags each one into a room that fits, they rest
 * until their spook is back, show it with a tap, pay and leave.
 *
 * Works in picture pixels (game/haus/data.js) and knows nothing about the
 * screen: components/haus reads positions from `haus` every frame and the
 * structure (who is there, which bubble) from the small `useHaus` store.
 * Money, levels, stars, quests and events stay in game/store.js.
 */

import { create } from 'zustand';
import {
  BAR_VISIT_CHANCE, CLEAN_SECONDS_STAFF, DRINK_SECONDS, MAX_QUEUE, NIGHT_LENGTH_MIN, NIGHT_START_MIN,
  ROOM_MAX_LEVEL, SERVE_SECONDS_STAFF, STAY_SECONDS, TIP_MULT, barStools, drinkPrice, roomPrice,
  roomUpgradeCost, spawnInterval, staffSpeed, starsFor,
} from '../config';
import { ITEM_POINTS, PAY_POINTS, currentEvent } from '../events';
import { getGuestDef, getHotel } from '../hotels';
import { useSim } from '../sim';
import useHotel from '../store';
import {
  BAR, BOO, EXIT, FIT, GATE, HAUS, HEALED_BONUS, LOBBY, MORGEN, OPS, QUEUE, ROOMS, SERIES_MAX, SERIES_STEP, SPOOK, SPOTS, STORY_AT, VILLAIN,
  energyNeeded, guestPay, matchOf, traitsOf,
} from './data';
import { PRUEFER, SUCHE_GUT, auftragDone, describe, hidingPlace, warmth } from './auftraege';
import { BED, ROOM_AREA, START, comfortOf, doneSteps, levelCap, stepsOf } from './herrichten';
import { beiWechsel } from './haeuser';
import { kapitelFertig } from './kapitel';
import { laut } from './klang';
import { sonneFaktor } from './sonnenhotel';
import { SCHURKE, VILLAIN_LINES } from './stories';

const WALK = 300;          // picture pixels per second
/** Mishaps: seconds until the first, between two, and until one settles by itself. */
export const UNFALL = { erster: 70, pause: [170, 250], dauer: 60, dieb: 24, tipps: 3, schwarm: 6 };
/** What goes wrong in which house, in turn. */
const UNFAELLE = { nachtruh: ['rohr', 'dieb', 'licht', 'polter'], dracula: ['schwarm', 'dieb', 'knoblauch', 'licht'] };
const TIP_LIFE = 8;
const CLEAN_TAP = 0.45;

export const useHaus = create(() => ({
  guests: [], rooms: ROOMS.map(() => ({ dirty: false, taken: false })), items: [], floats: [],
  drag: null, selected: null, series: 0, villain: null, spook: 0, story: null, hint: null, cleaner: null, mission: null, unfall: null, tag: null,
}));

const fresh = () => ({
  time: 0, nextId: 1, spawned: 0, spawnTimer: 0.2, itemTimer: 25, clock: 0,
  guests: new Map(), queue: [], occ: ROOMS.map(() => null), dirty: ROOMS.map(() => false), clean: ROOMS.map(() => 0),
  stools: BAR.stools.map(() => null), items: [], floats: [],
  cleaner: { x: LOBBY.idle[0], y: LOBBY.idle[1], alpha: 1, path: [], task: null, timer: 0, working: false },
  villain: null, series: 0, drag: null, selected: null, spook: 0, idle: 0, mission: null, changed: true,
  unfall: null, unfallTimer: UNFALL.erster, unfallNr: 0,
  tag: MORGEN && { phase: 'nacht', t: MORGEN.erste, zu: ROOMS.map(() => false), au: ROOMS.map(() => false) },
});
export const haus = fresh();

export function resetHaus() {
  Object.assign(haus, fresh());
  useHaus.setState({ story: null, hint: null });
  sync();
}

// ─── helpers ─────────────────────────────────────────────────────────────────
const touch = () => { haus.changed = true; };
const inRect = ([x0, y0, x1, y1], x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const store = () => useHotel.getState();
const hotelState = () => store().hotels[HAUS];
const def = () => getHotel(HAUS);

function sync() {
  haus.changed = false;
  useHaus.setState({
    guests: [...haus.guests.values()].map(g => ({
      id: g.id, type: g.type, pose: g.pose, wishes: g.wishes, state: g.state, bubble: g.bubble, fit: g.fit, vip: g.vip,
    })),
    rooms: ROOMS.map((_, i) => ({ dirty: haus.dirty[i], taken: Boolean(haus.occ[i]) })),
    items: haus.items.map(({ id, kind, x, y, icon }) => ({ id, kind, x, y, icon })),
    floats: haus.floats.map(({ id, kind, text, x, y }) => ({ id, kind, text, x, y })),
    drag: haus.drag?.id ?? null, selected: haus.selected, series: haus.series, spook: haus.spook > 0,
    villain: haus.villain && { state: haus.villain.state, line: haus.villain.line },
    mission: haus.mission && { art: haus.mission.art, uid: haus.mission.uid, taps: haus.mission.taps, left: Math.ceil(haus.mission.left ?? 0) },
    unfall: haus.unfall && { art: haus.unfall.art, room: haus.unfall.room, taps: haus.unfall.taps, left: Math.ceil(haus.unfall.left), tiere: haus.unfall.tiere?.map(b => b.id) },
    tag: haus.tag && { phase: haus.tag.phase, left: Math.ceil(haus.tag.t), zu: [...haus.tag.zu], offen: offeneVorhaenge().length },
    cleaner: hotelState().staff.cleaner ? { working: haus.cleaner.working } : null,
  });
  useSim.setState({ guestIds: [...haus.guests.keys()] });
}

function float(x, y, text, kind) {
  haus.floats.push({ id: haus.nextId++, x, y, text, kind, t: 0 });
  touch();
}

export function learn(key) {
  if (!store().haus.learned[key]) store().hausPatch(h => ({ learned: { ...h.learned, [key]: true } }));
  haus.idle = 0;
}

/** Follow [x, y] points; [x, y, true] means: through a door (fade out and in). */
function follow(e, dt, speed = WALK) {
  const next = e.path[0];
  if (!next) { e.alpha = Math.min(1, e.alpha + dt * 5); return true; }
  if (next[2]) {
    e.alpha -= dt * 5;
    if (e.alpha <= 0) { e.alpha = 0; e.x = next[0]; e.y = next[1]; e.path.shift(); }
    return false;
  }
  e.alpha = Math.min(1, e.alpha + dt * 5);
  const dx = next[0] - e.x, dy = next[1] - e.y, d = Math.hypot(dx, dy), go = speed * dt;
  if (Math.abs(dx) > 1) e.dir = Math.sign(dx);
  if (d <= go) { e.x = next[0]; e.y = next[1]; e.path.shift(); } else { e.x += (dx / d) * go; e.y += (dy / d) * go; }
  return e.path.length === 0;
}

const healed = () => Object.values(store().haus.met).filter(n => n >= STORY_AT[2]).length;
const incomeFactor = () => (1 + healed() * HEALED_BONUS) * sonneFaktor(store().haus);

function pay(g, amount, x, y) {
  const s = store();
  const gain = s.earn(amount * guestPay(getGuestDef(def(), g.type).mult) * incomeFactor(), HAUS);
  s.eventAdd(PAY_POINTS);
  float(x, y, gain, 'coin');
  laut('muenzen', { volume: 0.35, rate: 0.95 + Math.random() * 0.15 });
  useSim.setState({ lastGain: { amount: gain, at: Date.now(), id: haus.nextId } });
  return gain;
}

function addEnergy(n) {
  const h = store().haus;
  store().hausPatch({ energy: Math.min(energyNeeded(h.chases), h.energy + n) });
}
export const spookReady = () => { const h = store().haus; return h.energy >= energyNeeded(h.chases); };

// ─── arriving guests ─────────────────────────────────────────────────────────
function pickType(hs) {
  const pool = def().guests.filter(t => t.star <= starsFor(hs.totalEarned, def().pm));
  // regulars whose story is not finished yet come more often
  const w = pool.map((t, i) => (i + 1) * ((store().haus.met[t.id] ?? 0) < STORY_AT[2] ? 2 : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i].id; }
  return pool[pool.length - 1].id;
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function pickWishes(hs) {
  // the first two guests teach the rule: one clear answer each
  if (!store().haus.learned.ziehen && haus.spawned < 2) return [ROOMS[hs.rooms[1] > 0 ? haus.spawned : 0].traits[0]];
  const open = ROOMS.map((_, i) => i).filter(i => hs.rooms[i] > 0);
  const locked = hs.rooms.findIndex((l, i) => l === 0 && stepsOf(store().haus.renov, ROOM_AREA[i]) === BED - 1);
  // now and then somebody asks for what the next room would offer
  if (locked > 0 && Math.random() < 0.16) return [ROOMS[locked].traits[0]];
  const rich = open.filter(i => traitsOf(i, hs.rooms[i]).length > 1);
  if (rich.length && Math.random() < 0.15 + 0.09 * open.length) {
    const i = pick(rich);
    const have = traitsOf(i, hs.rooms[i]);
    const a = pick(have);
    return [a, pick(have.filter(x => x !== a))];
  }
  const i = pick(open);
  return [pick(traitsOf(i, hs.rooms[i]))];
}

function spawn(hs) {
  if (haus.queue.length >= MAX_QUEUE) return;
  const id = haus.nextId++;
  haus.guests.set(id, {
    id, type: pickType(hs), wishes: pickWishes(hs), pose: 'muede', state: 'kommt', bubble: null, fit: null,
    x: EXIT[0], y: EXIT[1], alpha: 1, dir: -1, path: [], progress: 0, timer: 0, waited: 0, room: null, stool: null,
    series: 0, booed: false, phase: Math.random() * 6,
  });
  haus.spawned++;
  laut('glocke', { volume: 0.22, rate: 1.1 });
  haus.queue.push(id);
  lineUp();
}

function lineUp() {
  haus.queue.forEach((id, i) => {
    const g = haus.guests.get(id);
    if (haus.drag?.id !== id) g.path = [QUEUE[i]];
    g.slot = i;
  });
  touch();
}

// ─── rooms ───────────────────────────────────────────────────────────────────
const gesperrt = (i) => haus.unfall?.room === i && haus.unfall.art !== 'dieb';
export const roomFree = (i) => hotelState().rooms[i] > 0 && !haus.occ[i] && !haus.dirty[i] && !gesperrt(i);

/** Bring a waiting guest into a room. `by` is 'player' or 'staff'. */
export function assign(id, room, by = 'player') {
  const g = haus.guests.get(id);
  if (!g || !haus.queue.includes(id) || !roomFree(room)) return false;
  const level = hotelState().rooms[room];
  haus.queue = haus.queue.filter(q => q !== id);
  haus.occ[room] = id;
  g.room = room;
  g.fit = matchOf(g.wishes, room, level);
  if (by === 'player') {
    if (g.fit === 'perfekt') haus.series = Math.min(SERIES_MAX, haus.series + 1);
    else if (g.fit === 'naja') haus.series = 0;
    g.series = haus.series;
    if (haus.series > store().haus.bestSeries) store().hausPatch({ bestSeries: haus.series });
    const [x, y] = ROOMS[room].bed;
    float(x, y - 190, haus.series > 1 && g.fit === 'perfekt' ? `Perfekt! ×${haus.series}` : FIT[g.fit].text, g.fit);
    g.path = [];
    g.from = [g.x, g.y];
    g.timer = 0;
    g.state = 'faellt';
    laut('landen', { volume: 0.7, rate: g.fit === 'perfekt' ? 1.25 : g.fit === 'gut' ? 1 : 0.75 });
    haus.assigned = (haus.assigned ?? 0) + 1;
    if (haus.assigned >= 2) learn('ziehen');
    haus.idle = 0;
  } else {
    g.state = 'geht';
    const door = ROOMS[room].door;
    g.path = [[LOBBY.stairs[0], QUEUE[0][1] - 90], LOBBY.stairs, [door[0], door[1], true], ROOMS[room].bed];
  }
  if (g.vip) inspected(g);
  store().stat('checkins');
  if (haus.selected === id) haus.selected = null;
  lineUp();
  return true;
}

function boo(g, byPlayer) {
  if (g.state !== 'bereit') return false;
  const hs = hotelState();
  const s = store();
  g.booed = byPlayer;
  if (byPlayer) laut('buh', { volume: 0.7, rate: { gespenst: 1.15, poltergeist: 1.3, banshee: 1.4, graf: 0.8, ritter: 0.7, koenigin: 0.9, fledermaus: 1.5, lehrling: 1.3, werwolf: 0.7, graefin: 1.2, nosferatu: 0.65, dracula: 0.6 }[g.type] ?? 1 });
  g.state = 'buh';
  g.pose = 'buh';
  g.bubble = null;
  g.timer = 0.9;
  const fit = FIT[g.fit];
  const base = roomPrice(hs.rooms[g.room] || 1, def().pm) * (1 + s.bonus('rooms', HAUS));
  const [x, y] = ROOMS[g.room].bed;
  g.paid = pay(g, base * comfortOf(s.haus.renov, g.room) * fit.pay * (1 + g.series * SERIES_STEP) * (byPlayer ? BOO.pay : 1), x, y - 200);
  addEnergy(fit.energy + (byPlayer ? BOO.energy : 0));
  if (byPlayer) { learn('ziehen'); learn('buh'); s.stat('buh'); }
  if (g.fit === 'perfekt') {
    s.stat('perfekt');
    const n = (s.haus.met[g.type] ?? 0) + 1;
    s.hausPatch(h => ({ met: { ...h.met, [g.type]: n } }));
    const part = STORY_AT.indexOf(n);
    if (part >= 0) {
      s.addGems(part === 2 ? 10 : 3);
      useHaus.setState({ story: { type: g.type, part } });
    }
  }
  touch();
  return true;
}

function checkOut(g, hs) {
  const r = g.room;
  haus.occ[r] = null;
  haus.dirty[r] = true;
  g.pose = 'froh';
  g.room = null;
  if (Math.random() < store().tipChance()) {
    haus.items.push({ id: haus.nextId++, kind: 'tip', x: ROOMS[r].clean[0] - 90, y: ROOMS[r].clean[1] - 22, t: 0, amount: (g.paid ?? 10) * TIP_MULT * 0.4 });
  }
  const door = ROOMS[r].door;
  const free = haus.stools.findIndex((o, i) => i < (hs.barLevel > 0 ? barStools(hs.barLevel) : 0) && !o);
  if (free >= 0 && Math.random() < BAR_VISIT_CHANCE) {
    haus.stools[free] = g.id;
    g.stool = free;
    g.state = 'zurBar';
    g.path = [door, [...BAR.door, true], BAR.stools[free]];
  } else {
    g.state = 'weg';
    g.path = [door, [...LOBBY.stairs, true], [LOBBY.stairs[0], 2164], GATE];
    store().stat('guests');
  }
  touch();
}

export function cleanRoom(r) {
  if (!haus.dirty[r] || haus.clean[r] > 0) return false;
  haus.clean[r] = CLEAN_TAP;
  learn('putzen');
  laut('schleim', { volume: 0.7 });
  return true;
}
function finishClean(r) {
  haus.dirty[r] = false;
  haus.clean[r] = 0;
  float(ROOMS[r].clean[0], ROOMS[r].clean[1] - 30, 'Sauber!', 'info');
  store().stat('cleans');
}

export function serve(g) {
  if (g.state !== 'durst') return false;
  g.state = 'trinkt';
  g.bubble = null;
  g.timer = DRINK_SECONDS;
  learn('bar');
  touch();
  return true;
}

// ─── the great spook ─────────────────────────────────────────────────────────
export function greatSpook() {
  if (!spookReady() || haus.spook > 0) return false;
  const s = store();
  haus.spook = 2.4;
  haus.idle = 0;
  learn('spuk');
  laut('spuk'); laut('donner', { volume: 0.7 });
  s.stat('spuk');
  const reward = Math.max(SPOOK.minCoins * def().pm, s.totalIncomePerSecond() * SPOOK.incomeSeconds);
  const gain = s.earn(reward, HAUS);
  float(540, 1000, gain, 'jackpot');
  s.hausPatch(h => ({ energy: 0, chases: h.chases + 1 }));
  useHotel.setState(st => ({ boostUntil: Math.max(Date.now(), st.boostUntil) + SPOOK.boostSeconds * 1000 }));
  for (const g of haus.guests.values()) if (g.state === 'ruht') { g.progress = 1; g.state = 'bereit'; g.timer = 0.3 + Math.random() * 0.8; g.bubble = 'buh'; }
  if (haus.villain) { haus.villain.state = 'flieht'; haus.villain.line = SCHURKE.ruf; haus.villain.path = [EXIT]; }
  touch();
  return true;
}

function updateVillain(dt) {
  const v = haus.villain;
  if (!v) {
    if (spookReady()) {
      haus.villain = { x: EXIT[0], y: VILLAIN[1], alpha: 1, dir: -1, path: [VILLAIN], state: 'kommt', line: null };
      touch();
    }
    return;
  }
  const there = follow(v, dt, v.state === 'flieht' ? 300 : 190);
  if (there && v.state === 'kommt') { v.state = 'steht'; v.line = VILLAIN_LINES[store().haus.chases % VILLAIN_LINES.length]; touch(); }
  if (there && v.state === 'flieht') { haus.villain = null; touch(); }
}

// ─── requests: hot or cold, and the hotel inspector ─────────────────────────
export function startMission(a) {
  endMission();
  haus.idle = 0;
  if (a.art === 'suche') haus.mission = { art: 'suche', uid: a.uid, taps: 0, ...hidingPlace(hotelState().rooms) };
  if (a.art === 'pruefer') {
    const hs = hotelState();
    // the last in line gives way to the inspector
    if (haus.queue.length >= MAX_QUEUE) { const g = haus.guests.get(haus.queue.pop()); g.state = 'weg'; g.path = [EXIT]; }
    spawn(hs);
    const g = haus.guests.get(haus.queue.pop());
    const open = ROOMS.map((_, i) => i).filter(i => hs.rooms[i] > 0);
    const most = Math.max(...open.map(i => traitsOf(i, hs.rooms[i]).length));
    const room = pick(open.filter(i => traitsOf(i, hs.rooms[i]).length === most));
    g.type = PRUEFER.typ; g.vip = true; g.wishes = traitsOf(room, hs.rooms[room]).slice(0, 2);
    haus.queue.unshift(g.id);
    haus.mission = { art: 'pruefer', uid: a.uid, guest: g.id, left: PRUEFER.seconds };
    lineUp();
  }
  touch();
}
export function endMission() {
  const m = haus.mission;
  haus.mission = null;
  const g = m?.guest && haus.guests.get(m.guest);
  if (g && haus.queue.includes(g.id)) {
    haus.queue = haus.queue.filter(q => q !== g.id);
    if (haus.drag?.id === g.id) haus.drag = null;
    if (haus.selected === g.id) haus.selected = null;
    g.state = 'weg'; g.path = [EXIT];
    lineUp();
  }
  touch();
}
function inspected(g) {
  const m = haus.mission;
  if (m?.guest !== g.id) return;
  haus.mission = null;
  const [x, y] = ROOMS[g.room].bed;
  if (g.fit === 'perfekt') store().auftragPatch(m.uid, { done: true });
  float(x, y - 250, g.fit === 'perfekt' ? 'Prüfung bestanden!' : 'Unzumutbar! Durchgefallen.', g.fit === 'perfekt' ? 'perfekt' : 'naja');
}
/** A tap while something is hidden: how close was it? */
function searchTap(x, y) {
  const m = haus.mission, d = Math.hypot(x - m.x, y - m.y), [text, kind] = warmth(d);
  m.taps++;
  float(Math.max(150, Math.min(930, x)), y - 40, text, kind);
  if (d < 95) {
    store().auftragPatch(m.uid, { done: true, doppelt: m.taps <= SUCHE_GUT });
    haus.items.push({ id: haus.nextId++, kind: 'tip', x: m.x, y: m.y, t: TIP_LIFE - 2, amount: 0, icon: describe(store().haus.auftraege.find(a => a.uid === m.uid)).icon });
    haus.mission = null;
  }
  touch();
}
function updateMission(dt) {
  const m = haus.mission;
  if (m?.art !== 'pruefer') return;
  const was = Math.ceil(m.left);
  m.left -= dt;
  if (Math.ceil(m.left) !== was) touch();
  if (m.left <= 0) { const g = haus.guests.get(m.guest); if (g) float(g.x, g.y - 190, 'Zu langsam! Ich gehe.', 'naja'); endMission(); }
}

// ─── mishaps: burst pipe, thief, poltergeist, power cut, bats, garlic ─────────────────────
export function starteUnfall(art) {
  const hs = hotelState();
  const open = ROOMS.map((_, i) => i).filter(i => hs.rooms[i] > 0);
  const quiet = open.filter(roomFree);
  if (haus.unfall) return false;
  if (art === 'rohr' || art === 'polter') {
    if (!quiet.length) return false;
    haus.unfall = { art, room: pick(quiet), left: UNFALL.dauer };
  } else if (art === 'dieb') {
    const beute = Math.round(Math.min(store().coins * 0.05, Math.max(40, store().estimatedIncomePerSecond(HAUS) * 25)));
    const r = pick(open);
    haus.unfall = { art, room: null, left: UNFALL.dieb, taps: 0, beute, at: r, x: ROOMS[r].door[0], y: ROOMS[r].door[1], alpha: 0, dir: 1, path: [ROOMS[r].clean] };
  } else if (art === 'schwarm') {
    haus.unfall = { art, room: null, left: UNFALL.dauer, tiere: Array.from({ length: UNFALL.schwarm }, (_, i) => {
      const [x, y] = ROOMS[open[i % open.length]].clean;
      return { id: haus.nextId++, x, y: y - 90, ziel: null, dir: 1, phase: i * 1.3 };
    }) };
  } else {
    if (art === 'knoblauch' && !hs.barLevel) return false;
    haus.unfall = { art, room: null, left: UNFALL.dauer };
  }
  haus.unfallNr++;
  haus.idle = 0;
  laut({ rohr: 'rohrbruch', dieb: 'dieb', polter: 'krach', licht: 'donner', schwarm: 'fledermaeuse', knoblauch: 'krach' }[art], { volume: 0.8 });
  touch();
  return true;
}
const barMitte = () => [(BAR.rect[0] + BAR.rect[2]) / 2, BAR.rect[3] - 60];
/** Fixed by the player: a reward and the room is free again. */
export function unfallGeloest() {
  const u = haus.unfall;
  if (!u) return null;
  const s = store();
  haus.unfall = null;
  s.stat('unfall');
  const amount = s.earn(Math.max(60, s.estimatedIncomePerSecond(HAUS) * 25) + (u.beute ?? 0), HAUS);
  s.addGems(1);
  const [x, y] = u.room != null ? ROOMS[u.room].bed : u.art === 'dieb' ? [u.x, u.y] : u.art === 'knoblauch' ? barMitte() : [540, 1250];
  float(x, y - 150, amount, 'coin');
  float(x, y - 230, { rohr: 'Dicht!', dieb: 'Erwischt!', polter: 'Beruhigt!', licht: 'Es werde Licht!', schwarm: 'Alle wieder da!', knoblauch: 'Frische Luft!' }[u.art], 'perfekt');
  laut('sieg', { volume: 0.5, rate: 1.2 });
  touch();
  return { amount, gems: 1 };
}
/** Nobody helped in time: it settles by itself, with a small mess at most. */
function unfallVorbei() {
  const u = haus.unfall;
  haus.unfall = null;
  if (u.room != null) { haus.dirty[u.room] = true; float(...ROOMS[u.room].bed, u.art === 'rohr' ? 'Modrine hat es geflickt' : 'Ausgetobt', 'info'); }
  if (u.art === 'schwarm') float(540, 1000, 'Müde geflattert', 'info');
  if (u.art === 'knoblauch') float(...barMitte(), 'Ausgelüftet', 'info');
  if (u.art === 'dieb') { const weg = Math.min(store().coins, u.beute); store().spend(weg); float(Math.max(160, Math.min(900, u.x)), u.y - 170, weg ? `Weg sind ${weg} Münzen!` : 'Entwischt!', 'naja'); }
  touch();
}
function diebTipp(u) {
  u.taps++;
  laut('plopp', { rate: 1 + u.taps * 0.15 });
  if (u.taps >= UNFALL.tipps) { unfallGeloest(); return; }
  float(u.x, u.y - 180, u.taps === 1 ? 'He!' : 'Gleich hast du ihn!', 'gut');
  const next = pick(ROOMS.map((_, i) => i).filter(i => hotelState().rooms[i] > 0 && i !== u.at));
  const [l, , rr] = ROOMS[u.at].rect;
  if (next === undefined) u.path = [[u.x < (l + rr) / 2 ? rr - 45 : l + 45, ROOMS[u.at].clean[1]]];
  else { u.path = [ROOMS[u.at].door, [...ROOMS[next].door, true], ROOMS[next].clean]; u.at = next; }
  touch();
}
/** The swarm flutters from room to room and keeps everybody awake. */
function schwarm(u, dt) {
  for (const b of u.tiere) {
    if (!b.ziel) {
      const [x0, y0, x1, y1] = pick(ROOMS.filter((_, i) => hotelState().rooms[i] > 0)).rect;
      b.ziel = [x0 + 50 + Math.random() * (x1 - x0 - 100), y0 + 70 + Math.random() * (y1 - y0 - 130)];
    }
    const dx = b.ziel[0] - b.x, dy = b.ziel[1] - b.y, d = Math.hypot(dx, dy), go = 190 * dt;
    if (d <= go) { b.ziel = null; continue; }
    b.dir = Math.sign(dx) || 1; b.x += (dx / d) * go; b.y += (dy / d) * go;
  }
}
function fange(u, x, y) {
  const b = u.tiere.filter(q => Math.hypot(q.x - x, q.y - 30 - y) < 95).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
  if (!b) return false;
  u.tiere = u.tiere.filter(q => q !== b);
  laut('plopp', { rate: 1 + (UNFALL.schwarm - u.tiere.length) * 0.12 });
  if (u.tiere.length) float(b.x, b.y - 60, `Noch ${u.tiere.length}!`, 'gut'); else unfallGeloest();
  touch();
  return true;
}
function updateUnfall(dt) {
  const u = haus.unfall;
  if (!u) {
    const h = store().haus;
    // not before the basics are known, and never on top of another task
    if (h.level < 2 || haus.mission || haus.villain || haus.spook > 0 || (haus.tag && haus.tag.phase !== 'nacht')) return;
    haus.unfallTimer -= dt;
    if (haus.unfallTimer > 0) return;
    haus.unfallTimer = UNFALL.pause[0] + Math.random() * (UNFALL.pause[1] - UNFALL.pause[0]);
    const liste = UNFAELLE[HAUS].filter(a => a !== 'knoblauch' || hotelState().barLevel > 0);
    if (!starteUnfall(liste[haus.unfallNr % liste.length])) haus.unfallTimer = 8;
    return;
  }
  const was = Math.ceil(u.left);
  u.left -= dt;
  if (Math.ceil(u.left) !== was) touch();
  if (u.art === 'schwarm') schwarm(u, dt);
  if (u.art === 'dieb' && follow(u, dt, 230)) {
    // sneaks to and fro in the room until somebody notices
    const [cx, cy] = ROOMS[u.at].clean;
    u.path = [[cx + (u.x > cx ? -90 : 90), cy]];
  }
  if (u.left <= 0) unfallVorbei();
}

// ─── sunrise: the rule of the castle ────────────────────────────────────────
const offeneVorhaenge = () => ROOMS.map((_, i) => i).filter(i => hotelState().rooms[i] > 0 && !haus.tag.zu[i]);
export function vorhangZu(i, by = 'player') {
  const T = haus.tag;
  if (!T || T.phase === 'nacht' || T.zu[i] || !hotelState().rooms[i]) return false;
  T.zu[i] = true;
  laut('vorhang', { volume: by === 'player' ? 0.8 : 0.4, rate: 0.95 + Math.random() * 0.15 });
  if (by === 'player') { learn('vorhang'); store().stat('vorhang'); }
  touch();
  return true;
}
/** Night → cock-crow (close the curtains!) → day → night. Paused while something else needs the player. */
function updateTag(dt) {
  const T = haus.tag;
  if (!T || (T.phase === 'nacht' && (haus.unfall || haus.mission || haus.spook > 0))) return;
  // nobody can reach the curtains while a card or a menu lies on top
  if (T.phase === 'warnung' && (haus.halt || useHaus.getState().story || store().starUp || kapitelFertig(store().haus))) return;
  const was = Math.ceil(T.t);
  T.t -= dt;
  if (T.phase === 'warnung') {
    // the trained butler does all but one thing himself
    const igor = hotelState().staff.reception - 1, vorbei = MORGEN.warnung - T.t, dran = offeneVorhaenge();
    if (dran.length && (T.igor ?? 0) < igor && vorbei > 5 + (T.igor ?? 0) * 1.5) { T.igor = (T.igor ?? 0) + 1; vorhangZu(dran[dran.length - 1], 'staff'); }
  }
  if (T.phase !== 'nacht' && Math.ceil(T.t) !== was) touch();
  if (T.t > 0) return;
  const zu = ROOMS.map(() => false);
  if (T.phase === 'nacht') { haus.tag = { phase: 'warnung', t: MORGEN.warnung, zu, au: [...zu] }; haus.idle = 0; laut('hahn', { volume: 0.7 }); }
  else if (T.phase === 'warnung') {
    T.phase = 'tag'; T.t = MORGEN.tag;
    if (!offeneVorhaenge().length) dunkleNacht();
  } else haus.tag = { phase: 'nacht', t: MORGEN.nacht[0] + Math.random() * (MORGEN.nacht[1] - MORGEN.nacht[0]), zu, au: [...zu] };
  touch();
}
function dunkleNacht() {
  const s = store();
  s.stat('dunkel');
  s.hausPatch(h => ({ dunkel: (h.dunkel ?? 0) + 1 }));
  addEnergy(MORGEN.energy);
  float(540, 900, 'Alles dunkel!', 'perfekt');
  float(540, 1000, s.earn(Math.max(30 * def().pm, s.estimatedIncomePerSecond(HAUS) * MORGEN.coins), HAUS), 'jackpot');
  laut('sieg', { volume: 0.5, rate: 0.9 });
}
/** By day the dark rooms sleep deeper; sunlight only makes the rest slower. */
function schlaftempo(g) {
  let k = haus.unfall?.art === 'schwarm' ? 0.5 : 1;
  const T = haus.tag;
  if (T?.phase !== 'tag') return k;
  if (T.zu[g.room]) return k * MORGEN.speed;
  if (!T.au[g.room]) { T.au[g.room] = true; const [x, y] = ROOMS[g.room].bed; float(x, y - 170, 'Autsch, Sonne!', 'naja'); }
  return k * MORGEN.sonne;
}

// ─── every frame ─────────────────────────────────────────────────────────────
function updateGuest(g, dt, hs) {
  switch (g.state) {
    case 'kommt':
    case 'wartet': {
      if (haus.drag?.id === g.id) break;
      const there = follow(g, dt);
      if (there && g.state === 'kommt') { g.state = 'wartet'; touch(); }
      g.waited += dt;
      break;
    }
    case 'faellt': {
      g.timer += dt / 0.22;
      const k = Math.min(1, g.timer), [bx, by] = ROOMS[g.room].bed;
      g.x = g.from[0] + (bx - g.from[0]) * k;
      g.y = g.from[1] + (by - g.from[1]) * k * k;
      if (k >= 1) settle(g);
      break;
    }
    case 'geht':
      if (follow(g, dt)) settle(g);
      break;
    case 'ruht':
      g.progress += dt * FIT[g.fit].speed * schlaftempo(g) / STAY_SECONDS;
      if (g.progress >= 1) { g.progress = 1; g.state = 'bereit'; g.pose = 'froh'; g.bubble = 'buh'; g.timer = BOO.wait; touch(); }
      break;
    case 'bereit':
      g.timer -= dt;
      if (g.timer <= 0) boo(g, false);
      break;
    case 'buh':
      g.timer -= dt;
      if (g.timer <= 0) checkOut(g, hs);
      break;
    case 'zurBar':
      if (follow(g, dt)) { g.state = 'durst'; g.bubble = 'durst'; g.timer = 0; touch(); }
      break;
    case 'durst':
      if (hs.staff.bar && haus.unfall?.art !== 'knoblauch') {
        g.timer += dt;
        if (g.timer > SERVE_SECONDS_STAFF / staffSpeed(hs.staff.bar)) { g.state = 'trinkt'; g.bubble = null; g.timer = DRINK_SECONDS; touch(); }
      }
      break;
    case 'trinkt':
      g.timer -= dt;
      if (g.timer <= 0) {
        pay(g, drinkPrice(hs.barLevel, def().pm) * (1 + store().bonus('bar', HAUS)), g.x, g.y - 180);
        store().stat('drinks');
        store().stat('guests');
        haus.stools[g.stool] = null;
        g.state = 'weg';
        g.path = [BAR.door, [...LOBBY.stairs, true], [LOBBY.stairs[0], 2164], GATE];
        touch();
      }
      break;
    default:
      if (follow(g, dt)) { haus.guests.delete(g.id); touch(); }
  }
}

function settle(g) {
  g.state = 'ruht';
  g.pose = 'schlaf';
  g.landed = haus.time;
  g.progress = 0;
  g.alpha = 1;
  [g.x, g.y] = ROOMS[g.room].bed;
  touch();
}

/** The receptionist leaves the player some time first, then picks the best room. */
function autoAssign(hs) {
  const lvl = hs.staff.reception;
  if (!lvl) return;
  const patience = Math.max(1, 5.2 - lvl * 0.9);
  const g = haus.queue.map(id => haus.guests.get(id)).find(x => x.state === 'wartet' && !x.vip && x.waited > patience && haus.drag?.id !== x.id && haus.selected !== x.id);
  if (!g) return;
  const score = { perfekt: 2, gut: 1, naja: 0 };
  const free = ROOMS.map((_, i) => i).filter(roomFree).sort((a, b) =>
    score[matchOf(g.wishes, b, hs.rooms[b])] - score[matchOf(g.wishes, a, hs.rooms[a])] || hs.rooms[b] - hs.rooms[a]);
  if (free.length) assign(g.id, free[0], 'staff');
}

function updateCleaner(dt, hs) {
  const c = haus.cleaner;
  if (!hs.staff.cleaner) return;
  if (c.task == null) {
    follow(c, dt, 240);
    const r = haus.dirty.findIndex((d, i) => d && haus.clean[i] <= 0);
    if (r < 0) return;
    c.task = r;
    c.path = c.room != null
      ? [ROOMS[c.room].door, [...ROOMS[r].door, true], ROOMS[r].clean]
      : [LOBBY.stairs, [...ROOMS[r].door, true], ROOMS[r].clean];
    c.room = r;
    return;
  }
  if (c.working || follow(c, dt, 240)) {
    if (!c.working) { c.working = true; c.timer = CLEAN_SECONDS_STAFF / staffSpeed(hs.staff.cleaner); touch(); }
    c.timer -= dt;
    if (c.timer > 0 && haus.dirty[c.task]) return;
    if (haus.dirty[c.task]) finishClean(c.task);
    c.working = false;
    c.task = null;
    if (!haus.dirty.some(Boolean)) { c.path = [ROOMS[c.room].door, [...LOBBY.stairs, true], LOBBY.idle]; c.room = null; }
    touch();
  }
}

/** Contextual help: only for things never done, only when the player hesitates. */
function hintNow(hs) {
  const s = store();
  const L = s.haus.learned;
  const some = (st) => [...haus.guests.values()].find(g => g.state === st);
  const wait = (key, after, target) => (haus.idle > after ? { key, target } : null);
  if (haus.drag || haus.spook > 0 || haus.unfall) return null;
  if (!L.vorhang && haus.tag?.phase === 'warnung' && offeneVorhaenge().length) return wait('vorhang', 0.6, { fenster: offeneVorhaenge()[0] });
  if (!L.spuk && haus.villain?.state === 'steht') return wait('spuk', 0.5, 'spuk');
  if (!L.buh && some('bereit')) return wait('buh', 0.3, { guest: some('bereit').id });
  if (!L.ziehen && some('wartet')) {
    const g = haus.guests.get(haus.queue.find(id => haus.guests.get(id).state === 'wartet') ?? -1);
    const room = g && ROOMS.findIndex((_, i) => roomFree(i) && matchOf(g.wishes, i, hs.rooms[i]) === 'perfekt');
    if (g && room >= 0) return wait('ziehen', 0.8, { guest: g.id, room });
  }
  if (!L.buh && haus.occ.some(Boolean)) return wait('ruht', 0.3, {});
  const dirty = haus.dirty.findIndex((d, i) => d && haus.clean[i] <= 0);
  if (!L.putzen && dirty >= 0 && !hs.staff.cleaner) return wait('putzen', 1.2, { room: dirty });
  if (!L.bar && some('durst')) return wait('bar', 1.5, { guest: some('durst').id });
  if (L.buh && L.putzen && !s.haus.level && !L.kenner) return wait('raetsel', 0.6, {});
  if (s.haus.licht > 0 && doneSteps(s.haus.renov) === START[ROOM_AREA[0]]) return wait('herrichten', 0.4, {});
  if (s.haus.level > 0 && !L.auftrag && s.haus.auftraege.some(a => auftragDone(a, s.stats))) return wait('auftrag', 1, {});
  if (!L.ausbau && L.putzen) {
    const cheap = hs.rooms.findIndex((l, i) => l > 0 && l < Math.min(ROOM_MAX_LEVEL, levelCap(s.haus.renov, i)) && s.coins >= roomUpgradeCost(i, l, def().pm));
    if (cheap >= 0) return wait('ausbau', 1.5, { room: cheap });
  }
  return null;
}

export function step(rawDt) {
  let left = Math.min(rawDt, 0.5);
  while (left > 1e-4) { const dt = Math.min(left, 0.1); left -= dt; stepOnce(dt); }
  if (haus.changed) sync();
}

function stepOnce(dt) {
  const s = store();
  const hs = hotelState();
  haus.time += dt;
  haus.idle += dt;

  haus.clock += dt;
  if (haus.clock >= NIGHT_LENGTH_MIN) {
    haus.clock = 0;
    useSim.setState({ nightSummary: { amount: s.nightEarned, at: Date.now() }, minute: NIGHT_START_MIN });
    s.resetNight();
  }

  haus.spawnTimer -= dt;
  if (haus.spawnTimer <= 0) {
    haus.spawnTimer = haus.spawned < 2 ? 2.5 : spawnInterval(hs.receptionLevel) * (1 - Math.min(0.5, s.bonus('spawn', HAUS)));
    spawn(hs);
  }
  for (const g of [...haus.guests.values()]) updateGuest(g, dt, hs);
  autoAssign(hs);
  updateCleaner(dt, hs);
  updateVillain(dt);
  updateMission(dt);
  updateUnfall(dt);
  updateTag(dt);
  haus.clean.forEach((t, r) => { if (t > 0) { haus.clean[r] = t - dt; if (haus.clean[r] <= 0) finishClean(r); } });

  haus.itemTimer -= dt;
  if (haus.itemTimer <= 0) {
    const ev = currentEvent();
    haus.itemTimer = 14 + Math.random() * 10;
    const spot = pick(SPOTS);
    if (haus.items.filter(i => i.kind !== 'tip').length < (ev.items ?? 1) && !haus.items.some(i => i.x === spot[0] && i.y === spot[1])) {
      haus.items.push({ id: haus.nextId++, kind: 'event', x: spot[0], y: spot[1], t: 0 });
      touch();
    }
  }
  const items = haus.items.length, floats = haus.floats.length;
  for (const i of haus.items) i.t += dt;
  for (const f of haus.floats) f.t += dt;
  haus.items = haus.items.filter(i => i.kind !== 'tip' || i.t < TIP_LIFE);
  haus.floats = haus.floats.filter(f => f.t < (f.kind === 'jackpot' ? 2.4 : 1.3));
  if (items !== haus.items.length || floats !== haus.floats.length) touch();

  if (haus.spook > 0) { haus.spook -= dt; if (haus.spook <= 0) touch(); }

  const hint = hintNow(hs);
  const old = useHaus.getState().hint;
  if (JSON.stringify(hint) !== JSON.stringify(old)) useHaus.setState({ hint });
}

// ─── player input, in picture pixels ─────────────────────────────────────────
const body = (g) => [g.x, g.y - 78];
const near = (g, x, y, r) => { const [bx, by] = body(g); return Math.hypot(bx - x, (by - y) * 0.8) < r; };

function nearestQueued(x, y) {
  return haus.queue.map(id => haus.guests.get(id)).filter(g => near(g, x, y, 105))
    .sort((a, b) => Math.hypot(a.x - x, a.y - 78 - y) - Math.hypot(b.x - x, b.y - 78 - y))[0];
}

export const roomAt = (x, y) => ROOMS.findIndex(r => inRect([r.rect[0] - 14, r.rect[1] - 14, r.rect[2] + 14, r.rect[3] + 12], x, y));

/** Finger down. Returns true when it grabbed a waiting guest. */
export function press(x, y) {
  const g = nearestQueued(x, y);
  if (!g) return false;
  haus.drag = { id: g.id, moved: false };
  touch();
  return true;
}
export function drag(x, y) {
  const g = haus.drag && haus.guests.get(haus.drag.id);
  if (!g) return;
  if (!haus.drag.moved) { haus.drag.moved = true; haus.selected = null; touch(); }
  g.x = x;
  g.y = y + 40;           // the guest hangs a little above the finger
  g.path = [];
}
/** Finger up after a drag: drop into the room below, or back into the line. */
export function drop(x, y) {
  const d = haus.drag;
  haus.drag = null;
  touch();
  if (!d) return null;
  const room = roomAt(x, y);
  if (room >= 0 && assign(d.id, room)) return 'ok';
  let why = null;
  if (room >= 0) {
    why = hotelState().rooms[room] === 0 ? 'Noch verschlossen' : gesperrt(room) ? 'Hier geht gerade nichts!' : haus.dirty[room] ? 'Erst putzen!' : 'Schon besetzt';
    float(ROOMS[room].bed[0], ROOMS[room].bed[1] - 170, why, 'info');
  }
  lineUp();
  return why;
}

/** A short tap. Returns what the screen should open, e.g. { open: 'room', index }. */
export function tap(x, y) {
  haus.drag = null;
  touch();
  if (haus.mission?.art === 'suche') { searchTap(x, y); return { done: 'suche' }; }
  if (haus.unfall?.art === 'dieb' && near(haus.unfall, x, y, 130)) { diebTipp(haus.unfall); return { done: 'dieb' }; }
  if (haus.unfall?.art === 'schwarm' && fange(haus.unfall, x, y)) return { done: 'schwarm' };
  const r = roomAt(x, y);
  if (r >= 0 && vorhangZu(r)) return { done: 'vorhang' };   // the cock crows: curtains before tips
  const item = haus.items.filter(i => Math.hypot(i.x - x, i.y - 24 - y) < 75)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (item) { collect(item); return { done: 'item' }; }
  if (haus.villain && haus.villain.state === 'steht' && near(haus.villain, x, y, 130)) return { done: greatSpook() && 'spuk' };
  const thirsty = [...haus.guests.values()].find(g => g.state === 'durst' && near(g, x, y, 110));
  if (thirsty && haus.unfall?.art === 'knoblauch') return { unfall: 'knoblauch' };
  if (thirsty) { serve(thirsty); return { done: 'bar' }; }
  const q = nearestQueued(x, y);
  if (q) { haus.selected = haus.selected === q.id ? null : q.id; haus.idle = 0; return { done: 'select' }; }
  if (r >= 0) {
    if (gesperrt(r)) return { unfall: haus.unfall.art };
    if (haus.dirty[r]) return { done: cleanRoom(r) && 'putzen' };
    const g = haus.occ[r] && haus.guests.get(haus.occ[r]);
    if (g && g.state === 'bereit') { boo(g, true); return { done: 'buh' }; }
    if (haus.selected && roomFree(r)) { assign(haus.selected, r); return { done: 'assign' }; }
    haus.selected = null;
    if (hotelState().rooms[r] === 0) return { sheet: 'herrichten' };
    return { open: 'room', index: r };
  }
  if (inRect(BAR.rect, x, y) && haus.unfall?.art === 'knoblauch') return { unfall: 'knoblauch' };
  if (inRect(BAR.rect, x, y)) return { open: 'bar' };
  if (inRect(LOBBY.rect, x, y)) return { open: 'reception' };
  if (OPS.some(o => inRect(o, x, y))) return { sheet: 'ops' };
  haus.selected = null;
  return {};
}

export function collect(item) {
  haus.items = haus.items.filter(i => i !== item);
  const s = store();
  if (item.kind === 'tip') {
    if (item.amount) { float(item.x, item.y - 40, s.earn(item.amount, HAUS), 'coin'); s.stat('tips'); }
  } else {
    s.eventAdd(ITEM_POINTS);
    float(item.x, item.y - 40, `+${ITEM_POINTS} ★`, 'info');
  }
  touch();
}

// another house: nobody from the last one stays
beiWechsel(resetHaus);
