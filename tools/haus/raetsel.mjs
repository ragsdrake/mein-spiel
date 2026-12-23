/**
 * Prueft die Raetsel-Regeln und bestimmt die Zuege je Level mit einem Testspieler.
 *   ESBUILD=<pfad/zu/esbuild/lib/main.js> node tools/haus/raetsel.mjs [spiele je level] [--schreiben]
 * Der Testspieler sieht wie ein Mensch nur einige der moeglichen Zuege und nimmt davon den besten.
 * Ziel: etwa 85 % der Versuche gelingen, bei schweren Leveln 60 %.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const me = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(me), '../..');
const games = Number(process.argv[2] ?? 60), write = process.argv.includes('--schreiben');
if (!process.env.BUNDLE) {
  const esbuild = (await import(process.env.ESBUILD ? pathToFileURL(process.env.ESBUILD).href : 'esbuild')).default;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'raetsel-')), out = path.join(dir, 'b.mjs');
  await esbuild.build({ stdin: { contents: "export * from './game/raetsel/brett'; export * from './game/raetsel/level';", resolveDir: root }, bundle: true, format: 'esm', outfile: out, platform: 'node' });
  const n = os.cpus().length;
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise((done, fail) => {
    const c = spawn(process.execPath, [me, String(games)], { env: { ...process.env, BUNDLE: out, PART: `${i}/${n}` } });
    let o = ''; c.stdout.on('data', d => { o += d; }); c.stderr.pipe(process.stderr); c.on('close', code => (code ? fail(new Error(`Teil ${i}`)) : done(JSON.parse(o))));
  })));
  fs.rmSync(dir, { recursive: true });
  const all = parts.flat().sort((a, b) => a.k - b.k), von = (h) => all.filter(r => r.haus === h);
  for (const r of [...von('nachtruh'), ...von('dracula')]) console.log(`${r.haus.padEnd(8)} ${String(r.k + 1).padStart(2)}${r.schwer ? '!' : ' '} Züge ${String(r.zuege).padStart(2)}  geschafft ${Math.round(r.rate * 100)} %  übrig ${r.rest.toFixed(1)}  Sondersteine/Spiel ${r.made.toFixed(1)}  gemischt ${r.shuffles.toFixed(2)}`);
  if (write) fs.writeFileSync(path.join(root, 'game/raetsel/zuege.js'), `/** Moves per level, worked out by tools/haus/raetsel.mjs. */\nexport const ZUEGE = [${von('nachtruh').map(r => r.zuege).join(', ')}];\nexport const ZUEGE_BURG = [${von('dracula').map(r => r.zuege).join(', ')}];\n`);
  process.exit(0);
}

const R = await import(pathToFileURL(process.env.BUNDLE).href);
const [part, of] = process.env.PART.split('/').map(Number);
/** Regeln, die immer gelten muessen. */
function check(b, level) {
  b.steine.forEach((s, i) => {
    if ((b.loch[i] || b.kiste[i]) && s) throw new Error(`Stein auf gesperrtem Feld ${i}`);
    if (!b.loch[i] && !b.kiste[i] && !s) throw new Error(`leeres Feld ${i} in Level ${level.nr}`);
  });
  const ids = b.steine.filter(Boolean).map(s => s.id); if (new Set(ids).size !== ids.length) throw new Error('doppelte Nummer');
  if (b.ziele.netz !== undefined && b.ziele.netz !== b.netz.filter(Boolean).length) throw new Error(`Netze falsch gezaehlt ${b.ziele.netz} ${b.netz.filter(Boolean).length}`);
  if (b.ziele.kiste !== undefined && b.ziele.kiste !== b.kiste.filter((n, i) => n && !b.knob[i]).length) throw new Error('Kisten falsch gezaehlt');
  if ((b.ziele.knoblauch ?? 0) !== b.knob.filter(Boolean).length) throw new Error('Knoblauch falsch gezaehlt');
  b.knob.forEach((on, i) => { if (on && !b.kiste[i]) throw new Error('Knoblauch ohne Feld'); });
}
const rest = (b) => Object.entries(b.ziele).reduce((n, [k, v]) => n + Math.max(0, v) * (k === 'kiste' ? 4 : k === 'knoblauch' ? 5 : k === 'netz' ? 3 : 1), 0);
function run(level, seed) {
  const rnd = R.rng(seed), eye = R.rng(seed + 999), b = R.newBoard({ ...level, zuege: 80 }, rnd);
  let shuffles = 0;
  while (b.zuege > 0 && !R.solved(b)) {
    const all = R.moves(b); let best = null;
    for (let t = 0; t < (rest(b) < 14 ? 16 : 7); t++) {
      const m = all[Math.floor(eye() * all.length)], c = R.cloneBoard(b, R.rng(7));
      const before = rest(c), tapped = m[0] === m[1] || b.steine[m[0]].kind; const ph = R.play(c, ...m); if (!ph) throw new Error('Zug ungueltig');
      const first = ph.find(p => p.type === 'burst').snap; // nur die sichtbare erste Folge zaehlt
      const sc = before - rest({ ziele: first.ziele }) + (c.made - b.made) * 4 - (tapped ? 5 : 0) + eye();
      if (!best || sc > best.sc) best = { sc, m };
    }
    const ph = R.play(b, ...best.m); shuffles += ph.filter(p => p.type === 'shuffle').length; check(b, level);
  }
  return { used: R.solved(b) ? 80 - b.zuege : 999, made: b.made, shuffles, b };
}
const out = [];
const liste = ['nachtruh', 'dracula'].flatMap(haus => Array.from({ length: R.levelZahl(haus) }, (_, k) => ({ haus, k })));
for (let q = part; q < liste.length; q += of) {
  const { haus, k } = liste[q], level = R.getLevel(k, haus), res = Array.from({ length: games }, (_, g) => run(level, 1000 * k + g));
  const used = res.map(r => r.used).sort((a, b) => a - b), goal = k < 3 ? 0.98 : level.schwer ? 0.6 : 0.85;
  const zuege = Math.max(k < 3 ? 14 : 12, used[Math.min(games - 1, Math.ceil(games * goal) - 1)] + (k < 3 ? 3 : 0));
  const won = used.filter(u => u <= zuege); const f = res[0].b; f.zuege = 8; R.finale(f); check(f, level);
  out.push({ haus, k, schwer: level.schwer, zuege, rate: won.length / games, rest: won.reduce((n, u) => n + zuege - u, 0) / won.length, made: res.reduce((n, r) => n + r.made, 0) / games, shuffles: res.reduce((n, r) => n + r.shuffles, 0) / games });
}
console.log(JSON.stringify(out));
