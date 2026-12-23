/** Sheet "Herrichten": spend wisps to rebuild the house piece by piece, and change its colours. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SCHRITTE } from '../../assets/haus/schritte';
import { STILE } from '../../assets/haus/stile';
import { STEINE } from '../../assets/haus/raetsel';
import { AREAS, BED, EYE_GEMS, STEPS, TOTAL_STEPS, doneSteps, openJobs, stepsOf } from '../../game/haus/herrichten';
import useHotel from '../../game/store';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';

const effectOf = ({ area, step }) => {
  const { room } = AREAS[area];
  if (room === undefined) return `Bringt ${EYE_GEMS} Kristalle`;
  return step + 1 === BED && room > 0 ? 'Öffnet das Zimmer für Gäste!' : 'Zimmer kann weiter wachsen, Gäste zahlen +5 %';
};

/** Finished things that come in several colours. */
function Umgestalten({ renov }) {
  const keys = Object.keys(STILE).filter(k => { const [area, n] = k.split('-'); return stepsOf(renov, area) > Number(n); });
  if (!keys.length) return null;
  return (
    <>
      <Txt size={15} color="#ffc94a">Umgestalten</Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stile}>
        {keys.map(k => {
          const [area, n] = k.split('-');
          return (
            <Pressable key={k} onPress={() => { useUi.getState().closeSheet(); useUi.setState({ stilwahl: k }); }} accessibilityRole="button" accessibilityLabel={`${AREAS[area].name}: ${AREAS[area].steps[n]} umgestalten`} style={styles.stil}>
              <View style={styles.farben}>{STILE[k].farben.map(f => <View key={f} style={[styles.farbe, { backgroundColor: f }]} />)}</View>
              <Txt size={12} numberOfLines={1}>{AREAS[area].steps[n]}</Txt>
              <Txt size={11} color="#d8ccf8" numberOfLines={1}>{AREAS[area].name}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );
}

export default function Herrichten() {
  const { licht, renov, level } = useHotel(s => s.haus);
  const renovate = useHotel(s => s.renovate);
  const jobs = openJobs(renov);
  const done = doneSteps(renov);
  const puzzle = () => { useUi.getState().closeSheet(); useUi.setState({ raetsel: true }); };
  const go = (area) => {
    const job = renovate(area);
    if (!job) return;
    useUi.getState().closeSheet();
    useUi.setState({ fresh: job });
  };
  return (
    <>
      <View style={styles.top}>
        <Image source={STEINE.irrlicht} style={styles.wisp} />
        <Txt size={26}>{licht}</Txt>
        <View style={styles.flex}>
          <View style={styles.bar}><View style={[styles.fill, { width: `${(done / TOTAL_STEPS) * 100}%` }]} /></View>
          <Txt size={12} color="#d8ccf8">Wieder ganz: {done} von {TOTAL_STEPS}</Txt>
        </View>
      </View>
      {jobs.map(job => (
        <View key={job.key} style={styles.row}>
          <Image source={SCHRITTE[job.key].bild} style={styles.preview} />
          <View style={styles.flex}>
            <Txt size={17}>{job.name}</Txt>
            <Txt size={13} color="#d8ccf8">{AREAS[job.area].name} · {job.step + 1} von {STEPS}</Txt>
            {effectOf(job) && <Txt size={12} color="#8dffb0">{effectOf(job)}</Txt>}
          </View>
          <GameButton grad="teal" disabled={licht < job.cost} onPress={() => go(job.area)} style={styles.buy}>
            <Txt size={13}>Herrichten</Txt>
            <View style={styles.cost}><Image source={STEINE.irrlicht} style={styles.mini} /><Txt size={17}>{job.cost}</Txt></View>
          </GameButton>
        </View>
      ))}
      {!jobs.length && <Txt size={17} style={styles.center}>Das ganze Hotel leuchtet wieder!</Txt>}
      <GameButton grad="orange" onPress={puzzle} style={styles.puzzle}>
        <View style={styles.cost}><Icon name="puzzle" size={22} color="#fff" /><Txt size={19}>Rätsel {level + 1} spielen</Txt></View>
      </GameButton>
      <Umgestalten renov={renov} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  center: { textAlign: 'center', padding: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  wisp: { width: 46, height: 46 },
  bar: { height: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.35)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#33d6b4' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#4d358c', borderRadius: 16, padding: 8 },
  preview: { width: 72, height: 72, borderRadius: 12, borderWidth: 2, borderColor: '#8a66d8' },
  buy: { minWidth: 92, minHeight: 50, justifyContent: 'center' },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mini: { width: 22, height: 22 },
  puzzle: { minHeight: 52, justifyContent: 'center' },
  stile: { gap: 8 },
  stil: { width: 124, alignItems: 'center', gap: 3, backgroundColor: '#4d358c', borderRadius: 14, padding: 8 },
  farben: { flexDirection: 'row', gap: 4 },
  farbe: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#fff' },
});
