/** Choose the look of what was just furnished; the house shows it at once. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { STILE } from '../../assets/haus/stile';
import { AREAS, STIL_GEMS, STIL_IDS, STIL_NAMEN } from '../../game/haus/herrichten';
import useHotel from '../../game/store';
import { ton } from '../../game/ton';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';

export default function StilWahl({ bottom }) {
  const key = useUi(s => s.stilwahl);
  return key && STILE[key] ? <Wahl key={key} step={key} bottom={bottom} /> : null;
}
function Wahl({ step, bottom }) {
  const now = useHotel(s => s.haus.stil?.[step] ?? 'a');
  const paid = useHotel(s => Boolean(s.haus.edel?.[step]));
  const gems = useHotel(s => s.gems);
  const [id, setId] = useState(now);
  useEffect(() => { useUi.setState({ vorschau: { key: step, id } }); return () => useUi.setState({ vorschau: null }); }, [step, id]);
  const [area, nr] = step.split('-'), cost = id === 'c' && !paid ? STIL_GEMS : 0;
  const ok = () => { if (useHotel.getState().setStil(step, id)) { ton('bauen', { volume: 0.5 }); useUi.setState({ stilwahl: null }); } };
  return (
    <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(180)} style={[styles.box, { paddingBottom: bottom + 12 }]}>
      <Txt size={19} style={styles.center}>{AREAS[area].steps[nr]}: Wie soll es aussehen?</Txt>
      <View style={styles.row}>
        {STIL_IDS.map((x, i) => (
          <Pressable key={x} onPress={() => { setId(x); ton('tippen', { volume: 0.5 }); }} accessibilityRole="radio" accessibilityState={{ checked: id === x }} accessibilityLabel={STIL_NAMEN[i]} style={[styles.wahl, id === x && styles.an]}>
            <View style={[styles.farbe, { backgroundColor: STILE[step].farben[i] }]}>{id === x && <Icon name="check-bold" size={26} color="#fff" />}</View>
            <Txt size={14}>{STIL_NAMEN[i]}</Txt>
            {x === 'c' && !paid && <View style={styles.preis}><Icon name="diamond-stone" size={13} color="#e8d4ff" /><Txt size={13}>{STIL_GEMS}</Txt></View>}
          </Pressable>
        ))}
      </View>
      <GameButton grad="green" disabled={cost > gems} onPress={ok} style={styles.btn}>
        <View style={styles.row}><Txt size={20}>So gefällt’s mir</Txt>{cost > 0 && <><Icon name="diamond-stone" size={18} color="#fff" /><Txt size={18}>{cost}</Txt></>}</View>
      </GameButton>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  box: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#3a2570', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 3, borderColor: '#8a66d8', padding: 14, gap: 12, alignItems: 'center', zIndex: 70 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  wahl: { width: 104, alignItems: 'center', gap: 6, padding: 8, borderRadius: 18, backgroundColor: '#4d358c', borderWidth: 3, borderColor: 'transparent' },
  an: { borderColor: '#ffc94a' },
  farbe: { width: 58, height: 58, borderRadius: 29, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  preis: { position: 'absolute', right: -4, top: -8, flexDirection: 'row', gap: 3, alignItems: 'center', backgroundColor: '#8f4df0', borderRadius: 11, borderWidth: 2, borderColor: '#fff', paddingHorizontal: 7 },
  btn: { minWidth: 230, minHeight: 54, justifyContent: 'center' },
});
