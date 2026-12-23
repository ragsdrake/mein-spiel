/** Request board of the dollhouse, and the banner while a special request runs. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOut } from 'react-native-reanimated';
import { FIGURES } from '../../assets/haus';
import { STEINE } from '../../assets/haus/raetsel';
import { auftragDone, describe, progressOf } from '../../game/haus/auftraege';
import { endMission, learn, startMission, useHaus } from '../../game/haus/sim';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';

function Reward({ a }) {
  return (
    <View style={styles.reward}>
      {a.licht ? <><Image source={STEINE.irrlicht} style={styles.mini} /><Txt size={14}>{a.licht}</Txt></> : null}
      {a.gems ? <><Icon name="diamond-stone" size={16} color="#d9bcff" /><Txt size={14}>{a.gems * (a.doppelt ? 2 : 1)}</Txt></> : null}
      <Image source={STEINE[a.booster]} style={styles.mini} /><Txt size={14}>1</Txt>
    </View>
  );
}

export default function Auftraege() {
  const list = useHotel(s => s.haus.auftraege);
  const stats = useHotel(s => s.stats);
  const claim = useHotel(s => s.claimAuftrag);
  const mission = useHaus(s => s.mission);
  const start = (a) => { useUi.getState().closeSheet(); startMission(a); };
  return list.map(a => {
    const d = describe(a), done = auftragDone(a, stats), n = progressOf(a, stats);
    return (
      <View key={a.uid} style={[styles.row, done && styles.done]}>
        <Image source={FIGURES[FIGURES[d.from] ? d.from : `${d.from}-froh`]} style={styles.face} resizeMode="contain" />
        <View style={styles.flex}>
          <Txt size={16}>{d.title}</Txt>
          <Txt size={12} color="#d8ccf8">„{d.say}“</Txt>
          {a.art === 'zahl' ? (
            <View style={styles.line}><View style={styles.bar}><View style={[styles.fill, { width: `${(n / a.n) * 100}%` }]} /></View><Txt size={12}>{n}/{a.n}</Txt></View>
          ) : <Txt size={12} color="#ffc94a">{done && a.doppelt ? 'Blitzschnell gefunden: doppelte Kristalle!' : d.sub}</Txt>}
          <Reward a={a} />
        </View>
        {done ? <GameButton grad="green" onPress={() => { claim(a.uid); learn('auftrag'); }} style={styles.btn}><Txt size={15}>Abholen</Txt></GameButton>
          : a.art !== 'zahl' ? <GameButton grad="orange" disabled={mission?.uid === a.uid} onPress={() => start(a)} style={styles.btn}><Txt size={15}>{mission?.uid === a.uid ? 'Läuft' : 'Los!'}</Txt></GameButton> : null}
      </View>
    );
  });
}

export function MissionBanner({ top }) {
  const m = useHaus(s => s.mission);
  const a = useHotel(s => s.haus.auftraege.find(x => x.uid === m?.uid));
  if (!m || !a) return null;
  const d = describe(a), inspector = m.art === 'pruefer';
  return (
    <Animated.View entering={FadeInUp} exiting={FadeOut} style={[styles.banner, { top }, inspector && m.left <= 10 && styles.hurry]}>
      <Icon name={d.icon} size={26} color="#ffc94a" />
      <View style={styles.flex}>
        <Txt size={15}>{d.title}</Txt>
        <Txt size={13} color="#e6dcff">{inspector ? 'Bring ihn perfekt passend unter!' : `Tippe überall ins Haus: heiß oder kalt? · ${m.taps}`}</Txt>
      </View>
      {inspector && <Txt size={26}>{m.left}</Txt>}
      <Pressable onPress={endMission} accessibilityLabel="Auftrag abbrechen" style={styles.x} hitSlop={6}><Icon name="close" size={20} color="#fff" /></Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#4d358c', borderRadius: 16, padding: 8, borderWidth: 2, borderColor: 'transparent' },
  done: { borderColor: '#6dff9e' },
  face: { width: 58, height: 72 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bar: { flex: 1, height: 9, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#ffc94a' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mini: { width: 21, height: 21 },
  btn: { minWidth: 76, minHeight: 46, justifyContent: 'center' },
  banner: { position: 'absolute', left: 8, right: 8, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(42, 24, 84, 0.95)', borderRadius: 16, borderWidth: 2, borderColor: '#ffc94a', paddingHorizontal: 12, paddingVertical: 8 },
  hurry: { backgroundColor: 'rgba(150, 26, 56, 0.96)' },
  x: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
});
