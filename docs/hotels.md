# Die Hotels der Nachtwelt

Jedes Haus benutzt dieselben Bausteine (Gäste mit Wünschen, Rätsel, Herrichten, Kapitel, Zwischenfälle), hat aber **eine eigene Regel**, damit es sich neu anfühlt.

| Haus | Stand | Eigene Regel | Gäste | Typischer Zwischenfall |
|---|---|---|---|---|
| Spukhotel Nachtruh | spielbar | Der Einstieg: ein Zimmer, Ruine, Irrlichter | Gespenst, Poltergeist, Banshee, Graf, Ritter, Königin | Rohrbruch, Dieb, Poltergeist, Stromausfall |
| Hotel Sonnenschein | spielbar | Menschen verjagen: Der richtige Spuk trifft die größte Angst | Acht Menschen, danach die eigenen Geister | Menschen laufen schreiend davon |
| Burg Dracula | geplant | Sonnenaufgang: Vor dem Morgen müssen alle Vorhänge zu sein | Fledermaus-Tourist, Vampir-Lehrling, Werwolf, Vampirgräfin | Knoblauch in der Küche |
| Pharaonengrab | geplant | Verschüttete Gänge: Rätsel legen Kammern im Sand frei | Skarabäus, Mumie, Bastet-Katze, Anubis-Wächter | Sandsturm |
| Yeti-Eispalast | geplant | Temperatur: Zimmer dürfen weder schmelzen noch einfrieren | siehe `game/hotels.js` | Heizung klemmt |

## Was ein neues Haus braucht

1. Hausbild als Ruine und fertig, dazu die Schritte (`tools/blender/nachtruh.py` als Vorlage)
2. Sechs Gäste mit je fünf Posen und drei Teilen Geschichte
3. Eigene Rätselsteine oder ein eigenes Hindernis
4. Acht Kapitel und vier Zwischenfälle
5. Tempo nachrechnen mit `tools/haus/tempo.mjs`

Die Übergänge sind schon erzählt: Das letzte Kapitel endet mit einem Brief von Graf Dracula.

## Offen vor einer Veröffentlichung

- Echte Videos (AdMob) und echte Käufe (Store-Anbindung) statt der Platzhalter
- Test auf echten Handys, besonders Ton und Tempo der Effekte
- Spaßtest mit Leuten, die das Spiel nicht kennen
