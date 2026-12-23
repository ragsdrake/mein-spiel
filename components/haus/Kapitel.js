/** The chapter: a slim line under the coins, and the page at its end. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { FIGURES } from './bilder';
import { KAPITEL, KAPITEL_KRISTALLE, kapitelFertig, kapitelStand, kapitelVon } from '../../game/haus/kapitel';
import { useHaus } from '../../game/haus/sim';
import useHotel from '../../game/store';
import { ton } from '../../game/ton';
import useUi from '../../game/ui';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';
import { FONT } from '../hud/theme';
import { stile } from './thema';

export function KapitelZeile() {
  const haus = useHotel(s => s.haus);
  const [open, setOpen] = useState(false);
  const k = kapitelVon(haus);
  if (!k) return null;
  const stand = kapitelStand(haus), next = stand.find(z => z.wert < 1) ?? stand[stand.length - 1];
  return (
    <Pressable onPress={() => setOpen(o => !o)} accessibilityRole="button" accessibilityLabel={`Kapitel ${haus.kapitel + 1}: ${k.titel}`} style={styles.zeile}>
      <View style={styles.kopf}>
        <View style={styles.nr}><Txt size={15}>{haus.kapitel + 1}</Txt></View>
        <View style={styles.flex}><Txt size={12} color="#ffc94a">{k.titel}</Txt>{!open && <Txt size={14}>{next.text}</Txt>}</View>
        <View style={styles.punkte}>{stand.map((z, i) => <View key={i} style={[styles.punkt, z.wert >= 1 && styles.punktAn]} />)}</View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#cbb8ff" />
      </View>
      {open && stand.map((z, i) => (
        <View key={i} style={styles.ziel}>
          <Icon name={z.wert >= 1 ? 'check-circle' : 'circle-outline'} size={18} color={z.wert >= 1 ? '#6dff9e' : '#cbb8ff'} />
          <Txt size={14} color={z.wert >= 1 ? '#a8f0c0' : '#fff'}>{z.text}</Txt>
          {z.wert > 0 && z.wert < 1 && <Txt size={13} color="#ffc94a">{Math.floor(z.wert * 100)} %</Txt>}
        </View>
      ))}
    </Pressable>
  );
}

/** Ink on paper: the game font without its outline. */
const Tinte = ({ size, color, style, children }) => <Text style={[{ fontFamily: FONT, fontSize: size, color }, style]}>{children}</Text>;

export function KapitelEnde() {
  const fertig = useHotel(s => kapitelFertig(s.haus));
  const nr = useHotel(s => s.haus.kapitel ?? 0);
  // one thing after another: first the colours, the choice and other cards
  const other = useUi(s => Boolean(s.raetsel || s.buehne || s.fresh || s.stilwahl || s.sheet));
  const story = useHaus(s => Boolean(s.story || s.unfall || s.mission || s.spook));
  const busy = other || story;
  const [da, setDa] = useState(false);
  useEffect(() => {
    if (!fertig || busy) { setDa(false); return undefined; }
    const t = setTimeout(() => { setDa(true); ton('glocke', { volume: 0.5 }); }, 900);
    return () => clearTimeout(t);
  }, [fertig, busy, nr]);
  if (!da || !fertig) return null;
  const k = KAPITEL[nr], next = KAPITEL[nr + 1];
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(13)} style={styles.buch}>
        <Tinte size={14} color="#8a4a1a">Kapitel {nr + 1}</Tinte>
        <Tinte size={25} color="#3a1c08" style={styles.center}>{k.titel}</Tinte>
        <Image source={FIGURES[k.bild]} style={styles.bild} resizeMode="contain" />
        <Animated.View entering={FadeInDown.delay(300)}><Tinte size={16} color="#4a2a10" style={styles.center}>{k.ende}</Tinte></Animated.View>
        <View style={styles.lohn}><Icon name="diamond-stone" size={20} color="#8f4df0" /><Tinte size={18} color="#6a2fc0">+{KAPITEL_KRISTALLE}</Tinte></View>
        {next && <Tinte size={14} color="#8a4a1a" style={styles.center}>Als Nächstes: {next.titel}</Tinte>}
        <GameButton grad="green" onPress={() => { useHotel.getState().kapitelWeiter(); ton('tippen'); }} style={styles.btn}><Txt size={20}>{next ? 'Umblättern' : 'Fortsetzung folgt …'}</Txt></GameButton>
      </Animated.View>
    </Animated.View>
  );
}

const styles = stile(T => ({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  zeile: { backgroundColor: T.zeile, borderRadius: 16, borderWidth: 2, borderColor: T.rand, paddingHorizontal: 8, paddingVertical: 5, gap: 5, minHeight: 44, justifyContent: 'center' },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nr: { width: 30, height: 30, borderRadius: 15, backgroundColor: T.nummer, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  punkte: { flexDirection: 'row', gap: 4 },
  punkt: { width: 9, height: 9, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.25)' },
  punktAn: { backgroundColor: '#6dff9e' },
  ziel: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 6 },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18, 10, 40, 0.72)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 95 },
  buch: { width: '100%', maxWidth: 360, backgroundColor: '#f3dfb4', borderRadius: 14, borderWidth: 5, borderColor: '#a8743c', padding: 20, alignItems: 'center', gap: 9 },
  bild: { width: 132, height: 165 },
  lohn: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  btn: { minWidth: 210, minHeight: 54, justifyContent: 'center' },
}));
