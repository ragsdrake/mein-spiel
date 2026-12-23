/**
 * game/haus/herrichten.js
 * Herr Sonnenschein has painted the whole house grey. Every puzzle won
 * catches a will-o'-the-wisp ("Irrlicht"), and those bring the colour back,
 * four steps per area. A guest room opens with its bed (step 2), and every
 * step lets the room grow two levels further.
 */

export const AREAS = {
  gruft1:       { name: 'Gruft 1',            room: 0, steps: ['Wände und Boden', 'Sargbett', 'Kerzen', 'Bilder und Teppich'] },
  gruft2:       { name: 'Gruft 2',            room: 1, steps: ['Schleimtapete', 'Grabsteinbett', 'Pilzlampe', 'Regale und Pfütze'] },
  mondschein:   { name: 'Mondschein-Suite',   room: 2, steps: ['Sternenwand', 'Himmelbett', 'Laterne', 'Fernrohr'] },
  spinnweben:   { name: 'Spinnweben-Zimmer',  room: 3, steps: ['Rote Tapete', 'Netzbett', 'Nachtlicht', 'Spinne Berta'] },
  turm:         { name: 'Turmkammer',         room: 4, steps: ['Turmmauer', 'Hängebett', 'Turmlaterne', 'Bücherturm'] },
  koenigsgruft: { name: 'Königsgruft',        room: 5, steps: ['Säulen und Mauer', 'Goldsarg', 'Kronleuchter', 'Krone und Schatz'] },
  empfang:      { name: 'Empfang',            steps: ['Treppenhaus', 'Kürbistresen', 'Laternen', 'Schlüsselbrett'] },
  bar:          { name: 'Nebeltee-Bar',       steps: ['Kellerwand', 'Theke', 'Nebelkessel', 'Zauberflaschen'] },
  haus:         { name: 'Haus und Garten',    steps: ['Nacht und Vollmond', 'Fassade', 'Dach und Orgel', 'Vorgarten'] },
};
export const AREA_IDS = Object.keys(AREAS);
export const ROOM_AREA = AREA_IDS.filter(id => AREAS[id].room !== undefined);
export const STEPS = 4;
/** The step that brings the bed: from here on guests can stay. */
export const BED = 2;

/** The order in which jobs come up: [area, wisps]. Three are on offer at a time. */
export const PLAN = [
  ['gruft1', 1], ['mondschein', 1], ['mondschein', 1], ['haus', 1], ['gruft1', 1], ['gruft2', 1],
  ['spinnweben', 1], ['spinnweben', 1], ['empfang', 1], ['gruft2', 1], ['mondschein', 1], ['bar', 1],
  ['turm', 2], ['haus', 2], ['gruft1', 1], ['turm', 2], ['empfang', 2], ['spinnweben', 2],
  ['gruft2', 2], ['koenigsgruft', 2], ['mondschein', 2], ['bar', 2], ['koenigsgruft', 3], ['gruft1', 2],
  ['haus', 2], ['spinnweben', 2], ['turm', 2], ['empfang', 2], ['bar', 2], ['gruft2', 2],
  ['koenigsgruft', 2], ['haus', 3], ['turm', 2], ['empfang', 2], ['bar', 2], ['koenigsgruft', 3],
];
const JOBS = (() => {
  const n = {};
  return PLAN.map(([area, cost]) => { const step = n[area] ?? 0; n[area] = step + 1; return { area, step, cost, name: AREAS[area].steps[step], key: `${area}-${step}` }; });
})();
export const TOTAL_STEPS = JOBS.length;

export const stepsOf = (renov, area) => renov[area] ?? 0;
export const doneSteps = (renov) => AREA_IDS.reduce((n, a) => n + stepsOf(renov, a), 0);
/** The next jobs, at most one per area. */
export function openJobs(renov, max = 3) {
  const out = [];
  for (const j of JOBS) {
    if (stepsOf(renov, j.area) !== j.step || out.some(o => o.area === j.area)) continue;
    out.push(j);
    if (out.length === max) break;
  }
  return out;
}
export const nextJobOf = (renov, area) => JOBS.find(j => j.area === area && j.step === stepsOf(renov, area)) ?? null;

/** Crystals for a step outside the guest rooms. */
export const EYE_GEMS = 2;

/** Highest level a guest room can have with its present furniture. */
export const levelCap = (renov, room) => 3 + 2 * stepsOf(renov, ROOM_AREA[room]);
/** Guests pay 5 % more per finished step of their room. */
export const COMFORT = 0.05;
export const comfortOf = (renov, room) => 1 + COMFORT * stepsOf(renov, ROOM_AREA[room]);

/** Coins for a puzzle won: about half a minute of income, plus the moves left. */
export const puzzleCoins = (perSecond, movesLeft) => Math.round(Math.max(60, perSecond * 30) * (1 + Math.min(10, movesLeft) * 0.05));
export const MORE_MOVES = { moves: 5, gems: 5 };
