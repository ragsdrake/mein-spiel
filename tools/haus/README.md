# Hotel Nachtruh als Puppenhaus (Greybox für den Spaßtest)

Gäste mit Wünschen in das passende Zimmer ziehen, erholen lassen, „Buh!“, kassieren, ausbauen, Herrn Sonnenschein verjagen.

Herr Sonnenschein hat das ganze Haus grau gestrichen. Jedes gelöste **Rätsel** (drei gewinnt) fängt ein **Irrlicht**. Mit Irrlichtern wird das Haus **hergerichtet**: 9 Bereiche mit je 4 Schritten, jeder bringt Farbe zurück. Die Zimmer 3 bis 6 öffnen nur so (mit dem Bett, Schritt 2), und jeder Schritt erlaubt zwei weitere Ausbaustufen. Münzen kaufen weiterhin Stufen, Bar und Personal.

**Aufträge** kommen von den Bewohnern: einer fürs Hotel, einer fürs Rätsel, ein besonderer (abwechselnd „Heiß oder kalt“ und der Hotelprüfer). Belohnung: Kristalle, Helfer fürs Rätsel, Irrlichter.

| Was | Wo |
|---|---|
| Regeln, Tempo, Geschichten (ohne Bildschirm) | `game/haus/{sim,data,stories}.js` |
| Rätsel: Regeln, Level, Züge (ohne Bildschirm) | `game/raetsel/{brett,level,zuege}.js` |
| Herrichten und Aufträge | `game/haus/{herrichten,auftraege}.js` |
| Bildschirm | `app/haus.js`, `components/haus/`, `components/raetsel/` |
| Bilder | `assets/haus/`, erzeugt mit `tools/blender/{nachtruh,figuren_sprites,raetsel,haus_schritte}.py` |
| Kleine Testfassung nur mit dem Haus | `haus-test/` und `app.config.js` (`HAUS_TEST=1`) |

Das bisherige Spiel bleibt unter `/`, das Haus liegt unter `/haus`.

```bash
npm run haus                                        # auf dem Handy mit Expo Go
npm run haus:web                                    # Web-Fassung nach dist-haus/
node tools/haus/seite.mjs seite/index.html          # alles in eine Datei
node tools/haus/spieltest.js <bildordner> 30        # spielt mit Fingerbewegungen, macht Bilder
node tools/haus/raetseltest.js <bildordner> neu     # auch: verlieren, auftraege, level
node tools/haus/seitentest.js seite/index.html <bildordner>
ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/tempo.mjs 30   # Tempo nachrechnen
ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/raetsel.mjs 60   # Level prüfen, mit --schreiben Züge neu bestimmen
```

`spieltest.js` öffnet die Seite mit `#test`; nur dann ist der Spielzustand von außen lesbar.

## Spaßtest: worauf achten

1. Versteht man ohne Erklärung, was zu tun ist?
2. Schaut man beim Ziehen auf die Zeichen, oder wirft man die Gäste irgendwohin?
3. Wann wird es langweilig? (Minute aufschreiben)
4. Will man nach zehn Minuten weiterspielen?
5. Freut man sich auf das nächste Rätsel, oder stört es? Wie viele löst man am Stück?
