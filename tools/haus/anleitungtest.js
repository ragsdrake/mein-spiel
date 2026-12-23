/** Geht die Anleitung wie ein neuer Spieler durch: node tools/haus/anleitungtest.js <bildordner> [breite x hoehe] */
const path = require('path'), { ZIMMER: { BED }, anfangen, hand, server, start } = require('./helfer');
const [out = '.', size = '390x844'] = process.argv.slice(2), [W, H] = size.split('x').map(Number);
const ok = {}, check = (k, v) => { ok[k] = v; };
(async () => {
  const srv = server(), { b, p, errors } = await start(W, H, { deviceScaleFactor: 1.5 }), haus = hand(p, W, H), wait = (ms) => p.waitForTimeout(ms);
  await p.goto(srv.url()); let n = 0; const shot = (name) => p.screenshot({ path: path.join(out, `anl-${W}-${String(n++).padStart(2, '0')}-${name}.png`) });
  const set = (fn, a) => p.evaluate(fn, a), t0 = Date.now(), hint = (k) => p.waitForFunction((x) => globalThis.__haus.useHaus.getState().hint?.key === x, k, { timeout: 25000 });
  await anfangen(p, true); await set(() => { globalThis.__haus.haus.unfallTimer = 1e9; });
  await hint('ziehen'); await wait(500); await shot('ziehen'); check('schritt1', await p.getByText('Schritt 1 von 5').count() === 1);
  const g = await set(() => { const h = globalThis.__haus, x = h.haus.guests.get(h.useHaus.getState().hint.target.guest); return [x.x, x.y - 70]; });
  await haus.ziehe(g, BED[0]); await hint('ruht'); await wait(400); await shot('ruht');
  await hint('buh'); await wait(400); await shot('buh'); await haus.tippe(...BED[0]);
  await p.getByText('Gute Besserung!').waitFor(); await p.getByText('Gute Besserung!').tap();
  await hint('putzen'); await wait(400); await shot('putzen'); check('schritt3', await p.getByText('Schritt 3 von 5').count() === 1); await haus.tippe(370, 1594);
  await hint('raetsel'); await wait(400); await shot('raetsel'); check('bisRaetselSek', Math.round((Date.now() - t0) / 1000));
  await p.getByLabel('Rätsel 1 spielen').tap({ force: true }); await p.getByLabel('Rätselbrett').waitFor(); await wait(400); await p.getByLabel('Zurück ins Hotel').tap(); await wait(300);
  // das Raetsel selbst prueft raetseltest.js, hier zaehlt nur, was danach kommt
  await set(() => globalThis.__haus.useHotel.getState().hausPatch(h => ({ level: 1, licht: 3, learned: { ...h.learned, raetsel: true } })));
  await hint('herrichten'); await wait(400); await shot('herrichten'); await p.getByLabel('Herrichten', { exact: true }).tap(); await wait(600); await shot('liste');
  await p.getByText('Herrichten', { exact: true }).last().tap();
  await p.waitForFunction(() => globalThis.__haus.useUi.getState().stilwahl || globalThis.__haus.useUi.getState().buehne === 'hilfe', null, { timeout: 15000 }); await wait(500); await shot('stil');
  if (await p.getByText('So gefällt’s mir').count()) await p.getByText('So gefällt’s mir').tap();
  await p.getByText('So läuft dein Hotel').waitFor({ timeout: 15000 }); await wait(1800); await shot('ende'); await p.getByText('Alles klar!').tap(); await wait(500);
  check('gelernt', await set(() => Boolean(globalThis.__haus.useHotel.getState().haus.learned.ende)));
  await p.getByLabel('Einstellungen').tap(); await wait(500); await p.getByText('Zeigen', { exact: true }).scrollIntoViewIfNeeded(); await shot('einstellungen'); await p.getByText('Zeigen', { exact: true }).tap(); await wait(600); check('nachschlagen', await p.getByText('So läuft dein Hotel').count() === 1); await p.getByText('Alles klar!').tap(); await wait(400);
  // das Haus mit dem Finger schieben, hinauf und wieder hinunter
  await wait(900); check('zurueckImGarten', (await haus.sicht()).y < 5); const v0 = (await haus.sicht()).y; await haus.wische({ x: W / 2, y: H * 0.45 }, { x: W / 2, y: H * 0.7 }); await haus.los(); await wait(700); const v1 = (await haus.sicht()).y; await shot('oben');
  await haus.wische({ x: W / 2, y: H * 0.7 }, { x: W / 2, y: H * 0.2 }); await haus.los(); await wait(900); check('schieben', v1 > v0 + 60 && (await haus.sicht()).y < v1 - 60);
  console.log(JSON.stringify({ teil: 'anleitung', ...ok, fehler: [...new Set(errors)].slice(0, 5) }));
  await b.close(); srv.close();
})().catch(e => { console.error('FEHLER anleitung', JSON.stringify(ok), e.message.slice(0, 500)); process.exit(1); });
