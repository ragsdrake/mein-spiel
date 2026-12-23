"""Masse von Burg Dracula, gemeinsam fuer burg.py und die Schnittwerkzeuge (Einheiten wie in nachtruh.py)."""
#          Name            x0    x1    z0    Hoehe
BURG = {'bar':         (-3.40, -0.62, 0.62, 2.80), 'empfang':  (-0.46, 3.40, 0.62, 2.80),
        'kerker':      (-3.40, -0.72, 3.64, 2.26), 'rot':      (-0.56, 3.40, 3.64, 2.26),
        'ahnen':       (-3.40, 0.78, 6.06, 2.26),  'loft':     (0.94, 3.40, 6.06, 2.26),
        'turmgemach':  (-3.52, -1.22, 8.48, 2.46), 'suite':    (-0.98, 3.40, 8.48, 2.40)}
#  Fenster mit Vorhang: Mitte x, Hoehe ueber Boden, Breite, Hoehe
FENSTER = {'kerker': (-1.90, 1.02, 0.46, 0.84), 'rot': (0.92, 0.82, 0.62, 1.14), 'ahnen': (-0.66, 0.80, 0.60, 1.14),
           'loft': (2.10, 1.02, 0.46, 0.84), 'turmgemach': (-2.72, 1.12, 0.74, 1.02), 'suite': (0.42, 0.88, 0.66, 1.20)}
TUEREN = [(-1.02, 0.62), (-1.12, 3.64), (-0.08, 3.64), (0.32, 6.06), (1.38, 6.06), (-1.66, 8.48), (-0.48, 8.48)]
