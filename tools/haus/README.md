# Nachtruh und Burg Dracula als Puppenhäuser

Gäste mit Wünschen in das passende Zimmer ziehen, erholen lassen, „Buh!“, kassieren, ausbauen, Herrn Sonnenschein verjagen.

Eine Sturmnacht hat das Haus zerstört, nur Gruft 1 ist noch ganz (der **Film** erzählt es). Jedes gelöste **Rätsel** (drei gewinnt) fängt ein **Irrlicht**, das erste gleich zwei. Mit Irrlichtern wird das Haus **hergerichtet**: 11 Bereiche mit je 4 Schritten. Die Zimmer 2 bis 8 öffnen nur so (mit dem Bett, Schritt 2), und jeder Schritt erlaubt zwei weitere Ausbaustufen. Bei Wänden, Betten und Fassade wählt man zwischen drei **Stilen**. Münzen kaufen Stufen, Bar und Personal.

Jedes Haus hat **fünf Stockwerke mit acht Zimmern** (Hausbild 1080 × 2224). Es ist höher als der Schirm: Man schiebt es mit dem Finger, und es rückt von selbst nach, wenn man einen Gast an den Rand zieht oder oben etwas passiert (`HausScene.js`, Stand in `views.js` → `sicht`).

Am Anfang erklärt der Gastgeber (Knochenbert oder Igor) in **fünf Schritten**, was zu tun ist; wer das Spiel kennt, überspringt es. Eine Seite zum Nachschlagen steht in den Einstellungen (`Anleitung.js`; was gerade dran ist, entscheidet `hintNow()` in `sim.js`).

Anzeige und Menüs tragen das **Thema des Hauses**: Holz und Schleim oder Samt und Gold (`thema.js`, Bilder aus `tools/blender/hud.py`). Im Film leben die Figuren: `besetzung.js` sagt, wer wann wo auftritt, `Akteure.js` bewegt sie.

Der rote Faden sind acht **Kapitel** (`kapitel.js`). Alle paar Minuten passiert ein **Zwischenfall**: Rohrbruch (Rohre drehen), Stromausfall (Kerzen anzünden), Dieb (dreimal antippen), Poltergeist (kurzes Rätsel). Wer nichts tut, verliert höchstens ein paar Münzen. Gegenüber steht das **Hotel Sonnenschein** der Menschen; Zimmer für Zimmer wird es mit befreundeten Monstern übernommen.

Das zweite Haus ist **Burg Dracula** mit eigenen Gästen, Bildern, Leveln und dem Sonnenaufgang als Regel (siehe `docs/hotels.md`).

Eine **Siegesserie** legt Sondersteine aufs nächste Brett; eine Niederlage kostet nur eine Stufe. Videos sind freiwillig und derzeit Platzhalter, Käufe sind Testkäufe ohne Geld (`game/ads.js`, `game/haus/laden.js`).

**Aufträge** kommen von den Bewohnern: einer fürs Hotel, einer fürs Rätsel, ein besonderer (abwechselnd „Heiß oder kalt“ und der Hotelprüfer). Belohnung: Kristalle, Helfer fürs Rätsel, Irrlichter.

| Was | Wo |
|---|---|
| Regeln, Tempo, Geschichten (ohne Bildschirm) | `game/haus/{sim,data,stories}.js` |
| Rätsel: Regeln, Level, Züge (ohne Bildschirm) | `game/raetsel/{brett,level,zuege}.js` |
| Herrichten und Aufträge | `game/haus/{herrichten,auftraege}.js` |
| Kapitel, Menschenhotel, Rohrpuzzle, Laden | `game/haus/{kapitel,sonnenhotel,rohre,laden}.js` |
| Ton: Handy und Browser | `game/ton.js`, `game/ton.web.js`, Dateien in `assets/haus/ton/` |
| Bildschirm | `app/haus.js`, `components/haus/`, `components/raetsel/` |
| Film | `components/haus/{Film,Akteure}.js`, `game/haus/besetzung.js` |
| Anleitung und Thema der Anzeige | `components/haus/{Anleitung,HintHand,thema}.js` |
| Häuser umschalten | `game/haus/haeuser.js`, `components/haus/bilder.js` |
| Bilder der Burg | `assets/burg/`, erzeugt mit `tools/blender/burg*.py` |
| Bilder | `assets/haus/`, erzeugt mit `tools/blender/{nachtruh,figuren_sprites,raetsel,haus_schritte,ruine,ruine_teile,stil_varianten,sonnenhotel}.py` |
| Kleine Testfassung nur mit dem Haus | `haus-test/` und `app.config.js` (`HAUS_TEST=1`) |

Das bisherige Spiel bleibt unter `/`, das Haus liegt unter `/haus`.

```bash
npm run haus                                        # auf dem Handy mit Expo Go
npm run haus:web                                    # Web-Fassung nach dist-haus/
node tools/haus/seite.mjs seite/index.html          # alles in eine Datei
node tools/haus/anleitungtest.js <bildordner>       # die Anleitung als neuer Spieler
node tools/haus/spieltest.js <bildordner> 30        # spielt mit Fingerbewegungen, macht Bilder
node tools/haus/raetseltest.js <bildordner> neu     # auch: verlieren, auftraege, level
node tools/haus/neutest.js <bildordner> film        # auch: unfall, sonne, rest
node tools/haus/burgtest.js <bildordner> morgen     # Burg; auch: film, unfall, karte
node tools/haus/seitentest.js seite/index.html <bildordner>
ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/tempo.mjs 30   # Tempo nachrechnen, mit HAUS=dracula für die Burg
ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/raetsel.mjs 60   # Level prüfen, mit --schreiben Züge neu bestimmen
```

Gemeinsames der Tests (Server, Hausbild in Bildschirm umrechnen, Gäste ziehen) steht in `helfer.js`. `spieltest.js` öffnet die Seite mit `#test`; nur dann ist der Spielzustand von außen lesbar.

## Spaßtest: worauf achten

1. Versteht man ohne Erklärung, was zu tun ist?
2. Schaut man beim Ziehen auf die Zeichen, oder wirft man die Gäste irgendwohin?
3. Wann wird es langweilig? (Minute aufschreiben)
4. Will man nach zehn Minuten weiterspielen?
5. Freut man sich auf das nächste Rätsel, oder stört es? Wie viele löst man am Stück?
