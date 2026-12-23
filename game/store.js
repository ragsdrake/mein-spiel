/**
 * game/store.js
 * Persistent economy for all hotels — Zustand + AsyncStorage.
 * Coins and gems are shared; every hotel keeps its own rooms, staff,
 * attractions and lifetime earnings (which decide its stars).
 * The moving guests live in game/sim.js and only report earnings back here.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  ATTRACTION_EFFECT, ATTRACTION_MAX_LEVEL, BAR_MAX_LEVEL, BOOST_COST_GEMS, BOOST_SECONDS,
  GEMS_PER_STAR, INSTANT_COST_GEMS, INSTANT_SECONDS, OFFLINE_CAP_SECONDS, OFFLINE_MIN_SECONDS,
  PASSIVE_SHARE, RECEPTION_MAX_LEVEL, ROOM_MAX_LEVEL, STAFF_HIRE_COST, STAFF_MAX_LEVEL,
  STAY_SECONDS, TIP_CHANCE, AD_BOOST_SECONDS, AD_BOOST_CAP_SECONDS, attractionCost, barUpgradeCost, drinkPrice, receptionUpgradeCost,
  roomPrice, roomUnlockCost, roomUpgradeCost, staffUpgradeCost, starsFor,
} from './config';
import { HOTELS, getHotel } from './hotels';
import { MILESTONES, currentEvent } from './events';
import { makeQuest, questDone } from './quests';
import { auftragDone, makeAuftrag } from './haus/auftraege';
import { AREAS, BED, EYE_GEMS, ROOM_AREA, START, STIL_GEMS, openJobs, puzzleCoins, serieNach, stepsOf, wispsFor } from './haus/herrichten';
import { setzeHaus } from './haus/haeuser';
import { KAPITEL_KRISTALLE, kapitelFertig } from './haus/kapitel';

const makeHotelState = (id) => ({
  unlocked:       id === 'nachtruh',
  rooms:          getHotel(id).rooms.map((_, i) => (i === 0 ? 1 : 0)),   // 0 = locked, else level
  barLevel:       0,                                         // 0 = locked
  receptionLevel: 1,
  staff:          { reception: 0, cleaner: 0, bar: 0 },      // 0 = not hired, else level
  attractions:    [0, 0, 0],
  totalEarned:    0,
});

const emptyStats = () => ({ checkins: 0, drinks: 0, cleans: 0, tips: 0, upgrades: 0, guests: 0, earned: 0 });

/**
 * Progress of the dollhouse version (game/haus). `haus` always belongs to the
 * open house; what JE_HAUS names waits in `haeuser` while another is open,
 * the rest (wisps, helpers, stories, …) is shared by all houses.
 */
const makeHaus = () => ({
  ready: false, intro: false, energy: 0, chases: 0, bestSeries: 0,
  met: {},       // guest type → perfect stays (decides its story parts)
  learned: {},   // hints the player no longer needs
  level: 0,      // next puzzle (game/raetsel)
  licht: 0,      // will-o'-the-wisps to spend on the house
  renov: {},     // area → finished steps (game/haus/herrichten.js)
  booster: { mopp: 2, besen: 2 },
  auftraege: [], auftragNr: 0,
  serie: 0,      // winning streak in the puzzles, 0 to 3
  kapitel: 0,    // chapter of the story (game/haus/kapitel.js)
  sonne: {},     // rooms taken over in the human hotel
  stil: {},      // step → chosen colours, 'b' or 'c'
  edel: {},      // fine colours already paid for
  helferAb: 0,   // when the next free helper may be picked up
  dunkel: 0,     // mornings on which every curtain was closed (castle)
});
const JE_HAUS = ['ready', 'intro', 'energy', 'chases', 'level', 'renov', 'auftraege', 'auftragNr', 'kapitel', 'stil', 'edel', 'dunkel'];
const nurHaus = (h) => Object.fromEntries(JE_HAUS.map(k => [k, h[k]]));
/** Progress of any house, open or not: shaped like `haus`. */
export const hausVon = (s, id) => (id === s.hausId ? s.haus : { ...s.haus, ...(s.haeuser[id] ?? nurHaus(makeHaus())) });

