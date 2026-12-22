# Werwolf-Koch in 3D (Blender)

Gegenstück zur gemalten 2D-Figur in `../werwolf`. Alles entsteht aus `tools/blender/werwolf3d.py`, ohne fremde Modelle.

| Datei | Inhalt |
|---|---|
| `werwolf-grey.blend` | Greybox: Klötze je Knochen, gleiche Kamera und gleiche Bewegung |
| `werwolf-final.blend` | Fertige Figur mit Fell, Material, Licht; Skelett `Skelett`, 110 Bilder bei 24 fps als Keyframes |

```
python tools/blender/werwolf3d.py check            # Bewegung prüfen (Ellbogen, Löffel, Topfrand, Sprünge)
python tools/blender/werwolf3d.py grey  <ordner>   # Greybox rendern
python tools/blender/werwolf3d.py final <ordner>   # fertig rendern, mit --part 0/2 und 1/2 aufteilbar
```

Benötigt Python 3.11 mit `bpy`, `numpy` und `scikit-image`. Das `.blend` nicht von Hand als Quelle pflegen: Änderungen gehören ins Skript.
