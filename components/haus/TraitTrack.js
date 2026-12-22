/** The three traits of a room and the levels that add them (inside the upgrade card). */

import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { ROOMS, TRAITS, TRAIT_LEVELS } from '../../game/haus/data';
import { FONT } from '../hud/theme';

export default function TraitTrack({ room, level }) {
  return (
    <View>
      <Text style={styles.title}>WAS DIESES ZIMMER BIETET</Text>
      <View style={styles.row}>
        {ROOMS[room].traits.map((t, i) => {
          const has = level >= TRAIT_LEVELS[i];
          return (
            <View key={t} style={[styles.box, has && { borderColor: TRAITS[t].color, backgroundColor: '#fff' }]}>
              <View style={[styles.dot, { backgroundColor: has ? TRAITS[t].color : '#b8b4c8' }]}>
                <Icon name={TRAITS[t].icon} size={20} color="#fff" />
              </View>
              <Text style={[styles.name, !has && styles.off]}>{TRAITS[t].name}</Text>
              <Text style={styles.lvl}>{has ? 'vorhanden' : `ab Level ${TRAIT_LEVELS[i]}`}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONT, fontSize: 14, color: '#5b3fd6', marginTop: 4, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8 },
  box: { flex: 1, alignItems: 'center', gap: 3, borderRadius: 14, borderWidth: 2, borderColor: '#dcd6f0', backgroundColor: '#f4f2fa', paddingVertical: 8 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: FONT, fontSize: 14, color: '#3a3650' },
  off: { color: '#6a6680' },
  lvl: { fontSize: 12, color: '#6a6680' },
});
