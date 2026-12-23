/** Slim HUD that leaves the house free: one line on top, five buttons below. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { STEINE } from '../../assets/haus/raetsel';
import {
  STAFF_HIRE_COST, barUpgradeCost, receptionUpgradeCost, starProgress, starsFor,
} from '../../game/config';
import { MILESTONES, currentEvent } from '../../game/events';
import { fmt, fmtDuration } from '../../game/format';
import { HAUS, PM, SERIES_STEP, energyNeeded } from '../../game/haus/data';
import { greatSpook, useHaus } from '../../game/haus/sim';
import { auftragDone } from '../../game/haus/auftraege';
import { openJobs } from '../../game/haus/herrichten';
import useHotel, { hausVon } from '../../game/store';
import useUi from '../../game/ui';
import { genommen, sonneOffen } from '../../game/haus/sonnenhotel';
import Txt from '../hud/Txt';
import { KapitelZeile } from './Kapitel';

const PANEL = 'rgba(36, 24, 72, 0.86)';

function Coins() {
  const coins = useHotel(s => s.coins);
  const boostUntil = useHotel(s => s.boostUntil);
  const k = useSharedValue(1);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { k.value = withSequence(withTiming(1.14, { duration: 80 }), withSpring(1)); }, [coins, k]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  const left = (boostUntil - now) / 1000;
  return (
    <View style={styles.pill}>
      <Animated.View style={pop}><Icon name="circle-multiple" size={22} color="#ffc94a" /></Animated.View>
      <Txt size={19}>{fmt(coins)}</Txt>
      {left > 0 && <View style={styles.boost}><Txt size={12}>×2 {fmtDuration(left)}</Txt></View>}
    </View>
  );
}

export function TopLine() {
  const gems = useHotel(s => s.gems);
  const earned = useHotel(s => s.hotels[HAUS].totalEarned);
  const openSheet = useUi(s => s.openSheet);
  const questReady = useHotel(s => s.haus.auftraege.some(a => auftragDone(a, s.stats)));
  const eventReady = useHotel(s => { const e = s.eventProgress(); return MILESTONES.some((m, i) => e.points >= m.points && !e.claimed.includes(i)); });
  const series = useHaus(s => s.series);
  const level = useHotel(s => s.haus.level);
  const banner = useHaus(s => Boolean(s.unfall || (s.tag && s.tag.phase !== 'nacht')));
  const mission = useHaus(s => Boolean(s.mission));   // searching needs the whole house
  const map = useHotel(s => s.haus.level > 0 || s.hausId !== 'nachtruh');
  const mapReady = useHotel(s => sonneOffen(hausVon(s, 'nachtruh')));
  const taken = useHotel(s => genommen(s.haus));
  const stars = starsFor(earned, PM);
  const ev = currentEvent();
  return (
    <View pointerEvents="box-none">
      <View style={styles.top} pointerEvents="box-none">
        <Coins />
        <View style={[styles.pill, styles.stars]} accessibilityLabel={`${stars} von 5 Sternen`}>
          <View style={styles.row}>{[0, 1, 2, 3, 4].map(i => <Icon key={i} name="star" size={15} color={i < stars ? '#ffc94a' : 'rgba(255,255,255,0.28)'} />)}</View>
          <View style={styles.bar}><View style={[styles.fill, { width: `${Math.round(starProgress(earned, PM) * 100)}%` }]} /></View>
        </View>
        <Pressable style={styles.pill} onPress={() => openSheet('shop')} accessibilityLabel="Kristall-Shop">
          <Icon name="diamond-stone" size={19} color="#c79bff" /><Txt size={17}>{gems}</Txt>
        </Pressable>
        <Pressable style={styles.gear} onPress={() => openSheet('settings')} accessibilityLabel="Einstellungen" hitSlop={6}><Icon name="cog" size={22} color="#fff" /></Pressable>
      </View>
      <View style={styles.kapitel}><KapitelZeile /></View>
      {(stars > 0 || level > 0 || map) && !mission && (
        <View style={[styles.side, banner && styles.sideLow]} pointerEvents="box-none">
          <Pressable style={styles.round} onPress={() => openSheet('quests')} accessibilityLabel="Aufträge"><Icon name="clipboard-check" size={24} color="#fff" />{questReady && <View style={styles.dot} />}</Pressable>
          <Pressable style={[styles.round, { backgroundColor: ev.dark }]} onPress={() => openSheet('event')} accessibilityLabel={`Event ${ev.name}`}><Icon name={ev.icon} size={24} color="#fff" />{eventReady && <View style={styles.dot} />}</Pressable>
          {map && <Pressable style={[styles.round, styles.map]} onPress={() => useUi.setState({ buehne: 'karte', sheet: null })} accessibilityLabel={`Karte der Nachtwelt, ${taken} von 8 Zimmern übernommen`}><Icon name="map-legend" size={24} color="#fff" />{mapReady && <View style={styles.dot} />}</Pressable>}
        </View>
      )}
      {series > 1 && (
        <Animated.View key={series} entering={FadeIn.duration(120)} exiting={FadeOut} style={styles.series} pointerEvents="none">
          <Txt size={16} color="#8dffb0">Serie ×{series}</Txt><Txt size={13}>+{Math.round(series * SERIES_STEP * 100)} %</Txt>
        </Animated.View>
      )}
    </View>
  );
}

/** The way into the puzzle, with the wisps waiting to be spent. */
export function PuzzleButton() {
  const level = useHotel(s => s.haus.level);
  const licht = useHotel(s => s.haus.licht);
  const call = useHaus(s => s.hint?.key === 'raetsel');
  const k = useSharedValue(1);
  useEffect(() => { k.value = call ? withRepeat(withSequence(withTiming(1.16, { duration: 380 }), withTiming(1, { duration: 380 })), -1) : withTiming(1); }, [call, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View style={style}>
      <Pressable onPress={() => { useUi.getState().closeSheet(); useUi.setState({ raetsel: true }); }} accessibilityRole="button" accessibilityLabel={`Rätsel ${level + 1} spielen`} style={({ pressed }) => [styles.puzzle, pressed && styles.pressed]}>
        <Icon name="puzzle" size={30} color="#fff" />
        <Txt size={12}>Rätsel {level + 1}</Txt>
        {licht > 0 && <View style={styles.licht}><Image source={STEINE.irrlicht} style={styles.lichtImg} /><Txt size={14}>{licht}</Txt></View>}
      </Pressable>
    </Animated.View>
  );
}

function Tab({ icon, label, onPress, dot, call }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.tab, call && styles.tabCall, pressed && styles.pressed]}>
      <Icon name={icon} size={25} color="#ffe9c4" />
      <Txt size={12} color="#ffe9c4">{label}</Txt>
      {dot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

function SpookButton() {
  const energy = useHotel(s => s.haus.energy);
  const need = useHotel(s => energyNeeded(s.haus.chases));
  const ready = energy >= need;
  const k = useSharedValue(1);
  useEffect(() => { k.value = ready ? withRepeat(withSequence(withTiming(1.12, { duration: 380 }), withTiming(1, { duration: 380 })), -1) : withTiming(1); }, [ready, k]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View style={style}>
      <Pressable onPress={greatSpook} disabled={!ready} accessibilityRole="button" accessibilityLabel={ready ? 'Großer Spuk bereit' : `Spuk-Energie ${energy} von ${need}`} style={[styles.spook, ready && styles.spookOn]}>
        <View style={[styles.energy, { height: `${Math.min(100, (energy / need) * 100)}%` }]} />
        <Icon name="ghost" size={34} color="#fff" />
        <Txt size={14}>SPUK</Txt>
      </Pressable>
    </Animated.View>
  );
}

export function BottomLine({ openAlbum }) {
  const openSheet = useUi(s => s.openSheet);
  const coins = useHotel(s => s.coins);
  const h = useHotel(s => s.hotels[HAUS]);
  const job = useHotel(s => openJobs(s.haus.renov).some(j => j.cost <= s.haus.licht));
  const call = useHaus(s => s.hint?.key === 'herrichten');
  const stories = useHaus(s => s.story);
  const staff = ['cleaner', 'reception', 'bar'].some(r => h.staff[r] === 0 && coins >= STAFF_HIRE_COST[r] * PM && (r !== 'bar' || h.barLevel > 0));
  const ops = coins >= Math.min(barUpgradeCost(h.barLevel, PM), receptionUpgradeCost(h.receptionLevel, PM));
  return (
    <View style={styles.bottom}>
      <Tab icon="format-paint" label="Herrichten" onPress={() => openSheet('herrichten')} dot={job} call={call} />
      <Tab icon="storefront" label="Betrieb" onPress={() => openSheet('ops')} dot={ops} />
      <SpookButton />
      <Tab icon="account-tie" label="Personal" onPress={() => openSheet('staff')} dot={staff} />
      <Tab icon="book-open-variant" label="Logbuch" onPress={openAlbum} dot={Boolean(stories)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PANEL, borderRadius: 14, paddingHorizontal: 10, height: 40 },
  stars: { flex: 1, flexDirection: 'column', gap: 3, justifyContent: 'center' },
  bar: { height: 6, width: '88%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#ffc94a' },
  boost: { backgroundColor: '#1f9a4c', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  gear: { width: 40, height: 40, borderRadius: 14, backgroundColor: PANEL, alignItems: 'center', justifyContent: 'center' },
  kapitel: { marginHorizontal: 8, marginTop: 6, zIndex: 3 },
  map: { backgroundColor: '#8a4a1a' },
  side: { position: 'absolute', left: 8, top: 106, gap: 8 },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#23814a', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  sideLow: { top: 184 },
  series: { position: 'absolute', top: 106, alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: PANEL, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  bottom: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 64, backgroundColor: '#2a1a54', borderTopWidth: 3, borderTopColor: '#5a3aa0', paddingBottom: 5,
  },
  puzzle: { width: 76, height: 76, borderRadius: 22, backgroundColor: '#e0671c', borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  licht: { position: 'absolute', top: -12, right: -6, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f7d73', borderRadius: 13, borderWidth: 2, borderColor: '#fff', paddingRight: 7, height: 27 },
  lichtImg: { width: 24, height: 24 },
  tabCall: { backgroundColor: '#12958a', borderRadius: 14 },
  tab: { width: 68, height: 52, alignItems: 'center', justifyContent: 'center' },
  spook: {
    width: 78, height: 78, borderRadius: 39, backgroundColor: '#443070', borderWidth: 4, borderColor: '#8a66d8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  spookOn: { borderColor: '#ffc94a' },
  energy: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#8f4df0' },
  pressed: { transform: [{ scale: 0.93 }] },
  dot: { position: 'absolute', top: 0, right: 6, width: 14, height: 14, borderRadius: 7, backgroundColor: '#ff3b4a', borderWidth: 2, borderColor: '#fff' },
});
