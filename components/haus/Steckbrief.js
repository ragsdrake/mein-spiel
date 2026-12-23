/** The logbook: every guest as a wanted poster whose photo moves. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES, FILM } from './bilder';
import { starsFor } from '../../game/config';
import { HEALED_BONUS, STORY_AT } from '../../game/haus/data';
import { SONNE } from '../../game/haus/sonnenhotel';
import { STORIES } from '../../game/haus/stories';
import { getHotel } from '../../game/hotels';
import useHotel from '../../game/store';
import { BRIEF_AB } from '../../game/haus/haeuser';
import { ton } from '../../game/ton';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';

const partsOf = (n = 0) => STORY_AT.filter(a => n >= a).length;
const LOHN = [120, 250, 480, 900, 1600, 5000];
const POSEN = (id) => [`${id}-muede`, `${id}-muede`, `${id}-froh`, `${id}-buh`];

/** A photo that lives: it sways, changes its pose and lunges at the viewer now and then. */
function Foto({ posen, size, dunkel }) {
  const [i, setI] = useState(0);
  const k = useSharedValue(0), hop = useSharedValue(1);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 1500 }), withTiming(-1, { duration: 1500 })), -1); }, [k]);
  useEffect(() => {
    if (dunkel) return undefined;
    const t = setInterval(() => setI(x => x + 1), 1700 + (posen[0].length % 5) * 130);
    return () => clearInterval(t);
  }, [dunkel, posen]);
  const pose = posen[i % posen.length];
  useEffect(() => { if (pose.endsWith('-buh') || pose.endsWith('-angst')) hop.value = withSequence(withTiming(1.45, { duration: 170 }), withDelay(500, withTiming(1, { duration: 300 }))); }, [pose, i, hop]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * size * 0.05 }, { rotate: `${k.value * 3}deg` }, { scale: hop.value }] }));
  return (
    <View style={[styles.foto, { width: size, height: size * 1.05 }]}>
      <Animated.Image source={FIGURES[pose]} style={[{ width: size * 0.92, height: size * 1.15 }, styles.sepia, dunkel && styles.schatten, style]} resizeMode="contain" />
      <View pointerEvents="none" style={styles.toenung} />
      {dunkel && <Text style={[styles.frage, { fontSize: size * 0.5 }]}>?</Text>}
    </View>
  );
}

function Plakat({ p, width, onPress, i }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={`Steckbrief ${p.name}`} style={{ width, height: width * 1.42, transform: [{ rotate: `${[-1.6, 1.2, 0.9, -1.1][i % 4]}deg` }] }}>
      <Image source={FILM.pergament} style={styles.papier} resizeMode="stretch" />
      <View style={styles.nagel} />
      <View style={styles.innen}>
        <Text style={[styles.gesucht, { fontSize: width * 0.155 }]}>GESUCHT</Text>
        <Foto posen={p.posen} size={width * 0.58} dunkel={p.dunkel} />
        <Text numberOfLines={1} style={[styles.name, { fontSize: width * Math.min(0.105, 1.45 / p.name.length) }]}>{p.name}</Text>
        <Text numberOfLines={3} style={[styles.wegen, { fontSize: width * 0.069, lineHeight: width * 0.082 }]}>{p.wegen}</Text>
        <Text numberOfLines={1} style={[styles.lohn, { fontSize: width * 0.085 }]}>{p.lohn}</Text>
      </View>
      {p.stempel && <View style={styles.stempel}><Text style={[styles.stempelText, { fontSize: width * 0.1 }]}>{p.stempel}</Text></View>}
      {p.stand != null && <View style={styles.siegel}>{[0, 1, 2].map(k => <View key={k} style={[styles.punkt, k < p.stand && styles.punktAn]} />)}</View>}
    </Pressable>
  );
}

const TABS = ['Gäste', 'Menschen', 'Ganoven', 'Bald'];

