/**
 * The host of the house explains the game: a welcome card at the very start,
 * one short sentence whenever something is new, and a page to look things up
 * (also under Einstellungen). What to say is decided by hintNow() in sim.js.
 */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  FadeIn, FadeInDown, FadeInLeft, FadeOut, SlideInDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { STEINE } from '../../assets/haus/raetsel';
import { HAUS } from '../../game/haus/data';
import { START, doneSteps } from '../../game/haus/herrichten';
import { learn, useHaus } from '../../game/haus/sim';
import { SCHURKE } from '../../game/haus/stories';
import useHotel from '../../game/store';
import { ton } from '../../game/ton';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { FIGURES, PERSONAL } from './bilder';
import { hintOrt } from './HintHand';
import { stile } from './thema';
import { schirmY } from './views';

const TEXT = {
  ziehen: 'Zieh den müden Gast in das Zimmer mit demselben Zeichen!',
  ruht:   'Psst! Er erholt sich. Ist der Balken voll, kann er wieder spuken.',
  buh:    'Ausgeschlafen! Tippe den Gast an und lass ihn „Buh!“ machen. Das bringt Münzen.',
  putzen: 'Igitt, Schleim! Tippe das Zimmer an, dann ist es wieder frei.',
  bar:    'Durst! Tippe den Gast an der Bar an.',
  ausbau: 'Genug Münzen! Tippe das Zimmer an und bau es aus.',
  raetsel: 'Nur ein Zimmer ist noch ganz! Löse ein Rätsel und fang Irrlichter. Sie bauen das Haus wieder auf.',
  herrichten: 'Du hast Irrlichter! Tippe unten auf Herrichten.',
  auftrag: 'Ein Auftrag ist fertig! Hol dir links oben die Belohnung.',
  vorhang: 'Gleich geht die Sonne auf! Tippe jedes Zimmer an und zieh den Vorhang zu.',
};
/** The first round, counted for the player. */
const SCHRITT = { ziehen: 1, ruht: 1, buh: 2, putzen: 3, raetsel: 4, herrichten: 5 }, SCHRITTE = 5;
const KANN_ICH = ['ziehen', 'buh', 'putzen', 'bar', 'ausbau', 'auftrag', 'kenner', 'ende'];

/** Opens the welcome card in a fresh house, and the summary after the first repair. */
export function useAnleitung() {
  const neu = useHotel(s => s.haus.intro && s.haus.level === 0 && !s.haus.learned[`start_${HAUS}`]);
  const frei = useUi(s => !(s.buehne || s.raetsel || s.fresh || s.stilwahl || s.sheet));
  const ruhig = useHaus(s => !(s.story || s.unfall || s.mission || s.spook || s.drag));
  const fertig = useHotel(s => HAUS === 'nachtruh' && Boolean(s.haus.learned.start_nachtruh) && !s.haus.learned.ende && doneSteps(s.haus.renov) > doneSteps(START));
  useEffect(() => { if (neu && frei) useUi.setState({ buehne: 'willkommen' }); }, [neu, frei]);
  useEffect(() => {
    if (!fertig || !frei || !ruhig) return undefined;
    const t = setTimeout(() => { learn('ende'); useUi.setState({ buehne: 'hilfe' }); }, 500);
    return () => clearTimeout(t);
  }, [fertig, frei, ruhig]);
}

