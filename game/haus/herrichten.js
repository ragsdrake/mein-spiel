/**
 * game/haus/herrichten.js
 * A stormy night has wrecked the house; only Gruft 1 is whole
 * (in the castle: the dungeon cell). Every puzzle
 * won catches a will-o'-the-wisp ("Irrlicht"), and those clear the debris and
 * bring the colour back, four steps per area. A guest room opens with its bed (step 2), and every
 * step lets the room grow two levels further.
 */

export const STEPS = 4;
/** The step that brings the bed: from here on guests can stay. */
export const BED = 2;

const NACHTRUH = {
  areas: {
    gruft1:       { name: 'Gruft 1',            room: 0, steps: ['Wände und Boden', 'Sargbett', 'Kerzen', 'Bilder und Teppich'] },
    gruft2:       { name: 'Gruft 2',            room: 1, steps: ['Schleimtapete', 'Grabsteinbett', 'Pilzlampe', 'Regale und Pfütze'] },
    mondschein:   { name: 'Mondschein-Suite',   room: 2, steps: ['Sternenwand', 'Himmelbett', 'Laterne', 'Fernrohr'] },
    spinnweben:   { name: 'Spinnweben-Zimmer',  room: 3, steps: ['Rote Tapete', 'Netzbett', 'Nachtlicht', 'Spinne Berta'] },
    turm:         { name: 'Turmkammer',         room: 4, steps: ['Turmmauer', 'Hängebett', 'Turmlaterne', 'Bücherturm'] },
    koenigsgruft: { name: 'Königsgruft',        room: 5, steps: ['Säulen und Mauer', 'Goldsarg', 'Kronleuchter', 'Krone und Schatz'] },
    bibliothek:   { name: 'Flüster-Bibliothek', room: 6, steps: ['Regale und Tapete', 'Buchbett', 'Leselampen', 'Fliegende Bücher'] },
    nebelbad:     { name: 'Nebelbad',           room: 7, steps: ['Rosa Kacheln', 'Badewannenbett', 'Kerzen', 'Spiegel und Ente'] },
    empfang:      { name: 'Empfang',            steps: ['Treppenhaus', 'Kürbistresen', 'Laternen', 'Schlüsselbrett'] },
    bar:          { name: 'Nebeltee-Bar',       steps: ['Kellerwand', 'Theke', 'Nebelkessel', 'Zauberflaschen'] },
    haus:         { name: 'Haus und Garten',    steps: ['Nacht und Vollmond', 'Fassade', 'Dach und Orgel', 'Vorgarten'] },
  },
  /** The order in which jobs come up: [area, wisps]. Three are on offer at a time. */
  plan: [
    ['gruft2', 1], ['gruft2', 1], ['haus', 1], ['mondschein', 1], ['mondschein', 1], ['empfang', 1],
    ['gruft2', 1], ['spinnweben', 1], ['spinnweben', 1], ['bar', 1], ['gruft1', 1], ['mondschein', 1],
    ['haus', 2], ['turm', 2], ['turm', 2], ['empfang', 2], ['spinnweben', 2], ['gruft2', 2],
    ['bibliothek', 2], ['haus', 2], ['bibliothek', 2], ['mondschein', 2], ['bar', 2], ['spinnweben', 2],
    ['koenigsgruft', 2], ['koenigsgruft', 3], ['turm', 2], ['empfang', 2], ['nebelbad', 2], ['nebelbad', 3],
    ['bar', 2], ['bibliothek', 2], ['koenigsgruft', 2], ['haus', 3], ['nebelbad', 2], ['turm', 2],
    ['empfang', 2], ['bibliothek', 2], ['bar', 2], ['nebelbad', 2], ['koenigsgruft', 3],
  ],
  /** What the storm left standing. */
  start: { gruft1: 3 },
};
const DRACULA = {
  areas: {
    kerker:       { name: 'Kerkerzelle',        room: 0, steps: ['Kerkermauer', 'Strohsarg', 'Kerzen', 'Ketten und Maus'] },
    rot:          { name: 'Rote Kammer',        room: 1, steps: ['Rote Tapete', 'Samtsarg', 'Leuchter', 'Grammofon und Spiegel'] },
    ahnen:        { name: 'Ahnengalerie',       room: 2, steps: ['Grüne Tapete', 'Ruhesofa', 'Kronleuchter', 'Ahnenbilder'] },
    loft:         { name: 'Fledermaus-Loft',    room: 3, steps: ['Lila Bretter', 'Kistenbett', 'Pilzlampe', 'Hängestange'] },
    turmgemach:   { name: 'Turmgemach',         room: 4, steps: ['Blaue Mauer', 'Mondwiege', 'Kerze', 'Käfig und Bücher'] },
    suite:        { name: 'Draculas Suite',     room: 5, steps: ['Schwarze Tapete', 'Flügelsarg', 'Goldleuchter', 'Kronen und Schädel'] },
    blutmond:     { name: 'Blutmond-Kammer',    room: 6, steps: ['Sternbilder', 'Mondbett', 'Planetenlampe', 'Fernrohr'] },
    nachtfluegel: { name: 'Nachtflügel-Suite',  room: 7, steps: ['Goldtapete', 'Klavierbett', 'Leuchter', 'Geige und Noten'] },
    empfang:      { name: 'Burghalle',          steps: ['Treppe und Mauer', 'Steintresen', 'Fackeln', 'Schlüssel und Rüstung'] },
    bar:          { name: 'Blutwein-Keller',    steps: ['Kellergewölbe', 'Weintheke', 'Fackeln', 'Fässer und Flaschen'] },
    haus:         { name: 'Burg und Garten',    steps: ['Nacht und Blutmond', 'Burgmauer', 'Türme und Zinnen', 'Rosengarten'] },
  },
  plan: [
    ['rot', 1], ['rot', 1], ['haus', 1], ['ahnen', 1], ['ahnen', 1], ['empfang', 1],
    ['bar', 1], ['rot', 1], ['loft', 1], ['loft', 1], ['kerker', 1], ['ahnen', 1],
    ['haus', 2], ['turmgemach', 2], ['turmgemach', 2], ['empfang', 2], ['loft', 2], ['rot', 2],
    ['blutmond', 2], ['haus', 2], ['blutmond', 2], ['ahnen', 2], ['bar', 2], ['loft', 2],
    ['suite', 2], ['suite', 3], ['turmgemach', 2], ['empfang', 2], ['nachtfluegel', 2], ['nachtfluegel', 3],
    ['bar', 2], ['blutmond', 2], ['suite', 2], ['haus', 3], ['nachtfluegel', 2], ['turmgemach', 2],
    ['empfang', 2], ['blutmond', 2], ['bar', 2], ['nachtfluegel', 2], ['suite', 3],
  ],
  start: { kerker: 3 },
};
const HAEUSER = Object.fromEntries(Object.entries({ nachtruh: NACHTRUH, dracula: DRACULA }).map(([id, { areas: AREAS, plan: PLAN, start: START }]) => {
  const n = { ...START }, AREA_IDS = Object.keys(AREAS);
  return [id, {
    AREAS, AREA_IDS, START, ROOM_AREA: AREA_IDS.filter(a => AREAS[a].room !== undefined),
    JOBS: PLAN.map(([area, cost]) => { const step = n[area] ?? 0; n[area] = step + 1; return { area, step, cost, name: AREAS[area].steps[step], key: `${area}-${step}` }; }),
  }];
}));
/** Always the open house, as in data.js. */
export let { AREAS, AREA_IDS, START, ROOM_AREA, JOBS } = HAEUSER.nachtruh;
export function setHaus(id) { ({ AREAS, AREA_IDS, START, ROOM_AREA, JOBS } = HAEUSER[id]); }
export const TOTAL_STEPS = AREA_IDS.length * STEPS;

export const stepsOf = (renov, area) => renov[area] ?? 0;
/** Works for any house: `renov` only holds its own areas. */
export const doneSteps = (renov) => Object.values(renov).reduce((n, k) => n + k, 0);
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

/** Highest level a guest room can have with its present furniture. The first room starts furnished, so it waits for its last step. */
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