export default function Logbuch({ onClose, width, height, safe }) {
  const met = useHotel(s => s.haus.met);
  const sonne = useHotel(s => s.haus.sonne) ?? {};
  const stats = useHotel(s => s.stats);
  const hotels = useHotel(s => s.hotels);
  const hier = useHotel(s => s.hausId);
  const brief = useHotel(s => (s.hausId === 'nachtruh' ? s.haus.kapitel : s.haeuser.nachtruh?.kapitel ?? 0) >= BRIEF_AB || s.hotels.dracula.unlocked);
  const [tab, setTab] = useState(0);
  const [offen, setOffen] = useState(null);
  // the guests of the open house hang in front
  const guests = [hier, ...['nachtruh', 'dracula'].filter(id => id !== hier && hotels[id].unlocked)].flatMap(id => {
    const def = getHotel(id), stars = starsFor(hotels[id].totalEarned, def.pm);
    return def.guests.map((g, i) => ({ ...g, i, known: g.star <= stars }));
  });
  const healed = guests.filter(g => partsOf(met[g.id]) === 3).length;
  const w = (width - 42) / 2;
  const listen = [
    guests.map(({ known, i, ...g }) => {
      const st = STORIES[g.id], n = met[g.id] ?? 0, parts = partsOf(n);
      return { id: g.id, name: known ? st.name : 'Unbekannt', posen: POSEN(g.id), dunkel: !known, wegen: known ? st.wegen : `Taucht ab ${g.star} ${g.star === 1 ? 'Stern' : 'Sternen'} auf`, lohn: known ? `${LOHN[i]} Taler` : '???', stand: known ? parts : null, stempel: parts === 3 ? 'STAMMGAST' : null, n, parts, st, known };
    }),
    SONNE.map((z, i) => ({ id: z.id, name: z.name, posen: sonne[z.id] ? [`${z.figur}-angst`, z.figur] : [z.figur, z.figur, `${z.figur}-angst`], wegen: `Wohnt im Hotel Sonnenschein, ${z.raum}`, lohn: `${80 + i * 60} Taler`, stempel: sonne[z.id] ? 'GEFLOHEN' : null })),
    [
      { id: 'dieb', name: 'Langfinger', posen: ['dieb', 'dieb', 'dieb'], wegen: 'Klaut Münzen, Löffel und einmal eine Treppe', lohn: '777 Taler', stempel: stats.unfall ? 'ERTAPPT' : null },
      { id: 'polter', name: 'Rumpels Cousin', posen: ['poltergeist-wild', 'poltergeist-buh'], wegen: 'Wirft mit Kisten, auch mit vollen', lohn: '333 Taler' },
      { id: 'sonne', name: 'Herr Sonnenschein', posen: ['sonnenschein', 'sonnenschein', 'sonnenschein-angst'], wegen: 'Will aus dem Spukhotel einen Smoothie-Pool machen', lohn: '1 Bagger' },
      { id: 'hering', name: brief ? 'Van Hering' : 'Unbekannt', posen: ['hering', 'hering', 'hering-angst'], dunkel: !brief, wegen: brief ? 'Reißt Vorhänge auf und wirft mit Knoblauch' : 'Riecht nach Knoblauch', lohn: brief ? '1 Fischbrötchen' : '???' },
    ],
    [...(hotels.dracula.unlocked ? [] : ['dracula']), 'pyramide', 'eispalast'].flatMap(id => getHotel(id).guests.slice(0, 4).map((g, i) => ({ id: id + g.id, name: g.name, posen: [`${['graf', 'koenigin', 'ritter'][i % 3]}-muede`], dunkel: true, wegen: getHotel(id).name, lohn: 'Geplant' }))),
  ];
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.screen}>
      <View style={[styles.kopf, { paddingTop: safe.top + 8 }]}>
        <Pressable onPress={onClose} accessibilityLabel="Logbuch schließen" style={styles.zurueck} hitSlop={8}><Icon name="arrow-left-bold" size={24} color="#fff" /></Pressable>
        <View style={styles.flex}><Txt size={22}>Logbuch</Txt><Txt size={13} color="#ead9b8">{healed ? `${healed} Stammgäste · Einnahmen +${healed * HEALED_BONUS * 100} %` : 'Bring Gäste perfekt unter und lies ihre Geschichte.'}</Txt></View>
      </View>
      <View style={styles.tabs}>{TABS.map((t, i) => <Pressable key={t} onPress={() => { setTab(i); ton('tippen', { volume: 0.4 }); }} accessibilityRole="tab" accessibilityState={{ selected: tab === i }} style={[styles.tab, tab === i && styles.tabAn]}><Txt size={14}>{t}</Txt></Pressable>)}</View>
      <ScrollView key={tab} contentContainerStyle={[styles.wand, { paddingBottom: safe.bottom + 24 }]}>
        {listen[tab].map((p, i) => <Plakat key={p.id} p={p} i={i} width={w} onPress={tab === 0 && p.known ? () => { setOffen(p.id); ton('tippen'); } : undefined} />)}
      </ScrollView>
      {offen && <Akte p={listen[0].find(x => x.id === offen)} width={Math.min(width - 30, (height - 120) * 0.6)} onClose={() => setOffen(null)} />}
    </Animated.View>
  );
}

