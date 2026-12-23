/**
 * app/haus.js — the monster hotels as dollhouses: Nachtruh and Burg Dracula.
 * Same save game, menus, quests and events as the main screen; new are the
 * house, the wishes, the guests' stories, the film, the puzzles, the mishaps
 * and the human hotel across the street (game/haus).
 */

import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HausScene from '../components/haus/HausScene';
import { MissionBanner } from '../components/haus/Auftraege';
import { Anleitung, Gastgeber, useAnleitung } from '../components/haus/Anleitung';
import { BottomLine, FUSS, PuzzleButton, TopLine } from '../components/haus/HausHud';
import { T, faerbe } from '../components/haus/thema';
import Film from '../components/haus/Film';
import { Karte, Uebernahme } from '../components/haus/Karte';
import { KapitelEnde } from '../components/haus/Kapitel';
import Logbuch from '../components/haus/Steckbrief';
import StilWahl from '../components/haus/Stil';
import { StoryPopup } from '../components/haus/Stories';
import { MorgenBanner } from '../components/haus/Morgen';
import { KerzenSpiel, RohrSpiel, UnfallBanner } from '../components/haus/Zwischenfall';
import BuildSheet from '../components/hud/BuildSheet';
import { AdOverlay, NightSummaryToast, OfflinePopup, StarUpPopup } from '../components/hud/Popups';
import Raetsel from '../components/raetsel/Raetsel';
import { applyTempo } from '../game/config';
import { HAUS, HAUS_TEMPO, IMG } from '../game/haus/data';
import { levelCap } from '../game/haus/herrichten';
import { klang } from '../game/haus/klang';
import { resetHaus } from '../game/haus/sim';
import useSessionTracking from '../game/session';
import useHotel from '../game/store';
import { anpassen, musik, ton, wecken } from '../game/ton';
import useUi from '../game/ui';

klang.play = ton;   // the rules may make a noise

/** The walls fill the width; the house is taller than the screen, stands on the garden and can be pushed down (HausScene). */
function fit(w, h, below) {
  const free = h - below;
  const s = Math.max(w / IMG.w, Math.min(w / 960, free / 1650));
  return { s, left: (w - IMG.w * s) / 2, top: Math.min(0, free - IMG.h * s), hoehe: free };
}

/** Mounted afresh for every house: the tables in game/haus/data.js change with it. */
function Game() {
  const win = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const [album, setAlbum] = useState(false);
  const w = Math.min(win.width, win.height * 0.62);
  const view = fit(w, win.height, FUSS + safe.bottom);
  const intro = useHotel(s => s.haus.intro);
  const buehne = useUi(s => s.buehne);
  const belegt = useUi(s => Boolean(s.sheet || s.buehne || s.raetsel || s.stilwahl)) || album;
  const size = { width: w, height: win.height, safe };
  useEffect(() => {
    musik(HAUS === 'dracula' ? 'musik_burg' : 'musik_haus');   // begins with the first touch
    const sub = AppState.addEventListener('change', (st) => anpassen(st === 'active'));
    return () => { sub.remove(); musik(null); };
  }, []);
  useAnleitung();
  const seen = useCallback(() => { useHotel.getState().hausPatch({ intro: true }); useUi.setState({ buehne: null }); }, []);

  return (
    <View style={styles.page}>
      <View style={[styles.phone, { width: w, backgroundColor: T.himmel }]} onTouchStart={wecken} onPointerDown={wecken}>
        <HausScene {...view} oben={safe.top} />
        <View style={styles.top} pointerEvents="box-none"><TopLine width={w} oben={safe.top} /></View>
        <View style={styles.bottom} pointerEvents="box-none"><BottomLine openAlbum={() => setAlbum(true)} width={w} unten={safe.bottom} /></View>
        <View style={[styles.puzzle, { bottom: FUSS + safe.bottom + 26 }]} pointerEvents="box-none"><PuzzleButton /></View>
        <Gastgeber oben={safe.top} unten={FUSS + safe.bottom} />
        <MissionBanner top={safe.top + 112} />
        <UnfallBanner top={safe.top + 112} />
        <MorgenBanner top={safe.top + 54} />
        <NightSummaryToast />
        <BuildSheet />
        <StilWahl bottom={safe.bottom} />
        {buehne === 'karte' && <Karte {...size} />}
        {buehne === 'sonne' && <Uebernahme {...size} />}
        {buehne === 'rohr' && <RohrSpiel {...size} />}
        {buehne === 'kerzen' && <KerzenSpiel {...size} />}
        <Anleitung {...size} />
        <Raetsel {...size} />
        {album && <Logbuch onClose={() => setAlbum(false)} {...size} />}
        {/* stories, chapters and stars wait until the menu is closed */}
        {!belegt && <StoryPopup />}
        {!belegt && <KapitelEnde />}
        {!belegt && <StarUpPopup />}
        {intro && <OfflinePopup />}
        {(!intro || buehne === 'film') && <Film {...size} nochmal={intro} onEnd={seen} />}
        <AdOverlay />
      </View>
    </View>
  );
}

export default function HausScreen() {
  const [loaded, setLoaded] = useState(() => useHotel.persist.hasHydrated());
  const [tempo, setTempo] = useState(false);
  const ready = useHotel(s => s.haus.ready);
  const hausId = useHotel(s => s.hausId);
  useSessionTracking();

  useEffect(() => {
    // loading may have finished between the first render and this effect
    if (useHotel.persist.hasHydrated()) setLoaded(true);
    return useHotel.persist.onFinishHydration(() => setLoaded(true));
  }, []);
  // prices of the dollhouse apply only while this screen is open
  useEffect(() => {
    const undo = applyTempo(HAUS_TEMPO);
    useUi.setState({ dollhouse: true });
    faerbe(true);
    // furniture decides how far a room can grow
    useHotel.setState({ roomCap: (i) => levelCap(useHotel.getState().haus.renov, i) });
    setTempo(true);
    return () => { undo(); faerbe(false); useUi.setState({ dollhouse: false, raetsel: false, buehne: null, stilwahl: null }); useHotel.setState({ roomCap: null }); };
  }, []);
  // first start of a house, and again after "Spielstand zurücksetzen"
  useEffect(() => {
    if (!loaded || ready) return;
    useHotel.setState({ activeHotel: hausId });
    resetHaus();
    useUi.getState().closeSheet();
    useHotel.getState().hausStart();
  }, [loaded, ready, hausId]);
  useEffect(() => { if (loaded && ready) useHotel.getState().hausOpen(); }, [loaded, ready, hausId]);

  return loaded && tempo && ready ? <Game key={hausId} /> : <View style={styles.page} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#120d26', alignItems: 'center' },
  // 'clip' because a browser can still push the content of a 'hidden' box aside
  phone: { flex: 1, overflow: Platform.OS === 'web' ? 'clip' : 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, top: 0 },
  puzzle: { position: 'absolute', right: 10 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
