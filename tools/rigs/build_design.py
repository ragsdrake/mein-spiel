"""Baut aus rig.js + scene.js die Claude-Design-Seiten. Aufruf: build_design.py <zielordner> <haus-url> <haus-greybox-url> [<koch-film-url> <koch-standbild-url>]"""
import json, pathlib, sys
SRC = pathlib.Path(__file__).resolve().parents[2] / 'assets/rigs/werwolf'
OUT = pathlib.Path(sys.argv[1]) / 'project'
OUT.mkdir(parents=True, exist_ok=True)
TEILE, KUECHE, KESSEL = ('/_blob/70b7058237fc11bf188fe71747d6b1a1', '/_blob/38f11765c2ae5cff135f55e748a1bcc1', '/_blob/75fd4af20f4a2d53920a2724aa237583')
HEAD = '''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap">
<style>
body{margin:0}
a{color:#ffb84d}a:hover{color:#ffe0a3}
</style>
</helmet>
'''
FONT = "font-family: 'Baloo 2', 'Trebuchet MS', sans-serif"
main = HEAD % 'Werwolf-Koch in Bewegung' + f'''<div style="width: 1200px; height: 960px; box-sizing: border-box; background: #1d1230; color: #fff3dc; {FONT}; display: flex; flex-direction: column">
<canvas ref="{{{{ canvas }}}}" width="2400" height="1600" role="img" aria-label="Der Werwolf-Koch bewegt sich in der Hotelküche neben einem Kessel" style="width: 1200px; height: 800px; display: block; background: #33203f"></canvas>
<div style="display: none">
<img ref="{{{{ teile }}}}" src="{TEILE}" alt="">
<img ref="{{{{ kueche }}}}" src="{KUECHE}" alt="">
<img ref="{{{{ kessel }}}}" src="{KESSEL}" alt="">
</div>
<div style="flex-grow: 1; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 24px">
<h1 style="margin: 0; font-size: 34px; line-height: 1.05; font-weight: 800; width: 150px">Werwolf-Koch</h1>
<div style="display: flex; gap: 10px">
<sc-for list="{{{{ clips }}}}" as="clip" hint-placeholder-count="7">
<button type="button" onClick="{{{{ clip.pick }}}}" aria-pressed="{{{{ clip.on }}}}" style="font: inherit; font-size: 20px; font-weight: 800; height: 56px; padding: 0 16px; border-radius: 16px; border: 3px solid #120a1f; cursor: pointer; background: {{{{ clip.bg }}}}; color: {{{{ clip.fg }}}}">{{{{ clip.label }}}}</button>
</sc-for>
</div>
<button type="button" onClick="{{{{ toggleBones }}}}" aria-pressed="{{{{ bones }}}}" style="font: inherit; font-size: 20px; font-weight: 800; height: 56px; padding: 0 16px; border-radius: 16px; border: 3px solid #ffd45e; cursor: pointer; background: {{{{ boneBg }}}}; color: {{{{ boneFg }}}}">Skelett</button>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1200,"height":960}}}}'>
''' + (SRC / 'rig.js').read_text().split('if (typeof module')[0] + (SRC / 'scene.js').read_text() + '''
const LABELS = [['auto', 'Alles'], ['ruhe', 'Ruhe'], ['kochen', 'Kochen'], ['probieren', 'Probieren'], ['winken', 'Winken'], ['jubeln', 'Jubeln'], ['gehen', 'Gehen']];
const STILL = { auto: 1.2, ruhe: 1, kochen: 1.2, probieren: 2.5, winken: 1.1, jubeln: 1.28, gehen: 0.4 };
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { clip: 'auto', bones: false };
    this.canvas = { current: null }; this.teile = { current: null }; this.kueche = { current: null }; this.kessel = { current: null };
  }
  componentDidMount() {
    this.alive = true;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onCalm = () => { this.still(); this.run(); };
    this.calm.addEventListener('change', this.onCalm);
    this.wait();
  }
  componentWillUnmount() { this.alive = false; cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.calm.removeEventListener('change', this.onCalm); }
  wait() {
    const im = { teile: this.teile.current, kueche: this.kueche.current, kessel: this.kessel.current };
    const ok = this.canvas.current && Object.values(im).every((i) => i && i.complete && i.naturalWidth);
    if (!this.alive) return;
    if (!ok) { this.timer = setTimeout(() => this.wait(), 80); return; }
    this.scene = new KitchenScene.Scene(im);
    this.still(); this.run();
  }
  still() { // Eine feste Pose zeichnen (auch bei reduzierter Bewegung)
    if (!this.scene) return;
    const { clip } = this.state;
    if (this.calm.matches) {
      const s = new KitchenScene.Scene(this.scene.img); s.choose(clip);
      for (let t = 0; t < STILL[clip]; t += 1 / 60) s.step(1 / 60);
      this.scene = s;
    }
    this.scene.bones = this.state.bones;
    this.paint();
  }
  paint() {
    const c = this.canvas.current && this.canvas.current.getContext('2d');
    if (!c) return;
    c.setTransform(2, 0, 0, 2, 0, 0); this.scene.draw(c);
  }
  run() {
    cancelAnimationFrame(this.raf);
    if (this.calm.matches || !this.scene) return;
    let last = performance.now();
    const tick = (now) => {
      if (!this.alive) return;
      this.scene.step(Math.min(0.05, Math.max(0, (now - last) / 1000))); last = now;
      this.paint(); this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  componentDidUpdate(_, prev) {
    if (!this.scene) return;
    if (prev && prev.clip !== this.state.clip) this.scene.choose(this.state.clip);
    this.scene.bones = this.state.bones;
    if (this.calm.matches) this.still();
  }
  renderVals() {
    const { clip, bones } = this.state;
    return {
      canvas: this.canvas, teile: this.teile, kueche: this.kueche, kessel: this.kessel, bones,
      boneBg: bones ? '#ffd45e' : '#1d1230', boneFg: bones ? '#1d1230' : '#ffd45e',
      toggleBones: () => this.setState({ bones: !this.state.bones }),
      clips: LABELS.map(([id, label]) => ({
        label, on: clip === id, bg: clip === id ? '#ff9a2e' : '#4a3166', fg: clip === id ? '#24102e' : '#fff3dc',
        pick: () => this.setState({ clip: id }),
      })),
    };
  }
}
</script>
</body>
</html>
'''
(OUT / 'Main.dc.html').write_text(main)
parts = HEAD % 'Teile des Werwolf-Kochs' + f'''<div style="width: 1200px; height: 960px; box-sizing: border-box; padding: 40px 44px 36px; background: #57406b; color: #fff3dc; {FONT}; display: flex; flex-direction: column; justify-content: space-between">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 32px">
<h1 style="margin: 0; font-size: 44px; line-height: 1.1; font-weight: 800">Die Einzelteile</h1>
<p style="margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600">Vier Gesichter, zwei Hände und alles, was sich einzeln bewegt</p>
</div>
<img src="{TEILE}" alt="Gemalte Einzelteile: vier Köpfe, Kochmütze, Körper, Schwanz, Löffel, Oberarm, Faust, offene Pfote und Bein" style="width: 1112px; height: 738px; object-fit: contain; display: block">
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1200,"height":960}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
(OUT / 'Teile.dc.html').write_text(parts)
# Blender-Gegenstueck: eine animierte Datei, oben fertig gerendert, unten Greybox -> beide Bilder laufen immer synchron
HAUS, HAUSGRAU, FILM, STAND = (sys.argv[2:6] + ['', ''])[:4]
BTN = 'font: inherit; font-size: 20px; font-weight: 800; height: 56px; padding: 0 18px; border-radius: 16px; border: 3px solid #120a1f; cursor: pointer'
blender = HEAD % 'Werwolf-Koch aus Blender' + f'''<div style="width: 1200px; height: 960px; box-sizing: border-box; background: #1d1230; color: #fff3dc; {FONT}; display: flex; flex-direction: column">
<div style="position: relative; width: 1200px; height: 800px; overflow: hidden; background: #33203f">
<img src="{{{{ src }}}}" alt="Fertig gerenderter Werwolf-Koch mit Fell rührt im Kessel und probiert die Suppe" style="position: absolute; left: 0; top: 0; width: 1200px; height: 1600px; display: block">
<div style="position: absolute; left: 0; top: 0; width: 1200px; height: 800px; overflow: hidden; clip-path: {{{{ clip }}}}">
<img src="{{{{ src }}}}" alt="Dieselbe Szene als graue Greybox aus einfachen Klötzen" style="position: absolute; left: 0; top: -800px; width: 1200px; height: 1600px; display: block">
</div>
<div style="position: absolute; top: 0; left: {{{{ line }}}}; width: 6px; height: 800px; background: #ffd45e; opacity: {{{{ lineOn }}}}"></div>
</div>
<div style="flex-grow: 1; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 24px">
<h1 style="margin: 0; font-size: 34px; line-height: 1.05; font-weight: 800; width: 210px">In Blender gebaut</h1>
<label style="display: flex; align-items: center; gap: 16px; font-size: 22px; font-weight: 800">Fertig
<input type="range" min="0" max="100" value="{{{{ wipe }}}}" onInput="{{{{ slide }}}}" aria-label="Anteil der Greybox im Bild" style="width: 320px; height: 44px; accent-color: #ff9a2e; cursor: pointer">
Greybox</label>
<div style="display: flex; gap: 10px">
<sc-for list="{{{{ views }}}}" as="v" hint-placeholder-count="3">
<button type="button" onClick="{{{{ v.pick }}}}" aria-pressed="{{{{ v.on }}}}" style="{BTN}; background: {{{{ v.bg }}}}; color: {{{{ v.fg }}}}">{{{{ v.label }}}}</button>
</sc-for>
<button type="button" onClick="{{{{ toggle }}}}" style="{BTN}; width: 104px; border-color: #ffd45e; background: #1d1230; color: #ffd45e">{{{{ playLabel }}}}</button>
</div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1200,"height":960}}}}'>
class Component extends DCLogic {{
  constructor(props) {{
    super(props);
    this.state = {{ wipe: 50, play: !window.matchMedia('(prefers-reduced-motion: reduce)').matches }};
  }}
  renderVals() {{
    const {{ wipe, play }} = this.state;
    return {{
      wipe, src: play ? '{FILM}' : '{STAND}', clip: `inset(0 ${{100 - wipe}}% 0 0)`, line: `calc(${{wipe}}% - 3px)`, lineOn: wipe > 0 && wipe < 100 ? 1 : 0,
      slide: (e) => this.setState({{ wipe: Number(e.target.value) }}),
      playLabel: play ? 'Pause' : 'Start', toggle: () => this.setState({{ play: !play }}),
      views: [['Fertig', 0], ['Halb', 50], ['Greybox', 100]].map(([label, w]) => ({{
        label, on: wipe === w, bg: wipe === w ? '#ff9a2e' : '#4a3166', fg: wipe === w ? '#24102e' : '#fff3dc', pick: () => this.setState({{ wipe: w }}),
      }})),
    }};
  }}
}}
</script>
</body>
</html>
'''
if FILM: (OUT / 'Blender.dc.html').write_text(blender)
hotel = HEAD % 'Spukhotel Nachtruh in 3D' + f'''<div style="width: 1080px; height: 2040px; box-sizing: border-box; background: #1d1230; color: #fff3dc; {FONT}; display: flex; flex-direction: column">
<div style="position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #1b2150">
<img src="{HAUS}" alt="Fertig gerendertes Spukhotel Nachtruh, vorn aufgeschnitten: Empfang, Bar, sechs Zimmer, Dachboden mit Orgel, Garten und Gespenster als Gäste" style="position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; display: block">
<img src="{HAUSGRAU}" alt="Dasselbe Hotel als graue Greybox" style="position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; display: block; clip-path: {{{{ clip }}}}">
<div style="position: absolute; top: 0; left: {{{{ line }}}}; width: 6px; height: 1920px; background: #ffd45e; opacity: {{{{ lineOn }}}}"></div>
</div>
<div style="flex-grow: 1; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; gap: 24px">
<h1 style="margin: 0; font-size: 34px; line-height: 1.05; font-weight: 800; width: 170px">Spukhotel Nachtruh</h1>
<label style="display: flex; align-items: center; gap: 16px; font-size: 22px; font-weight: 800">Fertig
<input type="range" min="0" max="100" value="{{{{ wipe }}}}" onInput="{{{{ slide }}}}" aria-label="Anteil der Greybox im Bild" style="width: 270px; height: 44px; accent-color: #ff9a2e; cursor: pointer">
Greybox</label>
<div style="display: flex; gap: 10px">
<sc-for list="{{{{ views }}}}" as="v" hint-placeholder-count="3">
<button type="button" onClick="{{{{ v.pick }}}}" aria-pressed="{{{{ v.on }}}}" style="{BTN}; background: {{{{ v.bg }}}}; color: {{{{ v.fg }}}}">{{{{ v.label }}}}</button>
</sc-for>
</div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1080,"height":2040}}}}'>
class Component extends DCLogic {{
  constructor(props) {{ super(props); this.state = {{ wipe: 0 }}; }}
  renderVals() {{
    const {{ wipe }} = this.state;
    return {{
      wipe, clip: `inset(0 ${{100 - wipe}}% 0 0)`, line: `calc(${{wipe}}% - 3px)`, lineOn: wipe > 0 && wipe < 100 ? 1 : 0,
      slide: (e) => this.setState({{ wipe: Number(e.target.value) }}),
      views: [['Fertig', 0], ['Halb', 50], ['Greybox', 100]].map(([label, w]) => ({{
        label, on: wipe === w, bg: wipe === w ? '#ff9a2e' : '#4a3166', fg: wipe === w ? '#24102e' : '#fff3dc', pick: () => this.setState({{ wipe: w }}),
      }})),
    }};
  }}
}}
</script>
</body>
</html>
'''
(OUT / 'Hotel.dc.html').write_text(hotel)
boards = {'Hotel.dc.html': {'x': -1160, 'y': 0, 'w': 1080, 'h': 2040, 'title': 'Spukhotel Nachtruh in 3D', 'is_interactive': True},
          'Main.dc.html': {'x': 0, 'y': 0, 'w': 1200, 'h': 960, 'title': 'Werwolf-Koch', 'is_interactive': True},
          'Teile.dc.html': {'x': 1280, 'y': 0, 'w': 1200, 'h': 960, 'title': 'Einzelteile'}}
if FILM: boards['Blender.dc.html'] = {'x': 0, 'y': 1040, 'w': 1200, 'h': 960, 'title': 'Blender: Greybox und Render', 'is_interactive': True}
(OUT / 'canvas.json').write_text(json.dumps({
    'v': 3, 'createdOnFiles': {'v': 1, 'at': '2026-12-22T22:30:00Z'}, 'title': 'Spukhotel Figuren', 'launch': {'view': 'canvas'}, 'pages': [],
    'boards': boards, 'order': list(boards), 'notes': {}, 'designSystems': []}, ensure_ascii=False))
