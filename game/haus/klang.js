/**
 * The rules (game/haus/sim.js) call `laut` when something is worth hearing.
 * app/haus.js connects it to the sound player; the pace simulation in
 * tools/haus leaves it silent.
 */
export const klang = { play: () => {} };
export const laut = (name, opts) => klang.play(name, opts);
