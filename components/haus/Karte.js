/** The night map with all hotels, and the takeover of the human hotel room by room. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { FIGURES, FILM } from './bilder';
import { TOTAL_STEPS, doneSteps } from '../../game/haus/herrichten';
import { BRIEF_AB } from '../../game/haus/haeuser';
import { ANGST, SONNE, SONNE_BONUS, genommen, naechstes } from '../../game/haus/sonnenhotel';
import { STORIES } from '../../game/haus/stories';
import { getHotel } from '../../game/hotels';
import { fmt } from '../../game/format';
import useHotel, { hausVon } from '../../game/store';
import { stimme, ton } from '../../game/ton';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { Konfetti } from '../raetsel/Effekte';
import { Blitz } from './Wetter';

/** The pictures of the human hotel, one storey lower than ours. */
const IMG = { w: 1080, h: 1920 };
const zu = () => useUi.setState({ buehne: null });

function Kopf({ titel, sub, safe, back = zu }) {
  return (
    <View style={[styles.kopf, { paddingTop: safe.top + 8 }]}>
      <Pressable onPress={back} accessibilityLabel="Zurück ins Hotel" style={styles.zurueck} hitSlop={8}><Icon name="arrow-left-bold" size={24} color="#fff" /></Pressable>
      <View style={styles.flex}><Txt size={22}>{titel}</Txt>{sub ? <Txt size={13} color="#d8ccf8">{sub}</Txt> : null}</View>
    </View>
  );
}

const GEPLANT = [
  { id: 'pyramide',  icon: 'triangle',          farbe: ['#8a5a14', '#2a1a06'], text: 'Die Mumien liegen seit 4000 Jahren falsch. Rückenschmerzen!' },
  { id: 'eispalast', icon: 'snowflake-variant', farbe: ['#1a5f8a', '#081c2e'], text: 'Die Yetis schwitzen. Irgendjemand hat die Heizung angelassen.' },
];

/** Progress of one house. hausVon() builds a new object every time, so it must not be the selector itself. */
function useHausVon(id) {
  const haus = useHotel(s => s.haus), hausId = useHotel(s => s.hausId), haeuser = useHotel(s => s.haeuser);
  return hausVon({ haus, hausId, haeuser }, id);
}
const betrete = (id) => { zu(); useHotel.getState().betrete(id); };

function BurgKarte() {
  const def = getHotel('dracula');
  const h = useHausVon('dracula'), kapitel = useHausVon('nachtruh').kapitel;
  const auf = useHotel(s => s.hotels.dracula.unlocked), hier = useHotel(s => s.hausId === 'dracula');
  const kann = useHotel(s => s.canUnlockHotel('dracula')), sterne = useHotel(s => s.starsOf(def.unlock.hotel)), coins = useHotel(s => s.coins);
  const brief = kapitel >= BRIEF_AB;
  if (auf) {
    return (
      <Pressable onPress={() => betrete('dracula')} style={[styles.karte, styles.burg]} accessibilityRole="button" accessibilityLabel="Burg Dracula öffnen">
        <View style={styles.foto}><Image source={doneSteps(h.renov) > TOTAL_STEPS / 2 ? FILM.burgGlanz : FILM.burgRuine} style={styles.fotoBild} resizeMode="cover" /></View>
        <View style={[styles.flex, styles.luft]}>
          <Txt size={18}>Burg Dracula</Txt>
          <Txt size={13} color="#ffd0d8">Hier zählt der Sonnenaufgang: Vorhang zu, bevor es hell wird! {doneSteps(h.renov)} von {TOTAL_STEPS} Dingen sind wieder ganz.</Txt>
          {hier && <View style={styles.marke}><Txt size={13}>Hier bist du gerade</Txt></View>}
        </View>
      </Pressable>
    );
  }
  const ziele = [
    [brief, brief ? 'Graf Dracula hat geschrieben' : `Spiele in Nachtruh Kapitel ${BRIEF_AB} zu Ende`],
    [sterne >= def.unlock.stars, `${def.unlock.stars} Sterne in Nachtruh (${sterne})`],
    [coins >= def.unlock.coins, `${fmt(def.unlock.coins)} Münzen`],
  ];
  return (
    <View style={[styles.karte, styles.burg]}>
      <View style={styles.foto}><Image source={FILM.burgRuine} style={[styles.fotoBild, styles.fern]} resizeMode="cover" /><Icon name="lock" size={24} color="#ffc94a" style={styles.schloss} /></View>
      <View style={[styles.flex, styles.luft]}>
        <Txt size={18}>Burg Dracula</Txt>
        <Txt size={13} color="#ffd0d8">99 Zimmer und kein einziger Gast.</Txt>
        {ziele.map(([ok, text]) => <View key={text} style={styles.reihe}><Icon name={ok ? 'check-circle' : 'circle-outline'} size={16} color={ok ? '#6dff9e' : '#cbb8ff'} /><Txt size={13} color={ok ? '#a8f0c0' : '#fff'}>{text}</Txt></View>)}
        {brief && kann && <GameButton grad="green" onPress={() => { if (useHotel.getState().unlockHotel('dracula')) { ton('tuer'); betrete('dracula'); } }} style={styles.kaufen}><Txt size={17}>Zur Burg reisen</Txt></GameButton>}
      </View>
    </View>
  );
}

