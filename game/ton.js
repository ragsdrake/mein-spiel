/**
 * Sound on the phone (expo-audio, SDK 54). The browser version is ton.web.js.
 * Every sound gets its own player when it is first needed; short ones that
 * overlap (popping stones) take turns on three players.
 */
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { TON } from '../assets/haus/ton';
import useHotel from './store';

const on = (k) => useHotel.getState().settings[k] !== false;
const VIELE = { plopp: 3, landen: 2, muenzen: 2, kiste: 2 };
const pools = {}, loops = {}, soll = {};   // soll: the noises asked for, even while silent
let awake = false, music = null, wanted = null, voice = null;
const quiet = (fn) => { try { fn(); } catch { /* a missing sound must never stop the game */ } };

export function wecken() {
  if (awake) return;
  awake = true;
  // effects of a game: respect the mute switch and let other apps' music play on
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  if (wanted) musik(wanted);
  for (const [name, volume] of Object.entries(soll)) schleife(name, volume);
}
function pool(name) {
  if (!pools[name]) pools[name] = { i: 0, players: Array.from({ length: VIELE[name] ?? 1 }, () => { const p = createAudioPlayer(TON[name]); p.shouldCorrectPitch = false; return p; }) };
  return pools[name];
}
export function ton(name, { volume = 0.8, rate = 1 } = {}) {
  if (!awake || !on('ton') || !TON[name]) return;
  quiet(() => {
    const p = pool(name), player = p.players[p.i++ % p.players.length];
    player.volume = volume;
    player.setPlaybackRate(rate);
    player.seekTo(0);
    player.play();
  });
}
function endless(name, volume) {
  const p = createAudioPlayer(TON[name]);
  p.loop = true; p.volume = volume; p.play();
  return p;
}
const end = (p) => quiet(() => { p.pause(); p.remove(); });

export function musik(name) {
  wanted = name;
  if (!awake) return;
  const go = on('musik') ? name : null;
  if (music?.name === go) return;
  if (music) end(music.player);
  music = null;
  if (go) quiet(() => { music = { name: go, player: endless(go, 0.3) }; });
}
export function schleife(name, volume) {
  soll[name] = volume;
  if (!awake || !on('ton') || !volume) { if (loops[name]) end(loops[name]); delete loops[name]; return; }
  quiet(() => { if (loops[name]) loops[name].volume = volume; else loops[name] = endless(name, volume); });
}
export function stimme(name) {
  if (voice) end(voice);
  voice = null;
  if (awake && name && on('ton')) quiet(() => { voice = createAudioPlayer(TON[name]); voice.play(); });
}
export const bereit = (names) => { if (awake) quiet(() => names.forEach(pool)); };
export function anpassen(active = true) {
  if (!active) { quiet(() => { music?.player.pause(); voice?.pause(); Object.values(loops).forEach(p => p.pause()); }); return; }
  quiet(() => { music?.player.play(); Object.values(loops).forEach(p => p.play()); });
  musik(wanted);
  for (const [name, volume] of Object.entries(soll)) schleife(name, volume);
  if (!on('ton')) stimme(null);
}
export const testStand = () => ({ laeuft: awake, musik: music?.name ?? null, schleifen: Object.keys(loops), geladen: Object.keys(pools).length });
