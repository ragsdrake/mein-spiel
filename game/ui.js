/**
 * Transient UI state: which sheet is open, which station's upgrade card is
 * shown (tapping a room/bar/reception in 3D opens it) and the ad overlay.
 */
import { create } from 'zustand';

const useUi = create((set) => ({
  sheet:     null,          // null | 'rooms' | 'ops' | 'staff' | 'quests' | 'hotels' | 'guests' | 'shop' | 'settings' | 'upgrade'
  focusRoom: null,
  /** Station for the upgrade card: { kind: 'room' | 'bar' | 'reception', index? } */
  target:    null,
  /** True while app/haus.js is open. */
  dollhouse: false,
  /** The puzzle covers the house; the hotel waits meanwhile. true, or { art: 'sonne' | 'polter', … } for the special ones. */
  raetsel:   false,
  /** Full screens over the house: 'karte' | 'sonne' | 'rohr' | 'kerzen' | 'film' | null */
  buehne:    null,
  /** Step whose colours are being chosen, e.g. 'gruft2-0'. */
  stilwahl:  null,
  /** Colours shown while choosing: { key, id }. */
  vorschau:  null,
  /** Job just done in the house: { area, step, cost, name, key } — its colour floods in. */
  fresh:     null,
  /** Rewarded-ad placeholder: { placement, resolve } while "playing". */
  ad:        null,
  openSheet: (tab, focusRoom = null) => set({ sheet: tab, focusRoom }),
  openUpgrade: (kind, index = null) => set({ sheet: 'upgrade', target: { kind, index } }),
  closeSheet: () => set({ sheet: null, focusRoom: null, target: null }),
}));

export default useUi;
