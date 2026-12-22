# Spukhotel Nachtruh in 3D (Blender)

Aufgeschnittenes Haus von vorn, gebaut aus `tools/blender/nachtruh.py` (Haus, Räume, Garten), `figuren.py` (Bewohner) und `kit.py` (Baukasten).

| Stock | Räume (Namen aus `game/hotels.js`) |
|---|---|
| Dachboden | Spuk-Orgel (Attraktion) |
| 3 | Königsgruft, Turmkammer |
| 2 | Mondschein-Suite, Spinnweben-Zimmer |
| 1 | Gruft 1, Gruft 2 |
| Erdgeschoss | Empfang mit Treppenhaus, Nebeltee-Bar |
| Vorgarten | Kürbisbeet und Irrlicht-Brunnen (Attraktionen), Schlange der Gäste |

Jedes Zimmer hat eine Tür nach hinten: Gäste gehen im Empfang ins Treppenhaus und kommen durch die Zimmertür wieder heraus.
Raumgrenzen stehen in `ROOMS` (x0, x1, Boden, Höhe; 1 Einheit = 1 m).

```
python tools/blender/nachtruh.py grey  bild.png --size 540x960      # Greybox
python tools/blender/nachtruh.py final bild.png --size 1080x1920    # fertig
python tools/blender/nachtruh.py final bild.png --no-chars          # leeres Haus
python tools/blender/nachtruh.py final bild.png --crop 0,1,0,0.4    # nur ein Ausschnitt
```
