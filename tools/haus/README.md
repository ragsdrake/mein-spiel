# Hotel Nachtruh als Puppenhaus (Greybox für den Spaßtest)

Gäste mit Wünschen in das passende Zimmer ziehen, erholen lassen, „Buh!“, kassieren, ausbauen, Herrn Sonnenschein verjagen.

| Was | Wo |
|---|---|
| Regeln, Tempo, Geschichten (ohne Bildschirm) | `game/haus/{sim,data,stories}.js` |
| Bildschirm | `app/haus.js`, `components/haus/` |
| Bilder | `assets/haus/`, erzeugt mit `tools/blender/{nachtruh,figuren_sprites}.py` |
| Kleine Testfassung nur mit dem Haus | `haus-test/` und `app.config.js` (`HAUS_TEST=1`) |

Das bisherige Spiel bleibt unter `/`, das Haus liegt unter `/haus`.

```bash
npm run haus                                        # auf dem Handy mit Expo Go
npm run haus:web                                    # Web-Fassung nach dist-haus/
node tools/haus/seite.mjs seite/index.html          # alles in eine Datei
node tools/haus/spieltest.js <bildordner> 30        # spielt mit Fingerbewegungen, macht Bilder
node tools/haus/seitentest.js seite/index.html <bildordner>
ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/tempo.mjs 30   # Tempo nachrechnen
```

`spieltest.js` öffnet die Seite mit `#test`; nur dann ist der Spielzustand von außen lesbar.

## Spaßtest: worauf achten

1. Versteht man ohne Erklärung, was zu tun ist?
2. Schaut man beim Ziehen auf die Zeichen, oder wirft man die Gäste irgendwohin?
3. Wann wird es langweilig? (Minute aufschreiben)
4. Will man nach zehn Minuten weiterspielen?
