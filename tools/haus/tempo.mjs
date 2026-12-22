/**
 * Spielt Hotel Nachtruh im Zeitraffer und misst das Tempo.
 *   node tools/haus/tempo.mjs [minuten]        (braucht esbuild: ESBUILD=/pfad/zu/esbuild/lib/main.js)
 * Spielertypen: "genau" ordnet nach Wunsch zu, "egal" ins erstbeste Zimmer,
 * "schaut" tippt nur Kaeufe. Jeder schafft hoechstens eine Aktion pro 1,2 s.
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const minutes = Number(process.argv[2] ?? 60);
const profile = process.argv[3];
if (!profile) {
  // jeder Spielertyp laeuft in einem eigenen Prozess (der Speicher ist global)
  const { spawn } = await import('node:child_process');
  await Promise.all(['genau', 'egal', 'schaut'].map(p => new Promise(done => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), String(minutes), p]);
    let out = ''; c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
    c.on('close', () => { console.log(out); done(); });
  })));
  process.exit(0);
}

const esbuild = (await import(process.env.ESBUILD ? pathToFileURL(process.env.ESBUILD).href : 'esbuild')).default;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'haus-'));
const out = path.join(tmp, 'b.mjs');
await esbuild.build({
  stdin: { contents: "export * as sim from './game/haus/sim'; export * as data from './game/haus/data'; export * as config from './game/config'; export { default as store } from './game/store';", resolveDir: root },
  bundle: true, format: 'esm', outfile: out, platform: 'node', define: { __DEV__: 'false' },
  plugins: [{ name: 'stub', setup(b) {
    b.onResolve({ filter: /^(react-native|@react-native-async-storage\/async-storage)$/ }, a => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: a.path === 'react-native' ? "export const Platform={OS:'ios'}" : 'export default {getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}}' }));
  } }],
});
let seed = 11, now = Date.UTC(2026, 11, 23, 18);
Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
Date.now = () => now;
const { sim, data, config: C, store } = await import(pathToFileURL(out).href);
const S = () => store.getState(), H = () => S().hotels.nachtruh;
C.applyTempo(data.HAUS_TEMPO);
S().hausStart();

const log = [], buys = [], first = (k) => { if (!log.some(l => l[0] === k)) log.push([k, t]); };
const fits = { perfekt: 0, gut: 0, naja: 0 }, src = {};
let t = 0, act = 0, buyAt = 0, taps = 0, idleMoments = 0, checks = 0, stories = 0;
const DT = 0.1;
for (; t < minutes * 60; t += DT) {
  now += DT * 1000;
  sim.step(DT);
  const h = H(), st = S();
  if (sim.useHaus.getState().story) { stories++; first(`Geschichte ${stories}`); sim.useHaus.setState({ story: null }); }
  if (st.starUp) { first(`${st.starUp.stars} Sterne`); st.dismissStarUp(); }
  if (t >= act && profile !== 'schaut') {
    const gs = [...sim.haus.guests.values()];
    const ready = gs.find(g => g.state === 'bereit'), dirty = sim.haus.dirty.findIndex((d, i) => d && sim.haus.clean[i] <= 0), thirsty = gs.find(g => g.state === 'durst');
    const waiting = sim.haus.queue.map(i => sim.haus.guests.get(i)).filter(g => g.state === 'wartet');
    const free = data.ROOMS.map((_, i) => i).filter(sim.roomFree);
    let did = true;
    checks++;
    if (sim.spookReady() && sim.haus.villain?.state === 'steht') { sim.greatSpook(); first('Großer Spuk'); }
    else if (ready) sim.tap(...data.ROOMS[ready.room].bed);
    else if (waiting.length && free.length) {
      let best = null;
      for (const g of waiting) for (const r of free) { const f = data.matchOf(g.wishes, r, h.rooms[r]); const sc = { perfekt: 2, gut: 1, naja: 0 }[f]; if (!best || sc > best.sc) best = { g, r, f, sc }; }
      if (profile === 'egal') best = { g: waiting[0], r: free[0], f: data.matchOf(waiting[0].wishes, free[0], h.rooms[free[0]]) };
      if (profile === 'genau' && best.sc === 0 && waiting.length < 3) did = false;
      else { sim.assign(best.g.id, best.r); fits[best.f]++; first('erster Gast im Zimmer'); }
    } else if (dirty >= 0) sim.cleanRoom(dirty);
    else if (thirsty) sim.serve(thirsty);
    else if (sim.haus.items.length) sim.collect(sim.haus.items[0]);
    else did = false;
    if (did) { taps++; act = t + 1.2; } else { idleMoments++; act = t + 0.3; }
  }
  if (t >= buyAt) {
    // guenstigster Kauf zuerst, so spielen die meisten
    const o = [];
    h.rooms.forEach((l, i) => { if (l === 0) { if (h.rooms[i - 1] > 0) o.push([C.roomUnlockCost(i), `Zimmer ${i + 1}`, () => st.unlockRoom(i)]); } else if (l < C.ROOM_MAX_LEVEL) o.push([C.roomUpgradeCost(i, l), 'Ausbau', () => st.upgradeRoom(i)]); });
    if (h.barLevel < C.BAR_MAX_LEVEL) o.push([C.barUpgradeCost(h.barLevel), h.barLevel ? 'Bar-Ausbau' : 'Bar', () => st.upgradeBar()]);
    if (h.receptionLevel < C.RECEPTION_MAX_LEVEL) o.push([C.receptionUpgradeCost(h.receptionLevel), 'Empfang', () => st.upgradeReception()]);
    for (const r of C.STAFF_ROLES) if (h.staff[r] < C.STAFF_MAX_LEVEL && (r !== 'bar' || h.barLevel)) o.push([h.staff[r] ? C.staffUpgradeCost(r, h.staff[r]) : C.STAFF_HIRE_COST[r], h.staff[r] ? 'Schulung' : { reception: 'Knochenbert', cleaner: 'Modrine', bar: 'Kathi' }[r], () => st.upgradeStaff(r)]);
    h.attractions.forEach((l, i) => { if (l < 3) o.push([C.attractionCost(i, l), l ? 'Attraktion+' : ['Kürbisbeet', 'Orgel', 'Brunnen'][i], () => st.buyAttraction(i)]); });
    o.sort((a, b) => a[0] - b[0]);
    if (o[0] && o[0][0] <= st.coins && o[0][2]()) { buys.push([t, o[0][1]]); if (!['Ausbau', 'Bar-Ausbau', 'Empfang', 'Schulung', 'Attraktion+'].includes(o[0][1])) first(o[0][1]); first('erster Kauf'); buyAt = t + 2; }
  }
  if ([2, 5, 10, 20, 30, 60, 120, 240].some(m => Math.abs(t - m * 60) < DT / 2)) src[`${Math.round(t / 60)}m`] = `${Math.round(H().totalEarned)} verdient, Zimmer ${H().rooms.join('/')}, Käufe ${buys.length}`;
}
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const gaps = buys.map((b, i) => b[0] - (buys[i - 1]?.[0] ?? 0));
console.log(`== ${profile} ==\n` + log.map(([k, s]) => `${mm(s)} ${k}`).join(' · '));
console.log(src);
console.log(`Passung ${JSON.stringify(fits)} · längste Kaufpause erste 10 min ${Math.round(Math.max(0, ...gaps.filter((_, i) => buys[i][0] < 600)))} s, danach ${Math.round(Math.max(0, ...gaps.filter((_, i) => buys[i][0] >= 600)))} s · Aktionen/min ${(taps / minutes).toFixed(1)} · nichts zu tun ${(100 * idleMoments / Math.max(1, checks)).toFixed(0)} % · beste Serie ${S().haus.bestSeries} · Spuk ${S().haus.chases}× · Kristalle ${S().gems}`);
fs.rmSync(tmp, { recursive: true });