export function Karte({ safe }) {
  const h = useHausVon('nachtruh'), hier = useHotel(s => s.hausId === 'nachtruh');
  const n = genommen(h), z = naechstes(h), steps = doneSteps(h.renov), offen = z && steps >= z.ab;
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.screen}>
      <LinearGradient colors={['#141a48', '#2a1f5e', '#123a4a']} style={StyleSheet.absoluteFill} />
      <Kopf titel="Karte der Nachtwelt" sub="Ein Haus nach dem anderen lernt wieder das Gruseln." safe={safe} />
      <ScrollView contentContainerStyle={[styles.liste, { paddingBottom: safe.bottom + 30 }]}>
        <View style={styles.weg} />
        <Pressable onPress={() => betrete('nachtruh')} style={styles.karte} accessibilityRole="button" accessibilityLabel="Spukhotel Nachtruh öffnen">
          <View style={styles.foto}><Image source={FILM.glanz} style={styles.fotoBild} resizeMode="cover" /></View>
          <View style={styles.flex}><Txt size={18}>Spukhotel Nachtruh</Txt><Txt size={13} color="#d8ccf8">Dein erstes Haus. {steps} von {TOTAL_STEPS} Dingen sind wieder ganz.</Txt>{hier && <View style={styles.marke}><Txt size={13}>Hier bist du gerade</Txt></View>}</View>
        </Pressable>
        <Pressable onPress={() => useUi.setState({ buehne: 'sonne' })} style={[styles.karte, styles.feind]} accessibilityRole="button" accessibilityLabel="Hotel Sonnenschein ansehen">
          <View style={styles.foto}><Image source={n === SONNE.length ? FILM.nacht : FILM.tag} style={styles.fotoBild} resizeMode="cover" /></View>
          <View style={[styles.flex, styles.luft]}>
            <Txt size={18}>{n === SONNE.length ? 'Hotel Schauerschein' : 'Hotel Sonnenschein'}</Txt>
            <Txt size={13} color="#ffe2b8">{n === SONNE.length ? 'Übernommen! Es gehört den Geistern.' : `Voller Menschen. ${n} von ${SONNE.length} Zimmern spuken schon.`}</Txt>
            <View style={styles.balken}><View style={[styles.balkenIn, { width: `${(n / SONNE.length) * 100}%` }]} /></View>
            {z && <View style={[styles.marke, offen && styles.markeAn]}><Txt size={14}>{offen ? 'Hinüberspuken!' : `Erst ${z.ab} Dinge herrichten (${steps})`}</Txt></View>}
          </View>
        </Pressable>
        <BurgKarte />
        {GEPLANT.map(p => {
          const def = getHotel(p.id);
          return (
            <View key={p.id} style={styles.karte}>
              <LinearGradient colors={p.farbe} style={[styles.foto, styles.umriss]}><Icon name={p.icon} size={62} color="#05030f" /><Icon name="lock" size={22} color="#ffc94a" style={styles.schloss} /></LinearGradient>
              <View style={[styles.flex, styles.luft]}>
                <View style={styles.reihe}><Txt size={17}>{def.name}</Txt><View style={styles.bald}><Txt size={11}>Geplant</Txt></View></View>
                <Txt size={13} color="#d8ccf8">{p.text}</Txt>
                <Txt size={12} color="#b9a8ea">Gäste: {def.guests.slice(0, 4).map(g => g.name).join(', ')}</Txt>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

/** One room of the human hotel, cut out of the night picture. */
function Spukzimmer({ rect: [x0, y0, x1, y1], s, frisch }) {
  return (
    <Animated.View pointerEvents="none" entering={frisch ? FadeIn.delay(500).duration(1400) : undefined} style={{ position: 'absolute', left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: (y1 - y0) * s, overflow: 'hidden' }}>
      <Image source={FILM.nacht} style={{ position: 'absolute', left: -x0 * s, top: -y0 * s, width: IMG.w * s, height: IMG.h * s }} fadeDuration={0} />
    </Animated.View>
  );
}
const MW = 300 * 0.62, MH = 375 * 0.62;
function Mensch({ z, s, angst }) {
  const k = useSharedValue(0), weg = useSharedValue(0);
  useEffect(() => {
    if (angst) weg.value = withTiming(1, { duration: 1700, easing: Easing.in(Easing.quad) });
    else k.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0, { duration: 700 })), -1);
  }, [angst, k, weg]);
  const dir = z.foot[0] > 540 ? 1 : -1;
  const style = useAnimatedStyle(() => ({ opacity: weg.value > 0.92 ? 0 : 1, transform: [{ translateX: dir * weg.value * 760 * s }, { translateY: angst ? -Math.abs(Math.sin(weg.value * 30)) * 14 : -k.value * 4 }, { scaleX: angst ? dir : 1 }] }));
  const name = angst ? `${z.figur}-angst` : z.figur;
  return <Animated.Image source={FIGURES[name]} pointerEvents="none" style={[{ position: 'absolute', left: (z.foot[0] - MW / 2) * s, top: (z.foot[1] - MH) * s, width: MW * s, height: MH * s, zIndex: 5 }, style]} resizeMode="contain" />;
}
function Zeiger({ rect: [x0, y0, x1, y1], s }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 520 }), withTiming(0, { duration: 520 })), -1); }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * k.value }));
  return <Animated.View pointerEvents="none" style={[styles.zeiger, { left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: (y1 - y0) * s }, style]} />;
}

