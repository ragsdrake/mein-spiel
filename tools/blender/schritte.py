"""Welcher Gegenstand gehoert zu welchem Schritt beim Herrichten?

nachtruh.py --gruppen faerbt damit alles in flachen Nummern ein (Rot = Bereich, Gruen = Schritt);
haus_schritte.py schneidet daraus die farbigen Teilbilder fuer das Spiel.
"""
import re
from kit import *

BEREICHE = ['haus', 'empfang', 'bar', 'gruft1', 'gruft2', 'mondschein', 'spinnweben', 'turm', 'koenigsgruft', 'bibliothek', 'nebelbad']
BURG = ['haus', 'empfang', 'bar', 'kerker', 'turmgemach', 'rot', 'loft', 'ahnen', 'suite', 'blutmond', 'nachtfluegel']  # burg.py merkt sich den Schritt selbst
WAND = set('Rueckwand Zwickel Flurwand Flurende Treppe Laeufer Seitenwand Dielen Decke Deckenbalken Leiste Taefelung Taefelleiste Tapete Mauerwerk Bogen Durchgang Tuerblatt Band Tuerring Schild Scheibe Sprossen Stern Mondscheibe Mond Fensterring Koenigssaeule Goldring Schleimfaden Tropfen'.split())
LICHT = set('Kerze flame Kette LampeGlas LampeHut LampeOben LampeStab LampeUnten Reif Arm Leuchter Saeule PilzStiel Pilzlampe Nachttisch Kessel Tee Blase'.split())
MOEBEL = {
    'reception': 'Tresen TresenKorpus Kuerbis Auge Nase Mund Stiel Glocke Buch', 'bar': 'Bar BarFront BarFuss Hocker Stange Fussring Schaedel Kiefer Hoehle',
    'gruft1': 'Podest', 'gruft2': 'Podest Grabstein Schaedel Kiefer Hoehle', 'mondschein': 'Bettkasten Bettpfosten Himmel Volant Vorhang Kopfteil',
    'spinnweben': 'Netz Netzpfosten Knauf', 'turm': 'Bettrahmen Kette', 'koenigsgruft': 'Stufen Vorhang Schabracke'}
HIMMEL = set('Himmel Vollmond Krater Huegel Himmelsstern Schloss Schlossdach Fenster Ast'.split())
DACH = set('Bein Beschlag Dachziegel Faden Giebelwand Hocker Kerze flame Kugel Labium Orgelkasten Ortgang Pfeife Pult Spitze Tastatur Tasten Truhe Turmdach Turmkranz Turmkugel Turmspitze Turmziegel'.split())

def schritt(o):
    """(Bereich, Schritt 0 bis 3) eines Objekts."""
    n, b = re.sub(r'\.\d+$', '', o.name), o['bereich']
    if 'schritt' in o: return {'garden': 'haus', 'house': 'haus', 'reception': 'empfang'}.get(b, b), o['schritt']
    if b == 'garden': return 'haus', 0 if n in HIMMEL else 3
    if b == 'house': return 'haus', 2 if n in DACH else 1
    raum = 'empfang' if b == 'reception' else b
    stoff = o.data.materials and o.data.materials[0].name.startswith('stoff_')
    if n in MOEBEL[b].split() or n == 'Kissen' or (o.parent and o.parent.name.startswith('Sarg')) or (n == 'Decke' and stoff): return raum, 1
    if n == 'Laeufer' and b == 'koenigsgruft': return raum, 3
    return raum, 0 if n in WAND else 2 if n in LICHT else 3

def nummern(burg=False):
    ms = {}; namen = BURG if burg else BEREICHE
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = True
        if o.type not in ('MESH', 'CURVE'): continue
        b, s = schritt(o); k = (namen.index(b), s)
        if k not in ms:
            m = ms[k] = bpy.data.materials.new(f'nr{k}'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
            e = nt.nodes.new('ShaderNodeEmission'); a = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], a.inputs[0])
            e.inputs[0].default_value = ((k[0] + 1) * 22 / 255, (k[1] + 1) * 60 / 255, 0, 1)
        o.data.materials.clear(); o.data.materials.append(ms[k])
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    cy = sc.cycles; cy.samples = 1; cy.use_denoising = False; cy.use_adaptive_sampling = False; cy.max_bounces = 0; cy.pixel_filter_type = 'BOX'; cy.filter_width = 0.01
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
