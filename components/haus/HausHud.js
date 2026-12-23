/** Slim HUD that leaves the house free: one line on top, five buttons below. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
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
import { Dehnleiste, T, stile } from './thema';

/** Height of the plank at the top (without its ornaments) and of the bar at the bottom. */
export const KOPF = 54, FUSS = 64;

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

function Rund({ icon, farbe, onPress, label, punkt }) {
  return (
    <Pressable style={styles.round} onPress={onPress} accessibilityLabel={label} hitSlop={2}>
      <View style={[styles.rundKern, { backgroundColor: farbe }]}><Icon name={icon} size={23} color="#fff" /></View>
      <Image source={T.BILD.rund} style={styles.rundRand} fadeDuration={0} />
      {punkt && <View style={styles.dot} />}
    </Pressable>
  );
}

export function TopLine({ width, oben }) {
  const gems = useHotel(s => s.gems);
  const earned = useHotel(s => s.hotels[HAUS].totalEarned);
  const openSheet = useUi(s => s.openSheet);
  const questReady = useHotel(s => s.haus.auftraege.some(a => auftragDone(a, s.stats)));
  const eventReady = useHotel(s => { const e = s.eventProgress(); return MILESTONES.some((m, i) => e.points >= m.points && !e.claimed.includes(i)); });
  const series = useHaus(s => s.series);
  const level = useHotel(s => s.haus.level);
  const banner = useHaus(s => Boolean(s.unfall));
  const mission = useHaus(s => Boolean(s.mission));   // searching needs the whole house
  const map = useHotel(s => s.haus.level > 0 || s.hausId !== 'nachtruh');
  const mapReady = useHotel(s => sonneOffen(hausVon(s, 'nachtruh')));
  const taken = useHotel(s => genommen(s.haus));
  const stars = starsFor(earned, PM);
  const ev = currentEvent();
  return (
    <View pointerEvents="box-none" style={{ paddingTop: oben }}>
      <View pointerEvents="none" style={[styles.kante, { top: 0, height: oben + 1 }]} />
      <Dehnleiste src={T.BILD.kopf} natur={220} hoch={KOPF * 220 / 150} breit={width} style={{ position: 'absolute', left: 0, top: oben }} />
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
        <View style={[styles.side, { top: oben + (banner ? 188 : 110) }]} pointerEvents="box-none">
          <Rund icon="clipboard-check" farbe={T.knopf} onPress={() => openSheet('quests')} label="Aufträge" punkt={questReady} />
          <Rund icon={ev.icon} farbe={ev.dark} onPress={() => openSheet('event')} label={`Event ${ev.name}`} punkt={eventReady} />
          {map && <Rund icon="map-legend" farbe={T.kartenknopf} onPress={() => useUi.setState({ buehne: 'karte', sheet: null })} label={`Karte der Nachtwelt, ${taken} von 8 Zimmern übernommen`} punkt={mapReady} />}
        </View>
      )}
      {series > 1 && (
        <Animated.View key={series} entering={FadeIn.duration(120)} exiting={FadeOut} style={[styles.series, { top: oben + 110 }]} pointerEvents="none">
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
        <Image source={T.BILD.kachel} style={styles.kachel} fadeDuration={0} />
        <Icon name="puzzle" size={31} color="#fff" style={styles.schatten} />
        <Txt size={13}>Rätsel {level + 1}</Txt>
        {licht > 0 && <View style={styles.licht}><Image source={STEINE.irrlicht} style={styles.lichtImg} /><Txt size={14}>{licht}</Txt></View>}
      </Pressable>
    </Animated.View>
  );
}

function Tab({ icon, label, onPress, dot, call }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.tab, call && styles.tabCall, pressed && styles.pressed]}>
      <Icon name={icon} size={25} color={T.schrift} />
      <Txt size={12} color={T.schrift}>{label}</Txt>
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
      <Pressable onPress={greatSpook} disabled={!ready} accessibilityRole="button" accessibilityLabel={ready ? 'Großer Spuk bereit' : `Spuk-Energie ${energy} von ${need}`} style={styles.spook}>
        <View style={styles.kern}>
          <View style={[styles.energy, { height: `${Math.min(100, (energy / need) * 100)}%` }]} />
          <Icon name={HAUS === 'dracula' ? 'bat' : 'ghost'} size={33} color="#fff" />
          <Txt size={14}>SPUK</Txt>
        </View>
        <Image source={T.BILD.spuk} style={styles.ring} fadeDuration={0} />
      </Pressable>
    </Animated.View>
  );
}

