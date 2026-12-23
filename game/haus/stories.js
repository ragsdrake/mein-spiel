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
};

/** Herr Sonnenschein's announcements, one per visit. */
export const VILLAIN_LINES = [
  'Guten Taaag! Hier kommt bald ein Smoothie-Pool hin!',
  'Diese Spinnweben? Die ersetzen wir durch LED-Streifen!',
  'Wir reißen nur ein bisschen ab. Also alles.',
  'Haben Sie schon mal über Yoga bei Sonnenaufgang nachgedacht?',
  'Unterschreiben Sie hier. Und hier. Und lächeln!',
  'Mein Bagger parkt schon um die Ecke!',
];
