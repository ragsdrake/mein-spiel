/**
 * Sound for the browser version, with Web Audio: many sounds at once, exact
 * loops and pitch without delay. Browsers allow sound only after a touch, so
 * the context starts with the first one. Same functions as game/ton.js.
 */
import { TON } from '../assets/haus/ton';
import useHotel from './store';

let ctx = null, music = null, wanted = null, voice = null;
const buffers = {}, loops = {}, soll = {};
const on = (k) => useHotel.getState().settings[k] !== false;
const uriOf = (m) => (typeof m === 'string' ? m : m?.uri ?? m?.default ?? '');

function load(name) {
  if (!buffers[name]) {
    buffers[name] = (async () => {
      const uri = uriOf(TON[name]);
      let data;
      if (uri.startsWith('data:')) {
        // decoded by hand: an embedded page may forbid fetch()
        const raw = atob(uri.slice(uri.indexOf(',') + 1)), bytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        data = bytes.buffer;
      } else data = await (await fetch(uri)).arrayBuffer();
      return new Promise((ok, no) => { ctx.decodeAudioData(data, ok, no); });
    })().catch(() => null);
  }
  return buffers[name];
}

function start(buffer, { volume = 1, rate = 1, loop = false, fade = 0 }) {
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer; src.loop = loop; src.playbackRate.value = rate;
  gain.gain.value = fade ? 0 : volume;
  if (fade) gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + fade);
  src.connect(gain).connect(ctx.destination);
  src.start();
  return { src, gain };
}
function stop(node, fade = 0.4) {
  if (!node) return;
  const t = ctx.currentTime;
  node.gain.gain.cancelScheduledValues(t);
  node.gain.gain.setValueAtTime(node.gain.gain.value, t);
  node.gain.gain.linearRampToValueAtTime(0, t + fade);
  try { node.src.stop(t + fade + 0.05); } catch { /* already over */ }
}

/** Called on the first touch (app/haus.js listens for it). */
export function wecken() {
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctx) return;
  if (!ctx) {
    ctx = new Ctx();
    ['plopp', 'tausch', 'landen', 'tippen', 'buh', 'muenzen'].forEach(load);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (wanted) musik(wanted);
  for (const [name, volume] of Object.entries(soll)) schleife(name, volume);
}

export function ton(name, { volume = 0.8, rate = 1 } = {}) {
  if (!ctx || !on('ton') || !TON[name] || document.hidden) return;
  const asked = ctx.currentTime;
  load(name).then(b => { if (b && ctx.currentTime - asked < 0.6) start(b, { volume, rate }); });
}

/** Background music: 'musik_haus', 'musik_raetsel' or null. */
export function musik(name) {
  wanted = name;
  if (!ctx) return;
  const go = on('musik') ? name : null;
  if (music?.name === go) return;
  stop(music?.node, 1);
  music = go ? { name: go } : null;
  if (!go) return;
  const mine = music;
  load(go).then(b => { if (b && music === mine) mine.node = start(b, { volume: 0.3, loop: true, fade: 2 }); });
}

/** Endless noise such as wind, rain or a burst pipe; volume 0 ends it. */
export function schleife(name, volume) {
  const l = loops[name];
  soll[name] = volume;
  if (!ctx) return;
  if (!on('ton') || !volume) { if (l) { stop(l.node, 1); delete loops[name]; } return; }
  if (l) { l.node?.gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1); l.volume = volume; return; }
  const mine = loops[name] = { volume };
  load(name).then(b => { if (b && loops[name] === mine) mine.node = start(b, { volume: mine.volume, loop: true, fade: 1.5 }); });
}

/** The narrator: only one at a time; null stops the present one. */
export function stimme(name) {
  if (!ctx) return;
  stop(voice?.node, 0.15);
  voice = null;
  if (!name || !on('ton')) return;
  const mine = voice = {};
  load(name).then(b => { if (b && voice === mine) mine.node = start(b, { volume: 1 }); });
}

/** Loads sounds in advance so that they start at once. */
export const bereit = (names) => { if (ctx) names.forEach(load); };
/** After a change in the settings, and when the app goes to the background. */
export function anpassen(active = true) {
  if (!ctx) return;
  if (!active) { ctx.suspend().catch(() => {}); return; }
  ctx.resume().catch(() => {});
  musik(wanted);
  for (const [name, volume] of Object.entries(soll)) schleife(name, volume);   // sees the switch itself
  if (!on('ton')) stimme(null);
}
export const testStand = () => ({ laeuft: ctx?.state, musik: music?.name ?? null, schleifen: Object.keys(loops), geladen: Object.keys(buffers).length });
