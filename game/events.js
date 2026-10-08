/**
 * game/events.js
 * Live events: one limited-time event is always running. They rotate every
 * 48 hours on a fixed calendar (the same for every player, no server
 * needed), change the rules a little, spawn collectibles in the hotel and
 * pay out milestone rewards. Progress is kept per event run (`key`).
 */

export const EVENT_HOURS = 48;
const PERIOD = EVENT_HOURS * 3600 * 1000;
/** first period starts at this moment (UTC) */
const EPOCH = Date.UTC(2026, 0, 1);

export const EVENTS = [
  {
    id: 'vollmond', name: 'Vollmondnacht', icon: 'moon-full', color: '#f6c85e', dark: '#c48a1e',
    item: 'moon', itemName: 'Mondtaler',
    text: 'Der Vollmond lockt zahlende Nachtschwärmer an: Zimmer bringen doppelt so viel ein.',
    bonus: { rooms: 1.0 },
  },
  {
    id: 'kuerbisfest', name: 'Kürbisfest', icon: 'halloween', color: '#f49a62', dark: '#c45a1e',
    item: 'pumpkin', itemName: 'Leuchtkürbisse',
    text: 'Überall im Hotel leuchten Kürbisse – sammle sie ein! Gäste geben öfter Trinkgeld.',
    bonus: { tips: 0.15 }, items: 2,
  },
  {
    id: 'parade', name: 'Geisterparade', icon: 'ghost', color: '#a8a0f0', dark: '#5a4ab8',
    item: 'lantern', itemName: 'Paradelaternen',
    text: 'Die große Parade zieht vorbei: Gäste kommen doppelt so schnell.',
    bonus: { spawn: 0.5 },
  },
  {
    id: 'happyhour', name: 'Blutmond-Happy-Hour', icon: 'glass-cocktail', color: '#f07a8e', dark: '#b0304a',
    item: 'bottle', itemName: 'Zaubertränke',
    text: 'An der Bar fließt der Nebeltee: Getränke bringen dreifachen Umsatz.',
    bonus: { bar: 2.0 },
  },
];

/** Points for collecting an item and for each paying guest during an event. */
export const ITEM_POINTS = 5;
export const PAY_POINTS = 1;

/** Milestones of every event run. */
export const MILESTONES = [
  { points: 25, reward: { gems: 5 }, label: '5 Edelsteine' },
  { points: 75, reward: { boost: 1 }, label: '×2-Boost (5 Min.)' },
  { points: 150, reward: { gems: 15 }, label: '15 Edelsteine' },
  { points: 250, reward: { cash: 600 }, label: '10 Minuten Einnahmen' },
  { points: 400, reward: { gems: 40, trophy: 1 }, label: '40 Edelsteine + Trophäe' },
];

/** The event running at `now` (ms). */
export function currentEvent(now = Date.now()) {
  const n = Math.floor((now - EPOCH) / PERIOD);
  const def = EVENTS[((n % EVENTS.length) + EVENTS.length) % EVENTS.length];
  const start = EPOCH + n * PERIOD;
  return { ...def, key: `${def.id}-${n}`, start, end: start + PERIOD };
}

export function nextEvent(now = Date.now()) {
  return currentEvent(currentEvent(now).end + 1000);
}

/** "1T 4Std" / "3Std 12Min" / "8Min" */
export function formatLeft(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), min = m % 60;
  if (d) return `${d}T ${h}Std`;
  if (h) return `${h}Std ${min}Min`;
  return `${min}Min`;
}