const initialState = () => {
  const stats = emptyStats();
  const quests = [];
  for (let i = 0; i < 3; i++) quests.push(makeQuest(stats, 0, quests.map(q => q.kind)));
  return {
    coins:        80,
    gems:         20,
    nightEarned:  0,
    activeHotel:  'nachtruh',
    hotels:       Object.fromEntries(HOTELS.map(h => [h.id, makeHotelState(h.id)])),
    stats,
    quests,
    questTier:    0,
    boostUntil:   0,
    lastSeen:     0,
    seenTutorial: false,
    seenComic:    false,
    haus:         makeHaus(),
    hausId:       'nachtruh',
    haeuser:      {},
    /** live event progress of the current run (see game/events.js) */
    event:        { key: null, points: 0, claimed: [], seen: null, trophies: 0 },
    settings:     { quality: Platform.OS === 'web' ? 'ultra' : 'medium', ton: true, musik: true, wackeln: true },
  };
};

/** Adds coins to the wallet + a hotel's lifetime total and hands out star rewards. */
function creditCoins(s, hotelId, gain) {
  const def = getHotel(hotelId);
  const h = s.hotels[hotelId];
  const before = starsFor(h.totalEarned, def.pm);
  const totalEarned = h.totalEarned + gain;
  const after = starsFor(totalEarned, def.pm);
  return {
    coins:  s.coins + gain,
    hotels: { ...s.hotels, [hotelId]: { ...h, totalEarned } },
    stats:  { ...s.stats, earned: s.stats.earned + gain },
    gems:   s.gems + (after - before) * GEMS_PER_STAR,
    starUp: after > before ? { hotel: hotelId, stars: after, at: Date.now() } : s.starUp,
  };
}

let passiveCarry = 0;
const NO_EVENT = {};
let freshEvent = { from: null, value: {} };

/** A blocked storage (private browsing, embedded page) must not keep the game from starting. */
const storage = {
  getItem: async (k) => { try { return await AsyncStorage.getItem(k); } catch { return null; } },
  setItem: async (k, v) => { try { await AsyncStorage.setItem(k, v); } catch { /* plays on without saving */ } },
  removeItem: async (k) => { try { await AsyncStorage.removeItem(k); } catch { /* nothing stored */ } },
};

