/**
 * Shared values of everything that moves, by id. The frame loop in
 * HausScene writes them; the figures only read them in animated styles, so
 * React does not render per frame.
 */
import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';

export const views = new Map();

/** Where the house stands on the screen: scale, corner, and how far it is pushed down to show the upper floors. */
export const sicht = { s: 1, left: 0, top: 0, y: 0, hoehe: 0 };
/** Screen height of a point in the picture. */
export const schirmY = (y) => sicht.top + sicht.y + y * sicht.s;

export function useMover(id) {
  const x = useSharedValue(-9999), y = useSharedValue(0), a = useSharedValue(0), r = useSharedValue(0);
  const sx = useSharedValue(1), sy = useSharedValue(1), p = useSharedValue(0);
  useEffect(() => {
    views.set(id, { x, y, a, r, sx, sy, p });
    return () => { views.delete(id); };
  }, [id, x, y, a, r, sx, sy, p]);
  return { x, y, a, r, sx, sy, p };
}

/** Write one mover; `s` turns picture pixels into screen pixels. */
export function place(id, s, { x, y, a = 1, r = 0, sx = 1, sy = 1, p = 0 }) {
  const v = views.get(id);
  if (!v) return;
  v.x.value = x * s; v.y.value = y * s; v.a.value = a; v.r.value = r; v.sx.value = sx; v.sy.value = sy; v.p.value = p;
}
