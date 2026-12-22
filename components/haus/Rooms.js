/** What lies over the house picture per room: traits, level, lock, slime and drop hints. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { ROOM_MAX_LEVEL, roomUnlockCost, roomUpgradeCost } from '../../game/config';
import { fmt } from '../../game/format';
import { FIT, ROOMS, matchOf, traitsOf } from '../../game/haus/data';
import useHotel from '../../game/store';
import Txt from '../hud/Txt';
import { TraitIcon } from './Figures';

export const Room = memo(function Room({ i, s, dirty, taken, wishes }) {
  const level = useHotel(st => st.hotels.nachtruh.rooms[i]);
  const reachable = useHotel(st => i === 0 || st.hotels.nachtruh.rooms[i - 1] > 0);
  const cost = level === 0 ? roomUnlockCost(i) : roomUpgradeCost(i, level);
  const canPay = useHotel(st => st.coins >= cost) && level < ROOM_MAX_LEVEL;
  const [x0, y0, x1, y1] = ROOMS[i].rect;
  const box = { left: x0 * s, top: y0 * s, width: (x1 - x0) * s, height: (y1 - y0) * s };
  const fit = wishes && level > 0 && !taken && !dirty ? FIT[matchOf(wishes, i, level)] : null;

  if (level === 0) {
    return (
      <View pointerEvents="none" style={[styles.room, styles.locked, box]}>
        {reachable ? (
          <View style={[styles.price, canPay && styles.priceOn]}>
            <Icon name={canPay ? 'lock-open-variant' : 'lock'} size={18} color="#fff" />
            <Txt size={16}>{fmt(cost)}</Txt>
          </View>
        ) : <Icon name="lock" size={26} color="rgba(255,255,255,0.65)" />}
        {reachable && <View style={styles.tease}><TraitIcon trait={ROOMS[i].traits[0]} size={24} /></View>}
      </View>
    );
  }
  const [cx, cy] = ROOMS[i].clean;
  return (
    <>
      <View pointerEvents="none" style={[styles.room, box, fit && { borderColor: fit.color, backgroundColor: `${fit.color}44` }, wishes && !fit && styles.no]}>
        <View style={styles.chips}>{traitsOf(i, level).map(t => <TraitIcon key={t} trait={t} size={22} />)}</View>
        <View style={[styles.level, canPay && styles.levelUp]}>
          {canPay && <Icon name="arrow-up-bold" size={13} color="#fff" />}
          <Txt size={13}>{level}</Txt>
        </View>
        {fit && <View style={styles.mood}><Icon name={fit.icon} size={34} color={fit.color} /></View>}
      </View>
      {dirty && (
        <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="none" style={[styles.slime, { left: (cx - 95) * s, top: (cy - 28) * s, width: 190 * s, height: 44 * s, borderRadius: 40 * s }]}>
          <View style={[styles.blob, { left: '18%', width: 46 * s, height: 30 * s, top: -13 * s, borderRadius: 24 * s }]} />
          <View style={[styles.blob, { left: '56%', width: 58 * s, height: 34 * s, top: -15 * s, borderRadius: 28 * s }]} />
          <View style={styles.broom}><Icon name="broom" size={20} color="#fff" /></View>
        </Animated.View>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  room: { position: 'absolute', borderWidth: 3, borderColor: 'transparent', borderRadius: 6, zIndex: 3 },
  locked: { backgroundColor: 'rgba(28, 20, 52, 0.62)', alignItems: 'center', justifyContent: 'center' },
  no: { backgroundColor: 'rgba(28, 20, 52, 0.35)' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#5a5478', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6 },
  priceOn: { backgroundColor: '#1f9a4c' },
  tease: { position: 'absolute', left: 3, top: 3, opacity: 0.8 },
  chips: { position: 'absolute', left: 2, top: 2, flexDirection: 'row', gap: 2 },
  level: {
    position: 'absolute', right: 2, top: 2, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(28, 20, 52, 0.8)',
  },
  levelUp: { backgroundColor: '#1f9a4c' },
  mood: { position: 'absolute', right: 6, bottom: 6, backgroundColor: '#fff', borderRadius: 20 },
  slime: { position: 'absolute', backgroundColor: '#7fe05a', zIndex: 12, alignItems: 'center', justifyContent: 'center' },
  blob: { position: 'absolute', backgroundColor: '#7fe05a' },
  broom: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#2f8f3a', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
