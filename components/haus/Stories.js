/** The story side of the dollhouse: opening card, story parts and the guest album. */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn } from 'react-native-reanimated';
import { FIGURES } from '../../assets/haus';
import { starsFor } from '../../game/config';
import { HEALED_BONUS, STORY_AT } from '../../game/haus/data';
import { useHaus } from '../../game/haus/sim';
import { STORIES } from '../../game/haus/stories';
import { getHotel } from '../../game/hotels';
import useHotel from '../../game/store';
import GameButton from '../hud/GameButton';
import Txt from '../hud/Txt';

const partsOf = (n = 0) => STORY_AT.filter(a => n >= a).length;

function Card({ children, button, onPress }) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.back}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.card}>
        {children}
        <GameButton grad="green" onPress={onPress} style={styles.btn}><Txt size={19}>{button}</Txt></GameButton>
      </Animated.View>
    </Animated.View>
  );
}

export function Opening() {
  const seen = useHotel(s => s.haus.intro);
  const patch = useHotel(s => s.hausPatch);
  if (seen) return null;
  return (
    <Card button="Los geht’s!" onPress={() => patch({ intro: true })}>
      <View style={styles.duo}>
        <Image source={FIGURES['gespenst-muede']} style={styles.big} resizeMode="contain" />
        <Image source={FIGURES.sonnenschein} style={styles.big} resizeMode="contain" />
      </View>
      <Txt size={24} style={styles.center}>Das letzte Spukhotel</Txt>
      <Txt size={16} color="#e6dcff" style={styles.center}>Niemand gruselt sich mehr. Die Monster sind völlig erschöpft und nur bei dir finden sie ihren Spuk wieder.</Txt>
      <Txt size={16} color="#ffd9a8" style={styles.center}>Herr Sonnenschein will das Haus abreißen. Mit fünf Sternen ist es gerettet!</Txt>
    </Card>
  );
}

export function StoryPopup() {
  const story = useHaus(s => s.story);
  if (!story) return null;
  const st = STORIES[story.type];
  const last = story.part === 2;
  return (
    <Card button={last ? 'Hurra!' : 'Gute Besserung!'} onPress={() => useHaus.setState({ story: null })}>
      <Image source={FIGURES[`${story.type}-${['muede', 'froh', 'buh'][story.part]}`]} style={styles.big} resizeMode="contain" />
      <Txt size={23} style={styles.center}>{st.name}</Txt>
      <Txt size={14} color="#ffc94a">{last ? 'Der Spuk ist zurück!' : `Geschichte ${story.part + 1} von 3`}</Txt>
      <Txt size={16} color="#e6dcff" style={styles.center}>{st.parts[story.part]}</Txt>
      <View style={styles.reward}>
        <Icon name="diamond-stone" size={20} color="#c79bff" /><Txt size={17} color="#d9bcff">+{last ? 10 : 3}</Txt>
        {last && <Txt size={16} color="#8dffb0">Einnahmen +{HEALED_BONUS * 100} % für immer</Txt>}
      </View>
    </Card>
  );
}

export function Album({ onClose }) {
  const met = useHotel(s => s.haus.met);
  const stars = useHotel(s => starsFor(s.hotels.nachtruh.totalEarned));
  const [open, setOpen] = useState(null);
  const guests = getHotel('nachtruh').guests;
  const found = guests.reduce((n, g) => n + partsOf(met[g.id]), 0);
  const healed = guests.filter(g => partsOf(met[g.id]) === 3).length;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable style={styles.shade} onPress={onClose} accessibilityLabel="Album schließen" />
      <Animated.View entering={SlideInDown.duration(240)} exiting={SlideOutDown.duration(180)} style={styles.sheet}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <Txt size={22}>Gästealbum</Txt>
            <Txt size={13} color="#d8ccf8">{found} von {guests.length * 3} Geschichten{healed ? ` · Einnahmen +${healed * HEALED_BONUS * 100} %` : ''}</Txt>
          </View>
          <GameButton grad="red" onPress={onClose} radius={20} style={styles.close}><Icon name="close" size={20} color="#fff" /></GameButton>
        </View>
        <ScrollView contentContainerStyle={styles.list}>
          {guests.map(g => {
            const st = STORIES[g.id], n = met[g.id] ?? 0, parts = partsOf(n), known = g.star <= stars;
            const next = STORY_AT[parts];
            return (
              <Pressable key={g.id} style={styles.entry} disabled={!parts} onPress={() => setOpen(open === g.id ? null : g.id)}>
                <View style={styles.line}>
                  <Image source={FIGURES[`${g.id}-${parts === 3 ? 'froh' : 'muede'}`]} style={[styles.small, !known && styles.unknown]} resizeMode="contain" />
                  <View style={styles.flex}>
                    <Txt size={17}>{known ? st.name : 'Noch unbekannt'}</Txt>
                    <Txt size={13} color="#d8ccf8">{!known ? `Kommt ab ${g.star} ${g.star === 1 ? 'Stern' : 'Sternen'}` : parts === 3 ? 'Der Spuk ist zurück!' : st.problem}</Txt>
                    {known && next && <Txt size={12} color="#ffc94a">Perfekte Aufenthalte: {n} von {next}</Txt>}
                  </View>
                  <View style={styles.marks}>{[0, 1, 2].map(i => <Icon key={i} name={i < parts ? 'book-check' : 'book-outline'} size={20} color={i < parts ? '#8dffb0' : '#8d7cc0'} />)}</View>
                </View>
                {open === g.id && st.parts.slice(0, parts).map((p, i) => <Txt key={i} size={14} color="#efe8ff">{p}</Txt>)}
              </Pressable>
            );
          })}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  back: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(18, 10, 40, 0.66)', alignItems: 'center', justifyContent: 'center', padding: 22, zIndex: 100 },
  card: { width: '100%', maxWidth: 360, backgroundColor: '#3a2570', borderRadius: 26, borderWidth: 3, borderColor: '#8a66d8', padding: 20, alignItems: 'center', gap: 10 },
  duo: { flexDirection: 'row', justifyContent: 'center' },
  big: { width: 128, height: 160, marginTop: -34 },
  btn: { marginTop: 6, minWidth: 180, minHeight: 50, justifyContent: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8, 4, 20, 0.4)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '72%', backgroundColor: '#3a2570', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 3, borderColor: '#8a66d8' },
  head: { flexDirection: 'row', alignItems: 'center', padding: 14, paddingBottom: 6 },
  close: { width: 44, height: 44, justifyContent: 'center' },
  list: { padding: 10, gap: 8 },
  entry: { backgroundColor: '#4d358c', borderRadius: 16, padding: 10, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  small: { width: 52, height: 65 },
  unknown: { opacity: 0.25, tintColor: '#000' },
  marks: { flexDirection: 'row', gap: 1 },
});
