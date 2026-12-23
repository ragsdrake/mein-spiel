/**
 * game/haus/stories.js
 * Why the monsters are exhausted, and how they find their spook again.
 * Three parts per guest type, unlocked by perfect stays (STORY_AT).
 */

export const STORIES = {
  gespenst: {
    name: 'Huschi', problem: 'Kann nicht mehr heulen', wegen: 'Heult nachts viel zu leise',
    parts: [
      '„Hu… huuu… ach, egal.“ Huschi heult seit Wochen nur noch leise. Im alten Schloss läuft jetzt den ganzen Tag der Fernseher. Der ist lauter.',
      'Heute Nacht hat Huschi im Schlaf geheult. Ganz kurz. Die Kerze ist ausgegangen und Huschi hat sich selbst erschreckt.',
      '„HUUUUUU!“ Im ganzen Haus klirren die Fenster. Huschi strahlt: „Habt ihr das gehört? Das war ICH!“',
    ],
  },
  poltergeist: {
    name: 'Rumpel', problem: 'Traut sich nicht mehr zu poltern', wegen: 'Hat 312 Teller NICHT zerbrochen',
    parts: [
      'Rumpel hat früher Schränke umgeworfen. Dann kamen Gummifüße unter alle Möbel. „Es macht einfach nicht mehr bumm.“',
      'Ein Teller ist gefallen. Rumpel schaut unschuldig. Dann fällt noch einer. Rumpel kichert.',
      'Um Mitternacht tanzt das ganze Geschirr durch die Küche. Kessel-Kathi schimpft. Aber sie lacht dabei.',
    ],
  },
  banshee: {
    name: 'Sirena', problem: 'Hat ihre Stimme verloren', wegen: 'Summt heimlich in der Badewanne',
    parts: [
      'Sirena schreibt auf einen Zettel: „Zu viele Videokonferenzen. Ich war immer stumm geschaltet.“',
      'Ein leises Summen aus der Badewanne. Knochenbert tut so, als hätte er nichts gehört. Aber er wippt mit dem Fuß.',
      'Sirena singt vom Dach. Drei Dörfer weiter heulen alle Hunde mit. Es ist das schönste Konzert seit hundert Jahren.',
    ],
  },
  graf: {
    name: 'Graf Moder', problem: 'Niemand fürchtet seinen Namen', wegen: 'Kommt immer ohne Einladung',
    parts: [
      '„Früher zitterte man, wenn ich kam. Heute fragt man mich, ob ich reserviert habe.“ Der Graf seufzt vornehm.',
      'Der Graf hat eine Visitenkarte entworfen. Sie ist schwarz. Mit schwarzer Schrift. Er findet sie sehr gelungen.',
      'Der Graf betritt die Bar. Die Musik stoppt. Alle halten die Luft an. „Danke“, flüstert er. „Genau so.“',
    ],
  },
  ritter: {
    name: 'Ritter Ohnekopf', problem: 'Hat ständig den Kopf verloren', wegen: 'Lässt den Kopf im Bus liegen',
    parts: [
      'Der Ritter kommt mit Helm, aber ohne Plan. „Ich lasse alles liegen. Neulich meinen Kopf. Im Bus.“',
      'Er hat den ganzen Tag nichts verloren. Nur einmal kurz die Geduld, und die lag unter dem Kissen.',
      'Kopf unterm Arm, Brust raus, Schwert poliert: Der Ritter reitet durch die Wand. Und findet sogar zurück.',
    ],
  },
  koenigin: {
    name: 'Königin Schauderine', problem: 'Hat 400 Jahre nicht freigehabt', wegen: 'Befiehlt, dass alle mal Pause machen',
    parts: [
      '„Urlaub? Was ist das?“ Die Königin regiert seit 400 Jahren jede einzelne Nacht. Ihre Krone hat schon Augenringe.',
      'Heute hat sie bis Mitternacht geschlafen und niemandem etwas befohlen. „Skandalös“, sagt sie. „Noch mal, bitte.“',
      'Die Königin hebt die Hand. „Dieses Haus steht unter meinem Schutz.“ In den Büros von Sonnenschein Resorts geht das Licht aus.',
    ],
  },
  // ── Burg Dracula ──
  fledermaus: {
    name: 'Flip Flatter', problem: 'Hat Höhenangst bekommen', wegen: 'Fotografiert nur kopfüber',
    parts: [
      'Flip reist um die Welt und knipst jede Burg. Kopfüber. „Seit dem Sturm wird mir beim Hängen schwindlig“, flüstert er und hält sich am Koffer fest.',
      'Heute hing Flip fast eine Minute lang. Dann fiel die Kamera runter. Das Foto davon ist sein bestes.',
      'Flip dreht drei Loopings um den höchsten Turm. „Die Welt sieht richtig herum viel komischer aus!“, ruft er. Und macht ein Foto.',
    ],
  },
  lehrling: {
    name: 'Valentin Beißnicht', problem: 'Ist zweimal durchgefallen', wegen: 'Beißt nur in Bleistifte',
    parts: [
      'Valentin will die Vampirprüfung schaffen. Beim letzten Mal hat er sich verbeugt, bedankt und dann in sein Pausenbrot gebissen.',
      'Er hat geübt. Vor dem Spiegel. Eine Stunde lang. Dann fiel ihm ein, dass Vampire kein Spiegelbild haben.',
      '„HARRR!“ Der Prüfer fällt vom Stuhl. Valentin fängt ihn auf und fragt, ob alles in Ordnung ist. Bestanden, mit Auszeichnung in Höflichkeit.',
    ],
  },
  werwolf: {
    name: 'Wolfgang', problem: 'Verschläft jeden Vollmond', wegen: 'Knurrt fremde Sofas an',
    parts: [
      '„Ich arbeite im Büro. Bei Vollmond habe ich immer Steuererklärung.“ Wolfgang gähnt. Es klingt wie ein sehr kleiner Hund.',
      'Heute Nacht hat er im Schlaf mit dem Bein gezuckt. Igor hat ihm heimlich einen Stock neben das Bett gelegt.',
      'Der Mond geht auf. Wolfgang reißt sich die Krawatte vom Hals und heult, dass die Zinnen wackeln. Die Krawatte bringt er danach zurück. Apportiert, sozusagen.',
    ],
  },
  graefin: {
    name: 'Gräfin Karmesina', problem: 'Langweilt sich seit 1743', wegen: 'Gähnt auf dem eigenen Ball',
    parts: [
      '„Kindchen, ich habe alles gesehen. Zweimal.“ Die Gräfin fächelt sich Luft zu. Sie atmet gar nicht, aber es sieht gut aus.',
      'Jemand hat das Grammofon angestellt. Die Gräfin tanzt. Nur einen halben Walzer, und nur mit der Ritterrüstung. „Er führt besser als mein dritter Mann.“',
      'Der große Mitternachtsball! Die Gräfin lacht so laut, dass im Dorf die Milch sauer wird. „Endlich“, sagt sie, „wieder etwas, das ich noch nicht kannte: Spaß.“',
    ],
  },
  nosferatu: {
    name: 'Nosferatu', problem: 'Traut sich nur als Schatten herein', wegen: 'Versteckt sich im Vorhang',
    parts: [
      'Erst kam nur sein Schatten an die Rezeption. Er hat das Formular ausgefüllt und sich verbeugt. Nosferatu selbst wartete draußen im Busch.',
      'Heute hat er „Guten Abend“ gesagt. Zur Garderobe zwar, aber laut und deutlich.',
      'Mitten im Saal wächst ein Schatten die Wand hinauf, höher und höher. Alle kreischen. Dann tritt Nosferatu ins Licht und verbeugt sich. Er bekommt Applaus.',
    ],
  },
  dracula: {
    name: 'Graf Dracula', problem: 'Ist Gast im eigenen Haus', wegen: 'Schläft in 99 Zimmern schlecht',
    parts: [
      '„Ich habe die Burg gebaut. Und den Sturm verschlafen.“ Der Graf steht im Regen vor seiner eigenen Tür und fragt höflich, ob noch etwas frei ist.',
      'Er hat vergessen, wie man Gäste empfängt. Also übt er mit Igor. „Willkommen auf meiner Burg.“ – „Lächeln, Herr Graf.“ – „Das WAR ein Lächeln.“',
      'Der Graf breitet den Umhang aus, und alle Kerzen der Burg gehen gleichzeitig an. „Tretet ein“, donnert er. „Frei und aus eigenem Willen. Frühstück gibt es ab Mitternacht.“',
    ],
  },
};