export function Uebernahme({ width, height, safe }) {
  const h = useHausVon('nachtruh');
  const z = naechstes(h), n = genommen(h), offen = z && doneSteps(h.renov) >= z.ab;
  const [frisch, setFrisch] = useState(null);     // the room that has just turned
  const [wahl, setWahl] = useState(null);
  const [blitz, setBlitz] = useState(0);
  const [finale, setFinale] = useState(false);
  const s = Math.max(width / IMG.w, (height - safe.bottom) / IMG.h), left = (width - IMG.w * s) / 2, top = height - safe.bottom - IMG.h * s;
  const freunde = getHotel('nachtruh').guests.filter(g => (h.met[g.id] ?? 0) > 0);
  const alles = n === SONNE.length && !frisch;

  useEffect(() => {
    if (!frisch) return undefined;
    ton('buh'); setBlitz(b => b + 1);
    const a = setTimeout(() => ton('schrei', { volume: 0.55 }), 450);
    const b = setTimeout(() => {
      setFrisch(null);
      if (genommen(useHotel.getState().haus) === SONNE.length) { setFinale(true); setBlitz(x => x + 1); ton('donner'); stimme('e7'); }
    }, 2600);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [frisch]);

  const spuken = (monster) => {
    const zimmer = z;
    setWahl(null);
    useUi.setState({ raetsel: { art: 'sonne', monster, fertig: (won) => { if (won) { useHotel.getState().nimmZimmer(zimmer.id); setFrisch(zimmer); } } } });
  };

  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(200)} style={styles.screen}>
      <View style={{ position: 'absolute', left, top, width: IMG.w * s, height: IMG.h * s }}>
        <Image source={alles ? FILM.nacht : FILM.tag} style={{ width: IMG.w * s, height: IMG.h * s }} fadeDuration={0} />
        {!alles && SONNE.filter(x => h.sonne[x.id]).map(x => <Spukzimmer key={x.id} rect={x.rect} s={s} frisch={frisch?.id === x.id} />)}
        {SONNE.filter(x => !h.sonne[x.id] || frisch?.id === x.id).map(x => <Mensch key={x.id} z={x} s={s} angst={frisch?.id === x.id} />)}
        {offen && !frisch && <Zeiger rect={z.rect} s={s} />}
        {offen && !frisch && <Pressable onPress={() => { setWahl(z); ton('tippen'); }} accessibilityRole="button" accessibilityLabel={`${z.raum} auswählen`} style={{ position: 'absolute', left: z.rect[0] * s, top: z.rect[1] * s, width: (z.rect[2] - z.rect[0]) * s, height: (z.rect[3] - z.rect[1]) * s, zIndex: 8 }} />}
      </View>
      <Blitz n={blitz} strong={0.8} />
      <LinearGradient pointerEvents="none" colors={['rgba(16,10,40,0.8)', 'rgba(16,10,40,0)']} style={styles.oben} />
      <Kopf titel={n === SONNE.length ? 'Hotel Schauerschein' : 'Hotel Sonnenschein'} sub={`${n} von ${SONNE.length} Zimmern übernommen${n ? ` · Einnahmen +${Math.round(n * SONNE_BONUS * 100)} %` : ''}`} safe={safe} back={() => useUi.setState({ buehne: 'karte' })} />
      {!wahl && !frisch && z && (
        <View style={[styles.unten, { bottom: safe.bottom + 14 }]}>
          <Txt size={16} style={styles.center}>{offen ? `Tippe auf das Zimmer „${z.raum}“!` : `Richte erst ${z.ab} Dinge in deinem Haus her. Du hast ${doneSteps(h.renov)}.`}</Txt>
        </View>
      )}
      {wahl && (
        <Animated.View entering={SlideInDown.duration(240)} exiting={SlideOutDown.duration(180)} style={[styles.blatt, { paddingBottom: safe.bottom + 14 }]}>
          <View style={styles.reihe}>
            <Image source={FIGURES[wahl.figur]} style={styles.gesicht} resizeMode="contain" />
            <View style={[styles.flex, styles.luft]}><Txt size={19}>{wahl.name}</Txt><Txt size={14} color="#ffe2b8">„{wahl.sagt}“</Txt></View>
            <Pressable onPress={() => setWahl(null)} accessibilityLabel="Schließen" style={styles.zurueck}><Icon name="close" size={22} color="#fff" /></Pressable>
          </View>
          <Txt size={16} style={styles.center}>Wen schickst du zum Spuken?</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.freunde}>
            {freunde.map(g => {
              const kann = Object.values(ANGST).find(a => a.monster.includes(g.id));
              return (
                <Pressable key={g.id} onPress={() => spuken(g.id)} accessibilityRole="button" accessibilityLabel={`${STORIES[g.id].name} schicken`} style={styles.freund}>
                  <Image source={FIGURES[`${g.id}-buh`]} style={styles.freundBild} resizeMode="contain" />
                  <Txt size={14}>{STORIES[g.id].name}</Txt>
                  <View style={styles.reihe}><Icon name={kann.icon} size={14} color="#ffc94a" /><Txt size={11} color="#ffe9c4">{kann.name}</Txt></View>
                </Pressable>
              );
            })}
          </ScrollView>
          {!freunde.length && <Txt size={14} color="#ffd9a8" style={styles.center}>Bring erst einen Gast in deinem Haus perfekt unter. Dann hilft er dir.</Txt>}
          <Txt size={12} color="#cbb8ff" style={styles.center}>Trifft der Spuk die größte Angst, startest du mit drei Sondersteinen.</Txt>
        </Animated.View>
      )}
      {finale && (
        <Animated.View entering={FadeIn.delay(900)} exiting={FadeOut} style={styles.back}>
          <Konfetti width={width} height={height} coins />
          <Animated.View entering={ZoomIn.delay(900).springify().damping(12)} style={styles.sieg}>
            <Image source={FIGURES['sonnenschein-angst']} style={styles.gross} resizeMode="contain" />
            <Txt size={27} style={styles.center}>Das Hotel gehört den Geistern!</Txt>
            <Txt size={16} color="#e6dcff" style={styles.center}>Herr Sonnenschein ist mit dem Bagger abgehauen. Aus Sonnenschein wird Schauerschein.</Txt>
            <GameButton grad="green" onPress={() => { setFinale(false); stimme(null); }} style={styles.btn}><Txt size={20}>Buuuh!</Txt></GameButton>
          </Animated.View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  luft: { gap: 4 },
  screen: { ...StyleSheet.absoluteFillObject, zIndex: 85, backgroundColor: '#141a48', overflow: 'hidden' },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 8, zIndex: 9 },
  zurueck: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  liste: { padding: 12, gap: 16 },
  weg: { position: 'absolute', left: 66, top: 40, bottom: 60, width: 6, borderRadius: 3, backgroundColor: 'rgba(255, 201, 74, 0.35)' },
  karte: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: 'rgba(60, 42, 120, 0.95)', borderRadius: 22, borderWidth: 3, borderColor: '#8a66d8', padding: 10 },
  feind: { backgroundColor: 'rgba(140, 74, 30, 0.95)', borderColor: '#ffb347' },
  burg: { backgroundColor: 'rgba(110, 22, 50, 0.95)', borderColor: '#e06a7a' },
  fern: { opacity: 0.55 },
  kaufen: { alignSelf: 'flex-start', minHeight: 46, justifyContent: 'center', paddingHorizontal: 16 },
  foto: { width: 104, height: 132, borderRadius: 14, borderWidth: 3, borderColor: '#fff', overflow: 'hidden' },
  fotoBild: { width: '100%', height: '100%' },
  umriss: { alignItems: 'center', justifyContent: 'center' },
  schloss: { position: 'absolute', right: 6, bottom: 6 },
  reihe: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  bald: { backgroundColor: '#5a5478', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  balken: { height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  balkenIn: { height: '100%', backgroundColor: '#8dff6a' },
  marke: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  markeAn: { backgroundColor: '#1f9a4c' },
  oben: { position: 'absolute', left: 0, right: 0, top: 0, height: 150 },
  zeiger: { position: 'absolute', borderWidth: 5, borderColor: '#8dff6a', borderRadius: 10, zIndex: 7 },
  unten: { position: 'absolute', left: 16, right: 16, backgroundColor: 'rgba(42, 24, 84, 0.94)', borderRadius: 18, borderWidth: 2, borderColor: '#ffc94a', padding: 14, zIndex: 9 },
  blatt: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#3a2570', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 3, borderColor: '#8a66d8', padding: 14, gap: 10, zIndex: 20 },
  gesicht: { width: 72, height: 90 },
  freunde: { gap: 10, paddingHorizontal: 4, flexGrow: 1, justifyContent: 'center' },
  freund: { width: 116, alignItems: 'center', gap: 2, backgroundColor: '#4d358c', borderRadius: 18, borderWidth: 2, borderColor: '#8a66d8', padding: 8 },
  freundBild: { width: 72, height: 90 },
  back: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(10, 6, 26, 0.55)', zIndex: 30 },
  sieg: { width: '100%', maxWidth: 350, backgroundColor: '#3a2570', borderRadius: 26, borderWidth: 3, borderColor: '#8dff6a', padding: 20, alignItems: 'center', gap: 10 },
  gross: { width: 130, height: 163, marginTop: -40 },
  btn: { minWidth: 200, minHeight: 54, justifyContent: 'center' },
});
