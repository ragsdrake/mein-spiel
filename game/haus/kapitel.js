/**
 * game/haus/kapitel.js
 * The thread through the game: eight chapters. Each names two or three goals
 * that are ordinary play, and ends with a page of the story.
 */
import { TOTAL_STEPS, doneSteps, stepsOf } from './herrichten';
import { genommen } from './sonnenhotel';

const raum = (area, n) => (h) => Math.min(n, stepsOf(h.renov, area)) / n;
export const KAPITEL = [
  { titel: 'Ein Licht im Sturm', bild: 'knochenbert',
    ziele: [['Fang dein erstes Irrlicht', h => Math.min(1, h.level)], ['Richte Gruft 2 her', raum('gruft2', 2)]],
    ende: '„Zwei Zimmer!“, klappert Knochenbert. „Vor hundert Jahren waren es zweihundert Gäste pro Nacht. Aber zwei Zimmer sind genau doppelt so viel wie gestern.“' },
  { titel: 'Der Sturm zieht ab', bild: 'modrine',
    ziele: [['Hol den Mond zurück', raum('haus', 1)], ['Öffne die Mondschein-Suite', raum('mondschein', 2)]],
    ende: 'Der Mond scheint durch das runde Fenster. Auf der anderen Straßenseite zieht jemand hastig die Vorhänge zu. Herr Sonnenschein hat bemerkt, dass bei uns wieder Licht brennt.' },
  { titel: 'Wir haben geöffnet!', bild: 'kathi',
    ziele: [['Räum den Empfang auf', raum('empfang', 1)], ['Räum die Bar auf', raum('bar', 1)], ['Verjage Herrn Sonnenschein', h => Math.min(1, h.chases)]],
    ende: 'Kessel-Kathi hängt ein Schild an die Tür: „Geöffnet. Von Mitternacht bis Morgengrauen.“ Dann schaut sie grinsend hinüber. „Und wenn wir IHN mal besuchen?“' },
  { titel: 'Besuch im Sonnenhotel', bild: 'sonnenschein-angst',
    ziele: [['Spuke im ersten Zimmer drüben', h => Math.min(1, genommen(h))], ['Richte 14 Dinge her', h => Math.min(1, doneSteps(h.renov) / 14)]],
    ende: 'Knips-Klaus rennt im Schlafanzug über die Straße. Auf seinem letzten Foto ist nur eine offene Tür zu sehen. Und zwei leuchtende Augen.' },
  { titel: 'Ein Dach über dem Schädel', bild: 'ritter-froh',
    ziele: [['Flick das Dach', raum('haus', 3)], ['Öffne die Turmkammer', raum('turm', 2)], ['Übernimm 3 Zimmer drüben', h => Math.min(3, genommen(h)) / 3]],
    ende: 'Zum ersten Mal seit der Sturmnacht spielt die Orgel. Drei Oktaven zu tief und ein bisschen falsch. Niemand hat je etwas Schöneres gehört.' },
  { titel: 'Königlicher Besuch', bild: 'koenigin-muede',
    ziele: [['Öffne die Königsgruft', raum('koenigsgruft', 2)], ['Übernimm 5 Zimmer drüben', h => Math.min(5, genommen(h)) / 5]],
    ende: 'Die Königin betritt das Haus und nickt. Einmal. „Es zieht nicht mehr“, sagt sie. Knochenbert weint vor Glück. Wie, weiß niemand, er hat keine Augen.' },
  { titel: 'Die letzte Nacht', bild: 'graf-buh',
    ziele: [['Übernimm das ganze Hotel Sonnenschein', h => genommen(h) / 8]],
    ende: 'Im Hotel Sonnenschein gehen alle Lampen aus. Dann geht eine Kerze an. Und noch eine. „Hotel Schauerschein“ steht jetzt auf dem Dach. Es gehört den Geistern.' },
  { titel: 'Die beste Adresse der Nachtwelt', bild: 'koenigin-froh',
    ziele: [['Bring das ganze Haus zum Leuchten', h => doneSteps(h.renov) / TOTAL_STEPS]],
    ende: 'Alle Fenster leuchten. Im Briefkasten liegt eine schwarze Karte mit rotem Siegel: „Sehr geehrtes Spukhotel, meine Burg hat 99 Zimmer und keinen einzigen Gast. Hilfe! Hochachtungsvoll, Dracula.“' },
];
export const KAPITEL_KRISTALLE = 8;
export const kapitelVon = (h) => KAPITEL[h.kapitel ?? 0] ?? null;
export const kapitelStand = (h) => { const k = kapitelVon(h); return k ? k.ziele.map(([text, wert]) => ({ text, wert: wert(h) })) : []; };
export const kapitelFertig = (h) => { const s = kapitelStand(h); return s.length > 0 && s.every(z => z.wert >= 1); };