/** One sentence from the host, below the chapter line, or above the buttons when the upper floors are the topic. */
export function Gastgeber({ oben, unten }) {
  const hint = useHaus(s => s.hint);
  const zu = useUi(s => Boolean(s.fresh || s.stilwahl || s.sheet || s.buehne || s.raetsel));
  const rund = useHotel(s => s.haus.learned.ende || !s.haus.learned.start_nachtruh);
  if (!hint || zu) return null;
  const nr = !rund && SCHRITT[hint.key], ort = hintOrt(hint);
  const hochOben = ort && hint.key !== 'ziehen' && schirmY(ort[1]) < oben + 260;
  return (
    <Animated.View key={hint.key} pointerEvents="none" entering={FadeInLeft.duration(260)} exiting={FadeOut.duration(150)} style={[styles.sagt, hochOben ? { bottom: unten + 124 } : { top: oben + 114 }]}>
      <View style={styles.kopf}><Image source={FIGURES[PERSONAL.reception[0]]} style={styles.gesicht} resizeMode="cover" /></View>
      <View style={styles.blase}>
        {nr ? (
          <View style={styles.zaehler}>
            <Txt size={12} color="#ffc94a">Schritt {nr} von {SCHRITTE}</Txt>
            <View style={styles.punkte}>{Array.from({ length: SCHRITTE }, (_, i) => <View key={i} style={[styles.punkt, i < nr && styles.punktAn]} />)}</View>
          </View>
        ) : null}
        <Txt size={16}>{hint.key === 'spuk' ? `${SCHURKE.name} ${SCHURKE.will}! Drück unten auf SPUK!` : TEXT[hint.key]}</Txt>
      </View>
    </Animated.View>
  );
}

const GRUSS = {
  nachtruh: { titel: 'Willkommen, Direktion!', text: 'Ich bin Knochenbert und mache hier den Empfang. Unsere Gäste sind Geister, die vor Müdigkeit nicht mehr spuken können. Bei uns schlafen sie sich aus.' },
  dracula: { titel: 'Willkommen in der Burg!', text: 'Ich bin Igor, der Diener. Alles läuft wie im Spukhotel. Nur eins ist neu: Vor jedem Sonnenaufgang müssen die Vorhänge zu sein. Wenn der Hahn kräht, tippe jedes Zimmer an!' },
};
const REGELN = {
  gast:   { bild: () => FIGURES[HAUS === 'dracula' ? 'fledermaus-muede' : 'gespenst-muede'], titel: 'Müde Gäste unterbringen', text: 'Zieh sie ins Zimmer mit ihrem Zeichen. Passt es, erholen sie sich schneller und zahlen mehr.' },
  buh:    { bild: () => FIGURES[HAUS === 'dracula' ? 'fledermaus-buh' : 'gespenst-buh'], titel: 'Buh! bringt Münzen', text: 'Tippe erholte Gäste an, dann das Zimmer putzen. Mit Münzen baust du alles aus.' },
  licht:  { bild: () => STEINE.irrlicht, titel: 'Rätsel bringen Irrlichter', text: 'Mit Irrlichtern richtest du das Haus wieder her und öffnest neue Zimmer.' },
  spuk:   { bild: () => FIGURES[`${SCHURKE.figur}-angst`], titel: 'Der Große Spuk', text: () => `Jeder Gast lädt den Spuk-Knopf auf. Damit verjagst du ${SCHURKE.wen}.` },
  morgen: { icon: 'curtains', titel: 'Vorhang zu!', text: 'Kräht der Hahn, tippe jedes Zimmer an. Ist alles dunkel, gibt es eine Belohnung.' },
  haus:   { icon: 'gesture-swipe-vertical', titel: 'Das ganze Haus sehen', text: 'Wisch über das Haus nach oben oder unten.' },
};

function Portrait() {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1); }, [k]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * k.value }, { rotate: `${k.value * 3 - 1.5}deg` }] }));
  return <Animated.Image source={FIGURES[PERSONAL.reception[0]]} style={[styles.portrait, style]} resizeMode="contain" />;
}

