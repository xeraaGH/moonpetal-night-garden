// Small sounds, synthesised in the browser: no audio files, nothing to download. A pluck
// for planting, a splash for watering, a chime for harvest, a low thud for spoilage. The
// context starts on the first gesture, since browsers will not play before one.
let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    ctx = AC ? new AC() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const a = audio();
  if (a && a.state === 'suspended') a.resume().catch(() => {});
}

function blip(freq, at, dur, type, gain) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const amp = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0, a.currentTime + at);
  amp.gain.linearRampToValueAtTime(gain, a.currentTime + at + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
  osc.connect(amp);
  amp.connect(a.destination);
  osc.start(a.currentTime + at);
  osc.stop(a.currentTime + at + dur + 0.05);
}

export function soundPlant() {
  blip(330, 0, 0.12, 'triangle', 0.12);
  blip(495, 0.05, 0.14, 'triangle', 0.1);
}

export function soundWater() {
  blip(880, 0, 0.08, 'sine', 0.06);
  blip(660, 0.07, 0.08, 'sine', 0.06);
  blip(520, 0.14, 0.12, 'sine', 0.06);
}

export function soundHarvest() {
  blip(523, 0, 0.1, 'triangle', 0.12);
  blip(659, 0.08, 0.1, 'triangle', 0.12);
  blip(784, 0.16, 0.18, 'triangle', 0.12);
}

export function soundSpoil() {
  blip(140, 0, 0.25, 'sawtooth', 0.05);
}

export function soundDay() {
  blip(392, 0, 0.12, 'triangle', 0.09);
  blip(523, 0.1, 0.2, 'triangle', 0.09);
}

export function soundError() {
  blip(180, 0, 0.12, 'square', 0.04);
}