/** The villains' announcements, one per visit: Herr Sonnenschein, and Van Hering at the castle. */
const SONNENSCHEIN = [
  'Guten Taaag! Hier kommt bald ein Smoothie-Pool hin!',
  'Diese Spinnweben? Die ersetzen wir durch LED-Streifen!',
  'Wir reißen nur ein bisschen ab. Also alles.',
  'Haben Sie schon mal über Yoga bei Sonnenaufgang nachgedacht?',
  'Unterschreiben Sie hier. Und hier. Und lächeln!',
  'Mein Bagger parkt schon um die Ecke!',
];
const HERING = [
  'Ich bin Van Hering! Und das hier ist Knoblauch! Viel Knoblauch!',
  'Ich rieche Vampire! Oder es ist mein Butterbrot. Moment.',
  'Morgenstund hat Gold im Mund! Also: Vorhänge auf!',
  'Dieser Holzpflock ist echt. Vorsicht, Splitter!',
  'Ich bin die ganze Nacht wach geblieben. Für die Gerechtigkeit! Gäääähn.',
  'Ergebt euch! Oder verratet mir wenigstens, wo das Klo ist.',
];
export let VILLAIN_LINES = SONNENSCHEIN, SCHURKE = { name: 'Herr Sonnenschein', wen: 'Herrn Sonnenschein', figur: 'sonnenschein', ruf: 'Hiiilfe! Mama!', will: 'will das Haus abreißen' };
const HERR_S = SCHURKE;
export function setHaus(id) {
  const burg = id === 'dracula';
  VILLAIN_LINES = burg ? HERING : SONNENSCHEIN;
  SCHURKE = burg ? { name: 'Van Hering', wen: 'Van Hering', figur: 'hering', ruf: 'Mein Knoblauch! Nein! Mama!', will: 'will alle Vampire vertreiben' } : HERR_S;
}
