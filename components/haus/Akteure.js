/**
 * Living figures in a film picture. Every actor follows one clock, so a shot
 * always plays the same. Places are pixels of the 1080 wide picture (feet),
 * times are seconds since the shot began.
 *   { f, posen: [[0, 'muede'], [1.3, 'buh']], art, ort, nach, ab, dauer, g, links, da, weg, schnitt }
 */
import { memo } from 'react';
import { Image, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { FIGURES } from './bilder';

const W = 230, H = 288, FUSS = 9;
const bildVon = (f, pose) => FIGURES[pose ? `${f}-${pose}` : f];

function Pose({ t, src, von, bis, k, flattert }) {
  const style = useAnimatedStyle(() => ({ opacity: flattert ? ((Math.floor(t.value * 9) + flattert) % 2 ? 1 : 0) : t.value >= von && t.value < bis ? 1 : 0 }));
  return <Animated.Image source={src} style={[{ position: 'absolute', left: 0, top: 0, width: W * k, height: H * k }, style]} resizeMode="contain" fadeDuration={0} />;
}

const Akteur = memo(function Akteur({ a, i, t, s }) {
  const { f, art = 'steht', ort, nach = ort, ab = 0, dauer = 1, g = 1, links = false, da = 0, weg = 1e9, schnitt } = a;
  const posen = a.posen ?? [[0, '']], wechsel = posen.map(p => p[0]).filter(x => x > 0), phase = i * 1.7;
  const [x0, y0] = ort, [x1, y1] = nach, dreh = links ? -1 : 1;
  const style = useAnimatedStyle(() => {
    const T = t.value, roh = Math.max(0, Math.min(1, (T - ab) / dauer)), p = art === 'schwebt' ? roh * roh * (3 - 2 * roh) : roh;
    let x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, r = 0, sx = 1, sy = 1;
    const geht = roh > 0 && roh < 1;
    if (art === 'schwebt') { y -= 16 + 14 * Math.sin(T * 2.7 + phase); x += 8 * Math.sin(T * 1.3 + phase); r = 0.07 * Math.sin(T * 2.1 + phase) + (geht ? Math.sign(x1 - x0) * 0.12 : 0); sy = 1 + 0.035 * Math.sin(T * 5.4 + phase); sx = 2 - sy; }
    else if (art === 'springt') { const h = Math.abs(Math.sin(T * 4.6 + phase)); y -= 46 * h; sy = 0.86 + 0.18 * h; sx = 1.12 - 0.14 * h; r = 0.09 * Math.sin(T * 4.6 + phase); }
    else if (art === 'fliegt') { y -= 34 * Math.sin(T * 6 + phase); r = 0.12 * Math.sin(T * 3 + phase); }
    else if (art === 'zittert') { x += 5 * Math.sin(T * 47); r = 0.05 * Math.sin(T * 39); }
    else if (geht) { const e = art === 'rennt' ? 15 : 8.5; y -= 13 * Math.abs(Math.sin(T * e + phase)); r = 0.08 * Math.sin(T * e + phase); }
    else { sy = 1 + 0.022 * Math.sin(T * 3 + phase); r = art === 'winkt' ? 0.09 * Math.sin(T * 6) : 0.025 * Math.sin(T * 1.7 + phase); }
    // every new pose pops
    for (const w of wechsel) { const d = T - w; if (d > 0 && d < 0.4) { const k = Math.sin(d / 0.4 * Math.PI) * 0.24; sx += k; sy += k; } }
    const a0 = Math.min(1, Math.max(0, (T - da) / 0.35)) * Math.min(1, Math.max(0, (weg - T) / 0.5));
    return {
      opacity: da ? a0 : weg < 1e8 ? a0 : 1,
      transform: [{ translateX: (x - W * g / 2) * s }, { translateY: (y - (H - FUSS) * g) * s }, { translateY: H * g * s / 2 }, { rotate: `${r}rad` }, { scaleX: sx * dreh }, { scaleY: sy }, { translateY: -H * g * s / 2 }],
    };
  });
  const k = g * s;
  const bilder = art === 'fliegt'
    ? [1, 2].map(n => <Pose key={n} t={t} src={FIGURES[`schwarm-${n - 1}`]} k={k} flattert={n} />)
    : posen.map(([von, pose], n) => <Pose key={n} t={t} src={bildVon(f, pose)} von={n ? von : -1} bis={posen[n + 1]?.[0] ?? 1e9} k={k} />);
  const figur = <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: W * k, height: H * k }, style]}>{bilder}</Animated.View>;
  // staff behind a counter: nothing below `schnitt` is drawn
  return schnitt ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 1080 * s, height: schnitt * s, overflow: 'hidden' }}>{figur}</View> : figur;
});

/** A film picture with its cast; `breit` is the width on screen. */
export function FilmBild({ src, hoch, breit, t, wer = [], children }) {
  const s = breit / 1080;
  return (
    <>
      <Image source={src} style={{ width: breit, height: hoch * s }} fadeDuration={0} />
      {wer.map((a, i) => <Akteur key={i} a={a} i={i} t={t} s={s} />)}
      {children}
    </>
  );
}
