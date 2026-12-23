/**
 * game/haus/haeuser.js
 * Which dollhouse is open. The rule files keep one set of tables per house
 * and export the current one; this switches them all together. Pictures are
 * not known here (tools/haus runs the rules without them): the screen adds
 * its own switch with beiWechsel().
 */
import * as auftraege from './auftraege';
import * as data from './data';
import * as herrichten from './herrichten';
import * as kapitel from './kapitel';
import * as level from '../raetsel/level';
import * as stories from './stories';

const mit = [];
export function setzeHaus(id) {
  for (const m of [data, herrichten, kapitel, auftraege, level, stories]) m.setHaus(id);
  mit.forEach(f => f(id));
}
export function beiWechsel(f) { mit.push(f); f(data.HAUS); }

/** What the first look at the castle costs: chapters of Nachtruh, stars and coins (coins and stars: game/hotels.js). */
export { BRIEF_AB } from './kapitel';
