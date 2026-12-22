// Prueft das Werwolf-Rig in allen Clips: Ellbogenlage, Reichweite, Loeffel im Topf, keine Spruenge.
// Aufruf: node tools/rigs/check_rig.js
const Rig = require('../../assets/rigs/werwolf/rig.js');
const noop = () => {};
const ctx = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop), set: () => true });
const DT = 1 / 60;
let bad = 0;
const fail = (clip, t, msg) => { bad++; if (bad < 25) console.log(`FEHLER ${clip} t=${t.toFixed(2)}: ${msg}`); };
for (const clip of Object.keys(Rig.CLIPS)) {
  let prev = null, vmax = 0, bendMin = 1e9;
  for (let t = 0; t < 12; t += DT) {
    const pose = Rig.CLIPS[clip](t); let g;
    Rig.draw(ctx, null, pose, { probe: (v) => { g = v; } });
    const { sl, lh, sr, rh, head } = g;
    if (clip === 'kochen') {
      if (lh.ey < sl[1] + 15) fail(clip, t, 'Ellbogen ist nicht unter der Schulter');
      if (lh.hx > lh.ex - 20) fail(clip, t, 'Unterarm zeigt nicht nach vorn');
      const bx = sl[0] + pose.bx;
      if (bx > sl[0] - 170) fail(clip, t, 'Loeffel verlaesst den Topf');
    }
    if (['kochen', 'gehen', 'ruhe'].includes(clip) && Math.hypot(lh.hx - head[0], lh.hy - head[1]) < 190) fail(clip, t, 'Hand vor dem Gesicht');
    const off = Math.hypot(lh.hx - sl[0] - pose.lx, lh.hy - sl[1] - pose.ly);
    if (off > 14) fail(clip, t, `linke Hand erreicht das Ziel nicht (${off.toFixed(0)})`);
    const offR = Math.hypot(rh.hx - sr[0] - pose.rx, rh.hy - sr[1] - pose.ry);
    if (offR > 14) fail(clip, t, `rechte Hand erreicht das Ziel nicht (${offR.toFixed(0)})`);
    if (prev) for (const [n, a, b] of [['Hand l', lh, prev.lh], ['Hand r', rh, prev.rh]]) {
      const v = Math.hypot(a.hx - b.hx, a.hy - b.hy); vmax = Math.max(vmax, v);
      const e = Math.hypot(a.ex - b.ex, a.ey - b.ey);
      if (v > 26 || e > 26) fail(clip, t, `${n} springt (${Math.max(v, e).toFixed(0)})`);
    }
    prev = g;
  }
  console.log(`${clip.padEnd(10)} schnellste Handbewegung ${vmax.toFixed(1)} Einheiten/Bild`);
}
console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung');
process.exit(bad ? 1 : 0);