/** The poster taken off the wall, with the story on its back. */
function Akte({ p, width, onClose }) {
  const next = STORY_AT[p.parts];
  return (
    <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.back}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Steckbrief schließen" />
      <Animated.View entering={ZoomIn.springify().damping(14)} style={{ width, maxHeight: '88%' }}>
        <Image source={FILM.pergament} style={styles.papier} resizeMode="stretch" />
        <ScrollView contentContainerStyle={styles.akte}>
          <Text style={[styles.gesucht, { fontSize: 34 }]}>GESUCHT</Text>
          <Foto posen={p.posen} size={width * 0.5} />
          <Text style={[styles.name, { fontSize: 25 }]}>{p.name}</Text>
          <Text style={[styles.wegen, { fontSize: 15, lineHeight: 19 }]}>{p.wegen}</Text>
          <Text style={[styles.lohn, { fontSize: 18 }]}>Belohnung: {p.lohn}</Text>
          <View style={styles.strich} />
          {[0, 1, 2].map(i => (
            <Text key={i} style={[styles.seite, i >= p.parts && styles.leer]}>{i < p.parts ? p.st.parts[i] : i === p.parts ? `Noch ${next - p.n} perfekte ${next - p.n === 1 ? 'Nacht' : 'Nächte'} bis zur nächsten Seite …` : '…'}</Text>
          ))}
          {p.parts === 3 && <Text style={[styles.lohn, { fontSize: 15 }]}>Stammgast: Einnahmen +{HEALED_BONUS * 100} % für immer</Text>}
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}

const TINTE = '#3a1c08';
const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { ...StyleSheet.absoluteFillObject, zIndex: 85, backgroundColor: '#3b2415' },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 8 },
  zurueck: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingBottom: 8 },
  tab: { flex: 1, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#55361f' },
  tabAn: { backgroundColor: '#a8642a' },
  wand: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 14, backgroundColor: '#4a2f1b', flexGrow: 1 },
  papier: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  innen: { flex: 1, alignItems: 'center', paddingTop: '9%', paddingHorizontal: '9%' },
  nagel: { position: 'absolute', top: 4, alignSelf: 'center', width: 11, height: 11, borderRadius: 6, backgroundColor: '#8a8a96', borderWidth: 2, borderColor: '#33333c', zIndex: 2 },
  gesucht: { fontFamily: FONT, color: TINTE, letterSpacing: 2 },
  foto: { overflow: 'hidden', backgroundColor: '#8d6f48', borderWidth: 3, borderColor: '#5a3414', alignItems: 'center', justifyContent: 'flex-end' },
  sepia: { filter: 'sepia(0.75) contrast(1.05)' },
  schatten: { tintColor: '#1c0f06', opacity: 0.85 },
  toenung: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(140, 90, 40, 0.22)' },
  frage: { position: 'absolute', alignSelf: 'center', top: '18%', fontFamily: FONT, color: '#e2c48e' },
  name: { fontFamily: FONT, color: TINTE, marginTop: 5, textAlign: 'center' },
  wegen: { fontFamily: FONT, color: '#6a4420', textAlign: 'center' },
  lohn: { fontFamily: FONT, color: '#8a1c12', textAlign: 'center', marginTop: 2 },
  stempel: { position: 'absolute', top: '46%', alignSelf: 'center', transform: [{ rotate: '-17deg' }], borderWidth: 3, borderColor: '#b3201a', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1, backgroundColor: 'rgba(240, 215, 165, 0.78)' },
  stempelText: { fontFamily: FONT, color: '#b3201a', letterSpacing: 1 },
  siegel: { position: 'absolute', alignSelf: 'center', bottom: '7%', flexDirection: 'row', gap: 5 },
  punkt: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#8a1c12' },
  punktAn: { backgroundColor: '#b3201a' },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20, 10, 4, 0.75)', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  akte: { alignItems: 'center', gap: 7, paddingHorizontal: 34, paddingVertical: 34 },
  strich: { height: 2, alignSelf: 'stretch', backgroundColor: '#a8743c', marginVertical: 4 },
  seite: { fontFamily: FONT, fontSize: 15, lineHeight: 20, color: TINTE, textAlign: 'center' },
  leer: { color: '#a07a4a' },
});
