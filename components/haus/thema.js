/**
 * The look of the HUD per house: violet wood and slime for Nachtruh, velvet,
 * gold and stone for the castle. Pictures come from tools/blender/hud.py.
 */
import { Image, StyleSheet, View } from 'react-native';
import { beiWechsel } from '../../game/haus/haeuser';
import { setFarben } from '../hud/theme';

const THEMEN = {
  nachtruh: {
    BILD: {
      kopf: require('../../assets/haus/hud/kopf.webp'), leiste: require('../../assets/haus/hud/leiste.webp'), spuk: require('../../assets/haus/hud/spuk.webp'),
      kachel: require('../../assets/haus/hud/kachel.webp'), rund: require('../../assets/haus/hud/rund.webp'),
    },
    kante: '#2b1a4d', himmel: '#1f2b68', fach: 'rgba(12, 5, 28, 0.62)', fachRand: 'rgba(168, 120, 255, 0.4)', schrift: '#ffe9c4', matt: '#d8ccf8',
    zeile: 'rgba(38, 22, 76, 0.93)', rand: '#8a5fe0', karte: '#4d358c', box: '#3a2570', akzent: '#7be04a', ruf: '#2f8f3a',
    knopf: '#23814a', kartenknopf: '#8a4a1a', kern: '#2a1a4a', energie: '#6fd43a', nummer: '#e0671c', gesicht: -8,
    farben: { rand: '#8a5fe0', muted: '#cfc0f4', panel: ['#472c86', '#26164e'], card: ['#5b3da4', '#432a7e'] },
  },
  dracula: {
    BILD: {
      kopf: require('../../assets/burg/hud/kopf.webp'), leiste: require('../../assets/burg/hud/leiste.webp'), spuk: require('../../assets/burg/hud/spuk.webp'),
      kachel: require('../../assets/burg/hud/kachel.webp'), rund: require('../../assets/burg/hud/rund.webp'),
    },
    kante: '#3d0d18', himmel: '#2b1e56', fach: 'rgba(24, 3, 9, 0.62)', fachRand: 'rgba(240, 180, 80, 0.55)', schrift: '#ffe2b0', matt: '#f4d2c4',
    zeile: 'rgba(66, 12, 26, 0.94)', rand: '#d79a3a', karte: '#74202f', box: '#541524', akzent: '#ffc94a', ruf: '#a8761a',
    knopf: '#7a1f34', kartenknopf: '#4a4a66', kern: '#2c0710', energie: '#d01f3a', nummer: '#b3202e', gesicht: -31,
    farben: { rand: '#d79a3a', muted: '#f0cdbd', panel: ['#641a2a', '#2f0a14'], card: ['#842a3a', '#5e1726'] },
  },
};
export let T = THEMEN.nachtruh;
beiWechsel((id) => { T = THEMEN[id]; setFarben(T.farben); });
export const faerbe = (an) => setFarben(an ? T.farben : null);

/** Styles that follow the house: `stile(T => ({ … }))` is filled anew at every change. */
export function stile(make) {
  const out = {};
  beiWechsel(() => Object.assign(out, StyleSheet.create(make(T))));
  return out;
}

/** A 1080 wide picture as a bar of any width: both ends keep their shape, only the middle stretches. */
export function Dehnleiste({ src, natur, hoch, breit, style }) {
  const nat = 1080 * hoch / natur, ende = Math.min(breit / 2, nat * 0.38), mitte = breit - 2 * ende, k = mitte / (nat - 2 * ende || 1);
  return (
    <View pointerEvents="none" style={[{ width: breit, height: hoch }, style]}>
      {mitte > 0.5 && (
        <View style={[styles.teil, { left: ende - 0.5, width: mitte + 1, height: hoch }]}>
          <Image source={src} style={{ position: 'absolute', left: 0.5 - ende * k, width: nat * k, height: hoch }} resizeMode="stretch" fadeDuration={0} />
        </View>
      )}
      <View style={[styles.teil, { left: 0, width: ende, height: hoch }]}><Image source={src} style={{ width: nat, height: hoch }} resizeMode="stretch" fadeDuration={0} /></View>
      <View style={[styles.teil, { left: breit - ende, width: ende, height: hoch }]}><Image source={src} style={{ position: 'absolute', left: ende - nat, width: nat, height: hoch }} resizeMode="stretch" fadeDuration={0} /></View>
    </View>
  );
}
const styles = StyleSheet.create({ teil: { position: 'absolute', top: 0, overflow: 'hidden' } });
