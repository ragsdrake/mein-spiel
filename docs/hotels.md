# Die Hotels der Nachtwelt

Jedes Haus benutzt dieselben Bausteine (Gäste mit Wünschen, Rätsel, Herrichten, Kapitel, Zwischenfälle), hat aber **eine eigene Regel**, damit es sich neu anfühlt.

| Haus | Stand | Eigene Regel | Gäste | Typischer Zwischenfall |
|---|---|---|---|---|
| Spukhotel Nachtruh | spielbar | Der Einstieg: ein Zimmer, Ruine, Irrlichter | Gespenst, Poltergeist, Banshee, Graf, Ritter, Königin | Rohrbruch, Dieb, Poltergeist, Stromausfall |
| Hotel Sonnenschein | spielbar | Menschen verjagen: Der richtige Spuk trifft die größte Angst | Acht Menschen, danach die eigenen Geister | Menschen laufen schreiend davon |
| Burg Dracula | spielbar | Sonnenaufgang: Vor dem Morgen müssen alle Vorhänge zu sein | Fledermaus-Tourist, Vampir-Lehrling, Werwolf, Vampirgräfin, Nosferatu, Graf Dracula | Knoblauch in der Küche, Fledermausschwarm, Dieb, Stromausfall |
| Pharaonengrab | geplant | Verschüttete Gänge: Rätsel legen Kammern im Sand frei | Skarabäus, Mumie, Bastet-Katze, Anubis-Wächter | Sandsturm |
| Yeti-Eispalast | geplant | Temperatur: Zimmer dürfen weder schmelzen noch einfrieren | siehe `game/hotels.js` | Heizung klemmt |

## Burg Dracula im Einzelnen

- **Freischalten:** Kapitel 6 in Nachtruh, 3 Sterne, 40.000 Münzen, dann über die Karte. Zum Testen gibt es in den Einstellungen „Burg Dracula sofort öffnen“; dieser Knopf (`BurgVorschau` in `components/hud/BuildSheet.js`) muss vor der Veröffentlichung weg.
- **Zimmer 7 und 8** (beide Häuser): Flüster-Bibliothek und Nebelbad in Nachtruh, Blutmond-Kammer und Nachtflügel-Suite in der Burg. Das Stockwerk baut `tools/blender/stock5.py`.
- **Sonnenaufgang** (`MORGEN` in `game/haus/data.js`, `updateTag` in `sim.js`): Etwa alle zwei Minuten kräht der Hahn, dann sind 18 Sekunden Zeit, jeden Vorhang zuzuziehen. Dunkle Zimmer erholen schneller und bringen einen Bonus, Sonne bremst nur. Es geht nie etwas verloren. Ein geschulter Igor hilft mit. Bei offenen Karten und Menüs hält die Uhr an.
- **Knoblauch** ist ein Rätsel-Hindernis, das wächst, wenn man es in Ruhe lässt.
- Münzen und Kristalle gelten für alle Häuser, Irrlichter, Level, Kapitel und Einrichtung je Haus.

## Was ein neues Haus braucht

1. Hausbild als Ruine und fertig, dazu die Schritte (`tools/blender/nachtruh.py` als Vorlage)
2. Sechs Gäste mit je fünf Posen und drei Teilen Geschichte
3. Eigene Rätselsteine oder ein eigenes Hindernis
4. Acht Kapitel und vier Zwischenfälle
5. Eintrag in `HAEUSER` von `game/haus/{data,herrichten,kapitel,stories,auftraege}.js` und `components/haus/bilder.js`; `game/haus/haeuser.js` schaltet alles gemeinsam um
6. Tempo nachrechnen mit `HAUS=<id> node tools/haus/tempo.mjs`

Die Übergänge sind schon erzählt: Das letzte Kapitel endet mit einem Brief von Graf Dracula.

## Offen vor einer Veröffentlichung

- Echte Videos (AdMob) und echte Käufe (Store-Anbindung) statt der Platzhalter
- Test auf echten Handys, besonders Ton und Tempo der Effekte
- Spaßtest mit Leuten, die das Spiel nicht kennen
