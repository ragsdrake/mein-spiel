/**
 * game/haus/kapitel.js
 * The thread through the game: eight chapters per house. Each names two or three goals
 * that are ordinary play, and ends with a page of the story.
 */
import { TOTAL_STEPS, doneSteps, stepsOf } from './herrichten';
import { genommen } from './sonnenhotel';

const raum = (area, n) => (h) => Math.min(n, stepsOf(h.renov, area)) / n;
const NACHTRUH = [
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
    ziele: [['Öffne die Flüster-Bibliothek', raum('bibliothek', 2)], ['Öffne die Königsgruft', raum('koenigsgruft', 2)], ['Übernimm 5 Zimmer drüben', h => Math.min(5, genommen(h)) / 5]],
    ende: 'Die Königin betritt das Haus und nickt. Einmal. „Es zieht nicht mehr“, sagt sie. Dann reicht sie Knochenbert eine schwarze Karte mit rotem Siegel. „Die lag im Briefkasten. Meine Burg hat 99 Zimmer und keinen einzigen Gast. Hilfe! Dracula.“' },
  { titel: 'Die letzte Nacht', bild: 'graf-buh',
    ziele: [['Öffne das Nebelbad', raum('nebelbad', 2)], ['Übernimm das ganze Hotel Sonnenschein', h => genommen(h) / 8]],
    ende: 'Im Hotel Sonnenschein gehen alle Lampen aus. Dann geht eine Kerze an. Und noch eine. „Hotel Schauerschein“ steht jetzt auf dem Dach. Es gehört den Geistern.' },
  { titel: 'Die beste Adresse der Nachtwelt', bild: 'koenigin-froh',
    ziele: [['Bring das ganze Haus zum Leuchten', h => doneSteps(h.renov) / TOTAL_STEPS]],
    ende: 'Alle Fenster leuchten. Knochenbert weint vor Glück. Wie, weiß niemand, er hat keine Augen. Im Gästebuch steht ein neuer Satz: „Hier spukt es am schönsten.“' },
];
const DRACULA = [
  { titel: 'Eine Zelle ist noch frei', bild: 'igor',
    ziele: [['Fang ein Irrlicht für die Burg', h => Math.min(1, h.level)], ['Richte die Rote Kammer her', raum('rot', 2)]],
    ende: 'Diener Igor führt Buch: „Gäste gestern: null. Gäste heute: einer.“ Er unterstreicht die Eins dreimal. Dann bricht der Bleistift ab, vor lauter Aufregung.' },
  { titel: 'Vorhang zu!', bild: 'lehrling-froh',
    ziele: [['Hol den Blutmond zurück', raum('haus', 1)], ['Öffne die Ahnengalerie', raum('ahnen', 2)], ['Überstehe 2 Morgen ganz im Dunkeln', h => Math.min(2, h.dunkel ?? 0) / 2]],
    ende: 'Zum ersten Mal seit Jahren schläft die ganze Burg bis zum Abend durch. Nur der Lehrling ist wach. Er sucht seine Sonnenbrille, für alle Fälle.' },
  { titel: 'Der Mann mit dem Koffer', bild: 'hering',
    ziele: [['Räum die Burghalle auf', raum('empfang', 1)], ['Räum den Blutwein-Keller auf', raum('bar', 1)], ['Verjage Van Hering', h => Math.min(1, h.chases)]],
    ende: 'Van Hering rennt den Berg hinunter und verliert dabei seinen Koffer. Darin: elf Knoblauchzöpfe, ein Butterbrot und ein Foto von Graf Dracula. Mit Herzchen drauf.' },
  { titel: 'Wer hängt denn da?', bild: 'fledermaus-froh',
    ziele: [['Öffne das Fledermaus-Loft', raum('loft', 2)], ['Richte 14 Dinge her', h => Math.min(1, doneSteps(h.renov) / 14)], ['Überstehe 5 Morgen ganz im Dunkeln', h => Math.min(5, h.dunkel ?? 0) / 5]],
    ende: 'Eine Reisegruppe Fledermäuse hat gebucht. Vierzig Gäste, ein Zimmer, kein Bett. „Wir hängen gern ab“, sagen sie im Chor. Igor rechnet nach und lächelt.' },
  { titel: 'Türme in den Wolken', bild: 'werwolf-froh',
    ziele: [['Deck die Türme neu', raum('haus', 3)], ['Öffne das Turmgemach', raum('turmgemach', 2)], ['Verjage Van Hering 4-mal', h => Math.min(4, h.chases) / 4]],
    ende: 'Vom höchsten Turm sieht man bis zum Spukhotel. Dort winkt jemand mit einem Knochen. Es ist sein eigener.' },
  { titel: 'Besuch von der Verwandtschaft', bild: 'graefin-buh',
    ziele: [['Öffne die Blutmond-Kammer', raum('blutmond', 2)], ['Schmücke die Ahnengalerie fertig', raum('ahnen', 4)], ['Richte 24 Dinge her', h => Math.min(1, doneSteps(h.renov) / 24)]],
    ende: 'Die Gräfin betrachtet die Ahnenbilder und seufzt. „Die Nase haben wir alle von Onkel Vlad.“ Onkel Vlad schenkt gerade Blutwein nach und tut, als hätte er nichts gehört.' },
  { titel: 'Der Hausherr kehrt heim', bild: 'dracula-muede',
    ziele: [['Öffne Draculas Suite', raum('suite', 2)], ['Öffne die Nachtflügel-Suite', raum('nachtfluegel', 2)], ['Überstehe 12 Morgen ganz im Dunkeln', h => Math.min(12, h.dunkel ?? 0) / 12]],
    ende: 'Graf Dracula steht in seiner Suite und sagt lange nichts. Dann streicht er über den Flügelsarg. „Er quietscht noch.“ Es ist das Netteste, was er je gesagt hat.' },
  { titel: 'Die Burg der hundert Nächte', bild: 'dracula-buh',
    ziele: [['Bring die ganze Burg zum Leuchten', h => doneSteps(h.renov) / TOTAL_STEPS]],
    ende: 'Alle 99 Zimmer sind ausgebucht. Van Hering hat das letzte genommen, unter falschem Namen und mit falschem Bart. Da rieselt Sand aus dem Briefkasten: „Mein Rücken! 4000 Jahre auf Stein! Ihr Pharao.“' },
];
/** Always the open house, as in data.js. */
export let KAPITEL = NACHTRUH;
export function setHaus(id) { KAPITEL = id === 'dracula' ? DRACULA : NACHTRUH; }
/** Chapters of Nachtruh that must be finished before Dracula's letter arrives. */
export const BRIEF_AB = 6;
export const KAPITEL_KRISTALLE = 8;
export const kapitelVon = (h) => KAPITEL[h.kapitel ?? 0] ?? null;
export const kapitelStand = (h) => { const k = kapitelVon(h); return k ? k.ziele.map(([text, wert]) => ({ text, wert: wert(h) })) : []; };
export const kapitelFertig = (h) => { const s = kapitelStand(h); return s.length > 0 && s.every(z => z.wert >= 1); };
