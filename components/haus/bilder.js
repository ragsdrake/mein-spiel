/**
 * All pictures of the dollhouses. Figures and film stills are there for both
 * houses at once; HOUSE, SCHRITTE, … always belong to the open one and are
 * swapped together with the rules (game/haus/haeuser.js).
 */
import * as burg from '../../assets/burg';
import { SCHRITTE as burgSchritte } from '../../assets/burg/schritte';
import { STILE as burgStile } from '../../assets/burg/stile';
import { TRUEMMER as burgTruemmer } from '../../assets/burg/truemmer';
import * as haus from '../../assets/haus';
import { SCHRITTE as hausSchritte } from '../../assets/haus/schritte';
import { STILE as hausStile } from '../../assets/haus/stile';
import { TRUEMMER as hausTruemmer } from '../../assets/haus/truemmer';
import { beiWechsel } from '../../game/haus/haeuser';

export { MORGEN as MORGENHIMMEL, STRAHL, VORHANG } from '../../assets/burg/vorhang';
export const FIGURES = { ...haus.FIGURES, ...burg.FIGURES };
export const FILM = { ...haus.FILM, ...burg.FILM };

const HAEUSER = {
  nachtruh: {
    HOUSE: haus.HOUSE, SCHRITTE: hausSchritte, STILE: hausStile, TRUEMMER: hausTruemmer,
    // where the wisp lands for the four steps that belong to the whole house
    FLUGZIEL: [[690, 300], [540, 1090], [380, 380], [560, 1800]],
    PERSONAL: { reception: ['knochenbert', 'Knochenbert'], cleaner: ['modrine', 'Modrine'], bar: ['kathi', 'Kathi'], traurig: 'gespenst-muede' },
  },
  dracula: {
    HOUSE: burg.HOUSE, SCHRITTE: burgSchritte, STILE: burgStile, TRUEMMER: burgTruemmer,
    FLUGZIEL: [[540, 250], [540, 1070], [250, 320], [380, 1800]],
    PERSONAL: { reception: ['igor', 'Igor'], cleaner: ['schrubbel', 'Schrubbel'], bar: ['vlad', 'Vlad'], traurig: 'fledermaus-muede' },
  },
};
export let { HOUSE, SCHRITTE, STILE, TRUEMMER, FLUGZIEL, PERSONAL } = HAEUSER.nachtruh;
beiWechsel((id) => { ({ HOUSE, SCHRITTE, STILE, TRUEMMER, FLUGZIEL, PERSONAL } = HAEUSER[id]); });
