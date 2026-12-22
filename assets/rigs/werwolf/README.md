# Werwolf-Koch: Rig

- `teile.webp` gemalter Teilebogen (12 Teile), `kueche.webp` Hintergrund, `kessel.webp` Kessel
- `rig.js` Gelenke, Arme per IK, sechs Clips (ruhe, kochen, probieren, winken, jubeln, gehen), weiches Überblenden
- `scene.js` Küchenszene mit Feuer, Dampf, Blasen, Kerzenlicht (1200 x 800)

`rig.js` braucht einen 2D-Canvas-Context. Im Spiel (react-native-skia) ist es noch nicht eingebaut.
Design-Seite neu bauen: `python3 tools/rigs/build_design.py <zielordner>`.
