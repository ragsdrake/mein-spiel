/** game/session.js — keeps "last seen" fresh and hands out offline earnings. */

import { useEffect } from 'react';
import { AppState } from 'react-native';
import useHotel from './store';

/** Save "last seen" regularly and compute offline earnings on launch / resume. */
export default function useSessionTracking() {
  useEffect(() => {
    const onHydrated = () => {
      useHotel.getState().computeOffline();
      useHotel.getState().touch();
    };
    if (useHotel.persist.hasHydrated()) onHydrated();
    const unsubHydrate = useHotel.persist.onFinishHydration(onHydrated);

    const beat = setInterval(() => useHotel.getState().touch(), 5000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        useHotel.getState().computeOffline();
      }
      useHotel.getState().touch();
    });
    return () => {
      unsubHydrate();
      clearInterval(beat);
      sub.remove();
    };
  }, []);
}
