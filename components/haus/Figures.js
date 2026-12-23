/** Guests, staff and Herr Sonnenschein: pictures that follow their shared values. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn, useAnimatedStyle } from 'react-native-reanimated';
import { FIGURES } from '../../assets/haus';
import { FIT, TRAITS } from '../../game/haus/data';
import Txt from '../hud/Txt';
import { useMover } from './views';

/** Picture pixels per sprite pixel; feet are 12 sprite pixels above the edge. */
export const SPRITE = 0.72;
const W = 320 * SPRITE, H = 400 * SPRITE, FOOT = 12 * SPRITE;

function useFigureStyle(m, s) {
  return useAnimatedStyle(() => ({
    opacity: m.a.value,
    transform: [
      { translateX: m.x.value - (W * s) / 2 }, { translateY: m.y.value - (H - FOOT) * s },
      { translateY: (H / 2 - FOOT) * s }, { rotate: `${m.r.value}rad` }, { scaleX: m.sx.value }, { scaleY: m.sy.value }, { translateY: -(H / 2 - FOOT) * s },
    ],
  }));
}

export function TraitIcon({ trait, size = 24 }) {
  const t = TRAITS[trait];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.color, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={t.icon} size={size * 0.68} color="#fff" />
    </View>
  );
}

const BUBBLE = {
  buh: { icon: 'ghost', text: 'Buh!', bg: '#6a3fd0' },
  durst: { icon: 'glass-cocktail', text: null, bg: '#1f9d6a' },
};

export const Guest = memo(function Guest({ guest, s, scare, picked }) {
  const m = useMover(guest.id);
  const box = useFigureStyle(m, s);
  const follow = useAnimatedStyle(() => ({
    opacity: m.a.value,
    transform: [{ translateX: m.x.value - 60 }, { translateY: m.y.value - 158 * s - 44 }],
  }));
  const bar = useAnimatedStyle(() => ({ width: `${Math.round(m.p.value * 100)}%` }));
  const waiting = guest.state === 'kommt' || guest.state === 'wartet';
  const b = BUBBLE[guest.bubble];
  const pose = scare ? 'buh' : guest.pose;
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.at, { width: W * s, height: H * s, zIndex: picked ? 60 : waiting ? 30 : 10 }, box]}>
        <Image source={FIGURES[`${guest.type}-${pose}`]} style={{ width: W * s, height: H * s }} resizeMode="contain" />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.at, styles.above, { zIndex: picked ? 61 : 40 }, follow]}>
        {waiting && (
          <View style={[styles.wish, guest.vip && styles.vip, picked && styles.wishOn]}>
            {guest.vip && <Icon name="clipboard-check" size={24} color="#c07a10" />}
            {guest.wishes.map(w => <TraitIcon key={w} trait={w} size={26} />)}
          </View>
        )}
        {b && (
          <Animated.View entering={ZoomIn.springify().damping(9)} style={[styles.call, { backgroundColor: b.bg }]}>
            <Icon name={b.icon} size={20} color="#fff" />
            {b.text ? <Txt size={16}>{b.text}</Txt> : null}
          </Animated.View>
        )}
        {guest.state === 'ruht' && (
          <View style={styles.rest}>
            <Animated.View style={[styles.restFill, { backgroundColor: FIT[guest.fit].color }, bar]} />
          </View>
        )}
      </Animated.View>
    </>
  );
});

/** Any other figure that walks: the cleaner, the villain. */
export function Walker({ id, figure, s, zIndex = 20, children }) {
  const m = useMover(id);
  const box = useFigureStyle(m, s);
  return (
    <Animated.View pointerEvents="none" style={[styles.at, { width: W * s, height: H * s, zIndex }, box]}>
      <Image source={FIGURES[figure]} style={{ width: W * s, height: H * s }} resizeMode="contain" />
      {children}
    </Animated.View>
  );
}

/** Staff behind a counter: the picture is cut off at the counter top. */
export function Behind({ figure, x, foot, cut, s }) {
  const top = foot - (H - FOOT);
  return (
    <View pointerEvents="none" style={[styles.at, { left: (x - W / 2) * s, top: top * s, width: W * s, height: (cut - top) * s, overflow: 'hidden', zIndex: 5 }]}>
      <Image source={FIGURES[figure]} style={{ width: W * s, height: H * s }} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  above: { width: 120, height: 44, alignItems: 'center', justifyContent: 'flex-end' },
  wish: {
    flexDirection: 'row', gap: 3, padding: 4, borderRadius: 20, backgroundColor: '#fff', borderWidth: 2, borderColor: '#2a1f48',
  },
  vip: { marginLeft: 34, borderColor: '#f0b429', borderWidth: 3 },
  wishOn: { borderColor: '#ff8a2e', transform: [{ scale: 1.2 }] },
  call: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 2, borderColor: '#fff',
  },
  rest: { width: 54, height: 9, borderRadius: 5, backgroundColor: 'rgba(20,14,40,0.75)', padding: 1.5 },
  restFill: { height: '100%', borderRadius: 4 },
});