export function BottomLine({ openAlbum, width, unten }) {
  const openSheet = useUi(s => s.openSheet);
  const coins = useHotel(s => s.coins);
  const h = useHotel(s => s.hotels[HAUS]);
  const job = useHotel(s => openJobs(s.haus.renov).some(j => j.cost <= s.haus.licht));
  const call = useHaus(s => s.hint?.key === 'herrichten');
  const stories = useHaus(s => s.story);
  const staff = ['cleaner', 'reception', 'bar'].some(r => h.staff[r] === 0 && coins >= STAFF_HIRE_COST[r] * PM && (r !== 'bar' || h.barLevel > 0));
  const ops = coins >= Math.min(barUpgradeCost(h.barLevel, PM), receptionUpgradeCost(h.receptionLevel, PM));
  return (
    <View style={[styles.bottom, { height: FUSS + unten, paddingBottom: 5 + unten }]}>
      <View pointerEvents="none" style={[styles.kante, { bottom: 0, height: unten + 1 }]} />
      <Dehnleiste src={T.BILD.leiste} natur={260} hoch={FUSS * 260 / 184} breit={width} style={{ position: 'absolute', left: 0, bottom: unten }} />
      <Tab icon="format-paint" label="Herrichten" onPress={() => openSheet('herrichten')} dot={job} call={call} />
      <Tab icon="storefront" label="Betrieb" onPress={() => openSheet('ops')} dot={ops} />
      <SpookButton />
      <Tab icon="account-tie" label="Personal" onPress={() => openSheet('staff')} dot={staff} />
      <Tab icon="book-open-variant" label="Logbuch" onPress={openAlbum} dot={Boolean(stories)} />
    </View>
  );
}

const styles = stile(({ fach, fachRand, kante, kern, energie, akzent, ruf }) => ({
  row: { flexDirection: 'row' },
  kante: { position: 'absolute', left: 0, right: 0, backgroundColor: kante },
  top: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: KOPF - 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: fach, borderWidth: 1.5, borderColor: fachRand, borderRadius: 12, paddingHorizontal: 9, height: 38 },
  stars: { flex: 1, flexDirection: 'column', gap: 3, justifyContent: 'center' },
  bar: { height: 6, width: '88%', borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: akzent },
  boost: { position: 'absolute', left: 30, bottom: -11, backgroundColor: '#1f9a4c', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  gear: { width: 38, height: 38, borderRadius: 12, backgroundColor: fach, borderWidth: 1.5, borderColor: fachRand, alignItems: 'center', justifyContent: 'center' },
  kapitel: { marginHorizontal: 8, marginTop: 9, zIndex: 3 },
  side: { position: 'absolute', left: 6, gap: 5 },
  round: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  rundKern: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rundRand: { position: 'absolute', left: 0, top: 0, width: 54, height: 54 },
  series: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: kern, borderWidth: 2, borderColor: fachRand, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingHorizontal: 8 },
  puzzle: { width: 88, height: 91, alignItems: 'center', justifyContent: 'center' },
  kachel: { position: 'absolute', left: 0, top: 0, width: 88, height: 91 },
  schatten: { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3, marginTop: 6 },
  licht: { position: 'absolute', top: -10, right: -4, flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f7d73', borderRadius: 13, borderWidth: 2, borderColor: '#fff', paddingRight: 7, height: 27 },
  lichtImg: { width: 24, height: 24 },
  tabCall: { backgroundColor: ruf, borderRadius: 14 },
  tab: { width: 64, height: 50, alignItems: 'center', justifyContent: 'center' },
  // the ring is 420 x 340 with a hole of radius 110 in its middle
  spook: { width: 88, height: 84, marginBottom: 5, alignItems: 'center', justifyContent: 'center' },
  kern: { width: 76, height: 76, borderRadius: 38, backgroundColor: kern, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', left: -20, top: -10, width: 128, height: 104 },
  energy: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: energie },
  pressed: { transform: [{ scale: 0.93 }] },
  dot: { position: 'absolute', top: 0, right: 4, width: 14, height: 14, borderRadius: 7, backgroundColor: '#ff3b4a', borderWidth: 2, borderColor: '#fff' },
}));
