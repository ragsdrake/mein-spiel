/**
 * game/haus/laden.js
 * What the shop offers for real money. Every item says exactly what is inside;
 * no loot boxes and no coin packs, so nobody can buy past the game itself.
 * The buttons are test purchases: before release `kaufe` must wait for the
 * store's receipt (expo-iap or RevenueCat, needs a development build).
 */
export const WAREN = [
  { id: 'start',      name: 'Starterpaket',      preis: '2,99 €', icon: 'gift',            farbe: '#ffc94a', gems: 60, booster: 3, einmal: true, text: '60 Kristalle und je 3 Helfer fürs Rätsel. Nur einmal.' },
  { id: 'ohnevideo',  name: 'Nie wieder Videos', preis: '4,99 €', icon: 'movie-open-off',  farbe: '#6dff9e', einmal: true, text: 'Alle Video-Belohnungen sofort, für immer.' },
  { id: 'beutel',     name: 'Kristallbeutel',    preis: '1,99 €', icon: 'sack',            farbe: '#c79bff', gems: 40, text: '40 Kristalle' },
  { id: 'truhe',      name: 'Kristalltruhe',     preis: '4,99 €', icon: 'treasure-chest',  farbe: '#c79bff', gems: 120, text: '120 Kristalle' },
];
/** Helpers for the puzzle: free every few hours, or for crystals. */
export const HELFER_STUNDEN = 4;
export const HELFER_PACK = { gems: 12, n: 2 };
