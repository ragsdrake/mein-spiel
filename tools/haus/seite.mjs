/**
 * Packt dist-haus (npm run haus:web) in eine einzige HTML-Datei zum Verschicken:
 *   node tools/haus/seite.mjs <ziel.html>
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const root = new URL('../../dist-haus', import.meta.url).pathname;
const dir = join(root, '_expo/static/js/web');
const TYPE = { '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg' };
// only what the game shows: its pictures, the display font and one icon font
const used = (p) => /^\/assets\/assets\/(haus|burg)\//.test(p) || /LilitaOne_400Regular|\/MaterialCommunityIcons\./.test(p);
let n = 0;
let js = readFileSync(join(dir, readdirSync(dir).find(f => f.startsWith('entry') && f.endsWith('.js'))), 'utf8');
js = js.replace(/"(\/assets\/[^"]+\.(?:webp|png|ttf|mp3))"/g, (all, p) => {
  if (!used(p)) return all;
  n++;
  return `"data:${TYPE[extname(p)]};base64,${readFileSync(join(root, p)).toString('base64')}"`;
});
js = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Spukhotel Nachtruh</title>
<meta name="claude:search" content="Idle Game mit Rätseln: Nach einer Sturmnacht ist vom Spukhotel nur ein Zimmer übrig. Müde Gespenster unterbringen, Drei-gewinnt-Rätsel lösen, das Haus wieder aufbauen und einrichten, Rohrbrüche und Diebe meistern, das Hotel Sonnenschein der Menschen übernehmen und in Burg Dracula vor Sonnenaufgang die Vorhänge zuziehen. Mit Film, Musik und Geräuschen. Hochkant fürs Handy, lila Bedienleiste, 3D-Figuren.">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
html, body { height: 100%; margin: 0; background: #171230; overscroll-behavior: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
body { overflow: hidden; }
#root { display: flex; height: 100%; flex: 1; }
</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`;
writeFileSync(process.argv[2], html);
console.log(`${n} Dateien eingebettet, ${(html.length / 1e6).toFixed(1)} MB`);