const useHotel = create(persist((set, get) => {
  /** Immutable update of one hotel's state. */
  const patchHotel = (id, fn) => set(s => ({ hotels: { ...s.hotels, [id]: { ...s.hotels[id], ...fn(s.hotels[id]) } } }));
  const countUpgrade = () => set(s => ({ stats: { ...s.stats, upgrades: s.stats.upgrades + 1 } }));

  return {
    ...initialState(),

    /** Pending offline reward (not persisted) — shown in a modal on launch. */
    offline: null,
    /** Highest level per room while the dollhouse is open: (room) => level. */
    roomCap: null,
    /** Last star-up (not persisted) — drives a celebration popup. */
    starUp: null,

    // ── derived ────────────────────────────────────────────────────────────
    activeDef() {
      return getHotel(get().activeHotel);
    },
    active() {
      return get().hotels[get().activeHotel];
    },
    isBoosted() {
      return get().boostUntil > Date.now();
    },
    starsOf(id) {
      return starsFor(get().hotels[id].totalEarned, getHotel(id).pm);
    },
    /** Summed attraction bonus of one effect kind, e.g. 0.5 = +50 %. */
    bonus(effect, id = get().activeHotel) {
      const def = getHotel(id);
      const levels = get().hotels[id].attractions;
      const attractions = def.attractions.reduce(
        (sum, a, i) => sum + (a.effect === effect ? levels[i] * ATTRACTION_EFFECT[effect] : 0), 0);
      return attractions + (currentEvent().bonus[effect] ?? 0);
    },

    // ── live events ────────────────────────────────────────────────────────
    /** Event progress for the running event (a new run starts at zero). */
    eventProgress() {
      const ev = currentEvent();
      const e = get().event ?? NO_EVENT;
      if (e.key === ev.key) return e;
      // same object until something changes: components select it directly
      if (freshEvent.from !== e || freshEvent.value.key !== ev.key) {
        freshEvent = { from: e, value: { key: ev.key, points: 0, claimed: [], seen: e.seen, trophies: e.trophies ?? 0 } };
      }
      return freshEvent.value;
    },
    eventAdd(points) {
      const e = get().eventProgress();
      set({ event: { ...e, points: e.points + points } });
    },
    eventSeen() {
      const e = get().eventProgress();
      set({ event: { ...e, seen: e.key } });
    },
    eventClaim(i) {
      const e = get().eventProgress();
      const m = MILESTONES[i];
      if (!m || e.claimed.includes(i) || e.points < m.points) return false;
      const r = m.reward;
      set(s => {
        const next = { event: { ...e, claimed: [...e.claimed, i], trophies: (e.trophies ?? 0) + (r.trophy ?? 0) } };
        if (r.gems) next.gems = s.gems + r.gems;
        if (r.boost) next.boostUntil = Math.max(Date.now(), s.boostUntil) + BOOST_SECONDS * 1000;
        return next;
      });
      if (r.cash) {
        const amount = Math.max(100, Math.round(get().totalIncomePerSecond() * r.cash));
        set(s => creditCoins(s, s.activeHotel, amount));
      }
      return true;
    },
    // ── dollhouse ──────────────────────────────────────────────────────────
    hausPatch(patch) {
      set(s => ({ haus: { ...s.haus, ...(typeof patch === 'function' ? patch(s.haus) : patch) } }));
    },
    /** Walk into another house: the tables first, then the save game. */
    betrete(id) {
      const s = get();
      if (!s.hotels[id]?.unlocked) return false;
      if (id !== s.hausId) {
        setzeHaus(id);
        set({ haus: hausVon(s, id), hausId: id, activeHotel: id, haeuser: { ...s.haeuser, [s.hausId]: nurHaus(s.haus) } });
      }
      return true;
    },
    /** The storm has left one room; the second opens with the first puzzle. */
    hausStart() {
      if (get().haus.ready) return;
      patchHotel(get().hausId, h => ({ rooms: h.rooms.map((l, i) => (i < 1 ? Math.max(1, l) : l)) }));
      get().hausPatch(h => ({ ready: true, renov: { ...START, ...h.renov } }));
    },
    /** Every time the dollhouse opens: fill the request board, furnish rooms bought before there were puzzles. */
    hausOpen() {
      if (get().activeHotel !== get().hausId) set({ activeHotel: get().hausId });
      const renov = { ...get().haus.renov };
      for (const [a, n] of Object.entries(START)) renov[a] = Math.max(n, stepsOf(renov, a));
      get().hotels[get().hausId].rooms.forEach((l, i) => { if (i > 0 && l > 0 && ROOM_AREA[i]) renov[ROOM_AREA[i]] = Math.max(BED, stepsOf(renov, ROOM_AREA[i])); });
      get().hausPatch({ renov });
      if (get().haus.auftraege.length < 3) {
        const about = { stats: get().stats, nr: 0, bar: get().hotels[get().hausId].barLevel > 0 };
        get().hausPatch({ auftraege: [0, 1, 2].map(slot => makeAuftrag(slot, about)) });
      }
    },
    /** Spend wisps on the next step of an area. Returns the finished job or null. */
    renovate(area) {
      const { licht, renov } = get().haus;
      const job = openJobs(renov).find(j => j.area === area);
      if (!job || licht < job.cost) return null;
      get().hausPatch({ licht: licht - job.cost, renov: { ...renov, [area]: job.step + 1 } });
      const { room } = AREAS[area];
      if (room !== undefined && job.step + 1 === BED) patchHotel(get().hausId, h => ({ rooms: h.rooms.map((l, i) => (i === room ? Math.max(1, l) : l)) }));
      if (room === undefined) get().addGems(EYE_GEMS);
      get().stat('renov');
      return job;
    },
    /** A puzzle is over; only a win brings coins, and an ordinary one a wisp and the next level. */
    raetselEnde({ won, movesLeft = 0, count = {}, used = 0, tried = true, sonder = false }) {
      const stats = { ...get().stats };
      for (const [art, n] of Object.entries(count)) stats[`st_${art}`] = (stats[`st_${art}`] ?? 0) + n;
      stats.sonder = (stats.sonder ?? 0) + used;
      if (won) stats.raetsel = (stats.raetsel ?? 0) + 1;
      set({ stats });
      if (tried && !sonder) get().hausPatch(h => ({ serie: serieNach(h.serie, won) }));
      if (!won) return 0;
      if (!sonder) get().hausPatch(h => ({ level: h.level + 1, licht: h.licht + wispsFor(h.level) }));
      return get().earn(puzzleCoins(get().estimatedIncomePerSecond(get().hausId), movesLeft), get().hausId);
    },
    useBooster(kind) {
      if (!get().haus.booster[kind]) return false;
      get().hausPatch(h => ({ booster: { ...h.booster, [kind]: h.booster[kind] - 1 } }));
      return true;
    },
    spendGems(n) {
      if (get().gems < n) return false;
      set(s => ({ gems: s.gems - n }));
      return true;
    },
    /** Colours of a finished step; the fine ones cost crystals once. */
    setStil(key, id) {
      const { stil, edel } = get().haus;
      if (id === 'c' && !edel[key] && !get().spendGems(STIL_GEMS)) return false;
      get().hausPatch({ stil: { ...stil, [key]: id }, edel: id === 'c' ? { ...edel, [key]: true } : edel });
      return true;
    },
    nimmZimmer(id) {
      get().hausPatch(h => ({ sonne: { ...h.sonne, [id]: true } }));
      get().addGems(3);
    },
    /** Turn the page when every goal of the chapter is met. */
    kapitelWeiter() {
      if (!kapitelFertig(get().haus)) return false;
      get().hausPatch(h => ({ kapitel: h.kapitel + 1 }));
      get().addGems(KAPITEL_KRISTALLE);
      return true;
    },
    addBooster(n, kinds = ['mopp', 'besen']) {
      get().hausPatch(h => ({ booster: { ...h.booster, ...Object.fromEntries(kinds.map(k => [k, (h.booster[k] ?? 0) + n])) } }));
    },
    /** Things from the shop with real prices; for now test purchases without money (game/haus/laden.js). */
    kaufe(ware) {
      get().addGems(ware.gems ?? 0);
      if (ware.booster) get().addBooster(ware.booster, ['mopp', 'besen', 'trank'].filter(k => k in get().haus.booster));
      get().hausPatch(h => ({ gekauft: { ...h.gekauft, [ware.id]: (h.gekauft?.[ware.id] ?? 0) + 1 } }));
    },
    setSetting(key, value) {
      set(s => ({ settings: { ...s.settings, [key]: value } }));
    },
    auftragPatch(uid, patch) {
      get().hausPatch(h => ({ auftraege: h.auftraege.map(a => (a.uid === uid ? { ...a, ...patch } : a)) }));
    },
    claimAuftrag(uid) {
      const { haus, stats } = get();
      const a = haus.auftraege.find(x => x.uid === uid);
      if (!a || !auftragDone(a, stats)) return false;
      if (a.gems) get().addGems(a.gems * (a.doppelt ? 2 : 1));
      const nr = haus.auftragNr + 1;
      const turn = a.slot === 2 ? (a.art === 'suche' ? 1 : 0) : Math.floor(nr / 3);
      const next = makeAuftrag(a.slot, { stats, nr: turn, bar: get().hotels[get().hausId].barLevel > 0, last: a });
      get().hausPatch(h => ({
        auftragNr: nr, licht: h.licht + (a.licht ?? 0), booster: { ...h.booster, [a.booster]: h.booster[a.booster] + 1 },
        auftraege: h.auftraege.map(x => (x.uid === uid ? next : x)),
      }));
      return true;
    },
    addGems(n) {
      set(s => ({ gems: s.gems + n }));
    },
    finishComic() {
      set({ seenComic: true });
    },
    tipChance() {
      return TIP_CHANCE + get().bonus('tips');
    },

    /** Rough income per second of one hotel while it runs on its own. */
    estimatedIncomePerSecond(id = get().activeHotel) {
      const def = getHotel(id);
      const h = get().hotels[id];
      if (!h.unlocked) return 0;
      const stars = starsFor(h.totalEarned, def.pm);
      const types = def.guests.filter(t => t.star <= stars);
      const avgMult = types.reduce((s, t) => s + t.mult, 0) / types.length;
      const cycle = STAY_SECONDS + 7;
      const roomBonus = 1 + get().bonus('rooms', id);
      let perSec = h.rooms.reduce((s, lvl) => s + (lvl > 0 ? roomPrice(lvl, def.pm) * roomBonus * avgMult / cycle : 0), 0);
      if (h.barLevel > 0) {
        perSec += drinkPrice(h.barLevel, def.pm) * (1 + get().bonus('bar', id)) * avgMult * 0.5 / cycle
          * h.rooms.filter(Boolean).length;
      }
      if (!h.staff.reception) perSec *= 0.3;
      if (!h.staff.cleaner)   perSec *= 0.5;
      return perSec;
    },

    /** What the HUD shows as "+x/s": active hotel + passive share of the others, boost included. */
    totalIncomePerSecond() {
      const { hotels, activeHotel } = get();
      let perSec = get().estimatedIncomePerSecond(activeHotel);
      for (const def of HOTELS) {
        const h = hotels[def.id];
        if (def.id !== activeHotel && h.unlocked && h.staff.reception) {
          perSec += get().estimatedIncomePerSecond(def.id) * PASSIVE_SHARE;
        }
      }
      return perSec * (get().isBoosted() ? 2 : 1);
    },

    // ── earnings ───────────────────────────────────────────────────────────
    earn(amount, hotelId = get().activeHotel) {
      const gain = Math.round(amount * (get().isBoosted() ? 2 : 1));
      set(s => ({ ...creditCoins(s, hotelId, gain), nightEarned: s.nightEarned + gain }));
      return gain;
    },

    stat(kind, n = 1) {
      set(s => ({ stats: { ...s.stats, [kind]: (s.stats[kind] ?? 0) + n } }));
    },

    spend(cost) {
      if (get().coins < cost) return false;
      set(s => ({ coins: s.coins - cost }));
      return true;
    },

    resetNight() {
      set({ nightEarned: 0 });
    },

    /** Hotels you are not looking at keep earning a share (needs a receptionist). */
    passiveTick(dt) {
      const { hotels, activeHotel } = get();
      let perSec = 0;
      for (const def of HOTELS) {
        const h = hotels[def.id];
        if (def.id === activeHotel || !h.unlocked || !h.staff.reception) continue;
        perSec += get().estimatedIncomePerSecond(def.id) * PASSIVE_SHARE;
      }
      passiveCarry += perSec * dt;
      if (passiveCarry >= 1) {
        const whole = Math.floor(passiveCarry);
        passiveCarry -= whole;
        set(s => ({ coins: s.coins + whole, stats: { ...s.stats, earned: s.stats.earned + whole } }));
      }
    },

    // ── purchases (always on the active hotel) ─────────────────────────────
    unlockRoom(i) {
      const id = get().activeHotel;
      const { rooms } = get().hotels[id];
      // in the dollhouse rooms open with their bed (renovate), not with coins
      if (get().roomCap || rooms[i] > 0 || (i > 0 && rooms[i - 1] === 0)) return false;
      if (!get().spend(roomUnlockCost(i, getHotel(id).pm))) return false;
      patchHotel(id, h => ({ rooms: h.rooms.map((l, j) => (j === i ? 1 : l)) }));
      countUpgrade();
      return true;
    },

    upgradeRoom(i) {
      const id = get().activeHotel;
      const lvl = get().hotels[id].rooms[i];
      if (lvl === 0 || lvl >= ROOM_MAX_LEVEL || lvl >= (get().roomCap?.(i) ?? ROOM_MAX_LEVEL)) return false;
      if (!get().spend(roomUpgradeCost(i, lvl, getHotel(id).pm))) return false;
      patchHotel(id, h => ({ rooms: h.rooms.map((l, j) => (j === i ? l + 1 : l)) }));
      countUpgrade();
      return true;
    },

    upgradeBar() {
      const id = get().activeHotel;
      const lvl = get().hotels[id].barLevel;
      if (lvl >= BAR_MAX_LEVEL) return false;
      if (!get().spend(barUpgradeCost(lvl, getHotel(id).pm))) return false;
      patchHotel(id, () => ({ barLevel: lvl + 1 }));
      countUpgrade();
      return true;
    },

    upgradeReception() {
      const id = get().activeHotel;
      const lvl = get().hotels[id].receptionLevel;
      if (lvl >= RECEPTION_MAX_LEVEL) return false;
      if (!get().spend(receptionUpgradeCost(lvl, getHotel(id).pm))) return false;
      patchHotel(id, () => ({ receptionLevel: lvl + 1 }));
      countUpgrade();
      return true;
    },

    /** Hire (level 0 → 1) or train (level n → n+1) a staff member. */
    upgradeStaff(role) {
      const id = get().activeHotel;
      const h = get().hotels[id];
      const lvl = h.staff[role];
      if (lvl >= STAFF_MAX_LEVEL) return false;
      if (role === 'bar' && h.barLevel === 0) return false;
      const pm = getHotel(id).pm;
      const cost = lvl === 0 ? STAFF_HIRE_COST[role] * pm : staffUpgradeCost(role, lvl, pm);
      if (!get().spend(cost)) return false;
      patchHotel(id, x => ({ staff: { ...x.staff, [role]: lvl + 1 } }));
      countUpgrade();
      return true;
    },

    buyAttraction(slot) {
      const id = get().activeHotel;
      const lvl = get().hotels[id].attractions[slot];
      if (lvl >= ATTRACTION_MAX_LEVEL) return false;
      if (!get().spend(attractionCost(slot, lvl, getHotel(id).pm))) return false;
      patchHotel(id, h => ({ attractions: h.attractions.map((l, j) => (j === slot ? l + 1 : l)) }));
      countUpgrade();
      return true;
    },

    // ── hotels ─────────────────────────────────────────────────────────────
    canUnlockHotel(id) {
      const def = getHotel(id);
      if (!def.unlock || get().hotels[id].unlocked) return false;
      return get().starsOf(def.unlock.hotel) >= def.unlock.stars && get().coins >= def.unlock.coins;
    },

    unlockHotel(id) {
      if (!get().canUnlockHotel(id)) return false;
      get().spend(getHotel(id).unlock.coins);
      patchHotel(id, () => ({ unlocked: true }));
      return true;
    },

    switchHotel(id) {
      if (!get().hotels[id]?.unlocked || id === get().activeHotel) return false;
      set({ activeHotel: id });
      return true;
    },

    // ── gems ───────────────────────────────────────────────────────────────
    buyBoost() {
      if (get().gems < BOOST_COST_GEMS) return false;
      const base = Math.max(Date.now(), get().boostUntil);
      set(s => ({ gems: s.gems - BOOST_COST_GEMS, boostUntil: base + BOOST_SECONDS * 1000 }));
      return true;
    },

    /** Rewarded ad: +4 min of ×2 income, stackable up to 4 h (Codigames-style). */
    adBoost() {
      const now = Date.now();
      const until = Math.min(now + AD_BOOST_CAP_SECONDS * 1000, Math.max(now, get().boostUntil) + AD_BOOST_SECONDS * 1000);
      set({ boostUntil: until });
    },

    /** Rewarded ad in the shop: 10 minutes of income right away (at least 100 × pm). */
    adChest() {
      const pm = getHotel(get().activeHotel).pm;
      const amount = Math.max(100 * pm, Math.floor(get().instantIncome() / 6));
      set(s => ({ coins: s.coins + amount }));
      return amount;
    },

    /** Rewarded ad on the offline popup: collect twice the amount. */
    collectOfflineAd() {
      const off = get().offline;
      if (!off) return;
      set(s => {
        let next = { ...s, offline: null };
        for (const [id, a] of off.perHotel) {
          if (a > 0) next = { ...next, ...creditCoins(next, id, a * 2) };
        }
        return next;
      });
    },

    /** One hour of (estimated) income of all hotels, paid out right now. */
    instantIncome() {
      return Math.floor(HOTELS.reduce((s, h) => s + get().estimatedIncomePerSecond(h.id), 0) * INSTANT_SECONDS);
    },

    buyInstant() {
      if (get().gems < INSTANT_COST_GEMS) return false;
      const amount = get().instantIncome();
      set(s => ({ gems: s.gems - INSTANT_COST_GEMS, coins: s.coins + amount }));
      return true;
    },

    // ── quests ─────────────────────────────────────────────────────────────
    claimQuest(uid) {
      const { quests, stats, questTier } = get();
      const q = quests.find(x => x.uid === uid);
      if (!q || !questDone(q, stats)) return false;
      const others = quests.filter(x => x.uid !== uid);
      const next = makeQuest(stats, questTier + 1, others.map(x => x.kind));
      set(s => ({
        gems:      s.gems + q.reward,
        questTier: s.questTier + 1,
        quests:    s.quests.map(x => (x.uid === uid ? next : x)),
      }));
      return true;
    },

    // ── settings & session ─────────────────────────────────────────────────
    setQuality(quality) {
      set(s => ({ settings: { ...s.settings, quality } }));
    },

    touch() {
      set({ lastSeen: Date.now() });
    },

    /** Called once after hydration / when the app returns to the foreground. */
    computeOffline() {
      const { lastSeen } = get();
      if (!lastSeen) return;
      const away = Math.min(OFFLINE_CAP_SECONDS, (Date.now() - lastSeen) / 1000);
      if (away < OFFLINE_MIN_SECONDS) return;
      const perHotel = HOTELS.map(h => [h.id, Math.floor(get().estimatedIncomePerSecond(h.id) * away * 0.5)]);
      const amount = perHotel.reduce((s, [, a]) => s + a, 0);
      if (amount > 0) set({ offline: { seconds: away, amount, perHotel } });
    },

    collectOffline(double) {
      const off = get().offline;
      if (!off) return;
      if (double && get().gems < 5) return;
      const factor = double ? 2 : 1;
      set(s => {
        let next = { ...s, offline: null };
        for (const [id, a] of off.perHotel) {
          if (a > 0) next = { ...next, ...creditCoins(next, id, a * factor) };
        }
        return { ...next, gems: next.gems - (double ? 5 : 0) };
      });
    },

    dismissStarUp() {
      set({ starUp: null });
    },

    finishTutorial() {
      set({ seenTutorial: true });
    },

    resetGame() {
      setzeHaus('nachtruh');
      set({ ...initialState(), settings: get().settings, offline: null, starUp: null, lastSeen: Date.now() });
    },
  };
}, {
  name:    'spukhotel-save-v1',
  version: 2,
  storage: createJSONStorage(() => storage),
  partialize: ({ offline, starUp, roomCap, ...rest }) =>
    Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')),
  /** v0 (single hotel) → v2: move the old hotel into hotels.nachtruh. */
  migrate: (old, version) => {
    if (version >= 2 || !old) return old;
    const base = initialState();
    const staff = old.staff ?? {};
    return {
      ...base,
      coins:        old.coins ?? base.coins,
      gems:         old.gems ?? base.gems,
      nightEarned:  old.nightEarned ?? 0,
      boostUntil:   old.boostUntil ?? 0,
      lastSeen:     old.lastSeen ?? 0,
      seenTutorial: old.seenTutorial ?? false,
      hotels: {
        ...base.hotels,
        nachtruh: {
          ...base.hotels.nachtruh,
          rooms:          old.rooms ?? base.hotels.nachtruh.rooms,
          barLevel:       old.barLevel ?? 0,
          receptionLevel: old.receptionLevel ?? 1,
          staff:          { reception: staff.skelett ? 1 : 0, cleaner: staff.zombie ? 1 : 0, bar: staff.hexe ? 1 : 0 },
          totalEarned:    old.totalEarned ?? 0,
        },
      },
    };
  },
  /** Hotels or stats added later must appear in older saves too. */
  merge: (persisted, current) => {
    const merged = { ...current, ...persisted };
    merged.hotels = Object.fromEntries(HOTELS.map(h => {
      const hs = { ...makeHotelState(h.id), ...(persisted?.hotels?.[h.id] ?? {}) };
      // hotels that grew a wing get their new (locked) rooms appended
      hs.rooms = h.rooms.map((_, i) => hs.rooms[i] ?? 0);
      return [h.id, hs];
    }));
    merged.stats = { ...emptyStats(), ...(persisted?.stats ?? {}) };
    merged.settings = { ...current.settings, ...(persisted?.settings ?? {}) };
    merged.haus = { ...current.haus, ...(persisted?.haus ?? {}) };
    merged.hausId = persisted?.hausId ?? 'nachtruh';
    merged.haeuser = persisted?.haeuser ?? {};
    setzeHaus(merged.hausId);
    merged.roomCap = current.roomCap;
    merged.event = { ...current.event, ...(persisted?.event ?? {}) };
    // players from before the comic intro have seen the story already
    if (persisted && persisted.seenComic === undefined) merged.seenComic = Boolean(persisted.seenTutorial);
    return merged;
  },
}));

export default useHotel;
