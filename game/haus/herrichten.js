/**
 * game/haus/herrichten.js
 * A stormy night has wrecked the house; only Gruft 1 is whole. Every puzzle
 * won catches a will-o'-the-wisp ("Irrlicht"), and those clear the debris and
 * bring the colour back, four steps per area. A guest room opens with its bed (step 2), and every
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
  ['gruft2', 1], ['gruft2', 1], ['haus', 1], ['mondschein', 1], ['mondschein', 1], ['empfang', 1],
  ['gruft2', 1], ['spinnweben', 1], ['spinnweben', 1], ['bar', 1], ['gruft1', 1], ['mondschein', 1],
  ['haus', 2], ['turm', 2], ['turm', 2], ['empfang', 2], ['spinnweben', 2], ['gruft2', 2],
  ['koenigsgruft', 2], ['haus', 2], ['mondschein', 2], ['bar', 2], ['koenigsgruft', 3], ['spinnweben', 2],
  ['turm', 2], ['empfang', 2], ['bar', 2], ['koenigsgruft', 2], ['haus', 3], ['turm', 2],
  ['empfang', 2], ['bar', 2], ['koenigsgruft', 3],
];
/** What the storm left standing. */
export const START = { gruft1: 3 };
const JOBS = (() => {
  const n = { ...START };
  return PLAN.map(([area, cost]) => { const step = n[area] ?? 0; n[area] = step + 1; return { area, step, cost, name: AREAS[area].steps[step], key: `${area}-${step}` }; });
})();
export const TOTAL_STEPS = AREA_IDS.length * STEPS;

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

/** Highest level a guest room can have with its present furniture. Gruft 1 starts furnished, so it waits for its last step. */
export const levelCap = (renov, room) => { const n = stepsOf(renov, ROOM_AREA[room]); return room === 0 ? (n >= STEPS ? 11 : 5) : 3 + 2 * n; };
/** Guests pay 5 % more per finished step of their room. */
export const COMFORT = 0.05;
export const comfortOf = (renov, room) => 1 + COMFORT * stepsOf(renov, ROOM_AREA[room]);

/** Coins for a puzzle won: about half a minute of income, plus the moves left. */
export const puzzleCoins = (perSecond, movesLeft) => Math.round(Math.max(60, perSecond * 30) * (1 + Math.min(10, movesLeft) * 0.05));
export const MORE_MOVES = { moves: 5, gems: 5 };
/** Wisps for a win: the first puzzle opens the second room at once. */
export const wispsFor = (level) => (level === 0 ? 2 : 1);
/** Winning streak: special stones at the start of the next puzzle. A loss takes one step, not all of them. */
export const SERIE = [[], ['besenH'], ['besenH', 'kessel'], ['besenV', 'kessel', 'kugel']];
export const serieNach = (serie, won) => Math.max(0, Math.min(SERIE.length - 1, serie + (won ? 1 : -1)));

/** Colours to choose from (assets/haus/stile.js): a, b are free, the third is the fine one. */
export const STIL_NAMEN = ['Klassisch', 'Verwunschen', 'Prunkvoll'];
export const STIL_IDS = ['a', 'b', 'c'];
export const STIL_GEMS = 6;