export function Anleitung({ safe, height }) {
  const buehne = useUi(s => s.buehne);
  if (buehne !== 'willkommen' && buehne !== 'hilfe') return null;
  const zu = (alles) => {
    learn(`start_${HAUS}`);
    if (buehne === 'hilfe') learn('ende');
    if (alles) KANN_ICH.forEach(learn);
    ton('plopp', { volume: 0.5 });
    useUi.setState({ buehne: null });
  };
  if (buehne === 'willkommen') {
    const g = GRUSS[HAUS], erste = HAUS === 'nachtruh';
    return (
      <Animated.View entering={FadeIn} exiting={FadeOut.duration(200)} style={[styles.back, styles.unten, { paddingBottom: safe.bottom + 18 }]}>
        <Animated.View entering={SlideInDown.springify().damping(15)} style={styles.karte}>
          <Portrait />
          <Txt size={25} color="#ffc94a" style={styles.mitte}>{g.titel}</Txt>
          <Txt size={17} style={styles.mitte}>{g.text}</Txt>
          <GameButton grad="green" onPress={() => zu(false)} style={styles.btn}><Txt size={20}>{erste ? 'Zeig mir, wie es geht' : 'Verstanden!'}</Txt></GameButton>
          {erste && <Pressable onPress={() => zu(true)} accessibilityRole="button" style={styles.leise}><Txt size={15} color="#d8ccf8">Ich kenne das schon</Txt></Pressable>}
        </Animated.View>
      </Animated.View>
    );
  }
  const regeln = ['gast', 'buh', 'licht', 'spuk', ...(HAUS === 'dracula' ? ['morgen'] : []), 'haus'].map(k => REGELN[k]);
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut.duration(200)} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={[styles.karte, { maxHeight: height - safe.top - safe.bottom - 40 }]}>
        <Txt size={24} color="#ffc94a" style={styles.mitte}>So läuft dein Hotel</Txt>
        <ScrollView style={styles.voll} contentContainerStyle={styles.regeln}>
          {regeln.map((r, i) => (
            <Animated.View key={r.titel} entering={FadeInDown.delay(150 + i * 130)} style={styles.regel}>
              <View style={styles.bild}>{r.icon ? <Icon name={r.icon} size={38} color="#ffc94a" /> : <Image source={r.bild()} style={styles.bildchen} resizeMode="contain" />}</View>
              <View style={styles.flex}><Txt size={17}>{r.titel}</Txt><Txt size={13} color="#e6dcff">{typeof r.text === 'function' ? r.text() : r.text}</Txt></View>
            </Animated.View>
          ))}
        </ScrollView>
        <GameButton grad="green" onPress={() => zu(false)} style={styles.btn}><Txt size={20}>Alles klar!</Txt></GameButton>
      </Animated.View>
    </Animated.View>
  );
}

const styles = stile(T => ({
  flex: { flex: 1, gap: 1 },
  mitte: { textAlign: 'center' },
  voll: { alignSelf: 'stretch', flexGrow: 0 },
  sagt: { position: 'absolute', left: 60, right: 8, flexDirection: 'row', alignItems: 'center', zIndex: 58 },
  kopf: { width: 62, height: 62, borderRadius: 31, backgroundColor: T.box, borderWidth: 3, borderColor: '#ffc94a', overflow: 'hidden', alignItems: 'center', zIndex: 2, marginRight: -14 },
  gesicht: { position: 'absolute', width: 92, height: 115, top: T.gesicht },
  blase: { flex: 1, minHeight: 58, justifyContent: 'center', backgroundColor: T.zeile, borderRadius: 16, borderWidth: 2.5, borderColor: '#ffc94a', paddingLeft: 21, paddingRight: 10, paddingVertical: 7, gap: 2 },
  zaehler: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  punkte: { flexDirection: 'row', gap: 4 },
  punkt: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  punktAn: { backgroundColor: '#ffc94a' },
  back: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(10, 5, 24, 0.66)', alignItems: 'center', justifyContent: 'center', padding: 14, zIndex: 96 },
  unten: { justifyContent: 'flex-end' },
  karte: { width: '100%', maxWidth: 400, backgroundColor: T.box, borderRadius: 26, borderWidth: 4, borderColor: T.rand, padding: 16, alignItems: 'center', gap: 11 },
  portrait: { width: 216, height: 270, marginTop: -168, marginBottom: -22 },
  btn: { minWidth: 250, minHeight: 56, justifyContent: 'center' },
  leise: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 22 },
  regeln: { gap: 8 },
  regel: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.karte, borderRadius: 16, padding: 8 },
  bild: { width: 58, height: 62, alignItems: 'center', justifyContent: 'center' },
  bildchen: { width: 58, height: 66 },
}));
