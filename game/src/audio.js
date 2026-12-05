// Sound for Starlight Survey: every blip is a WebAudio oscillator, built at
// run time. No audio files, no network — the game carries no sound assets.
let context = null;
let thrustNodes = null;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    return null;
  }
  return context;
}

/** Call from a user gesture so the browser lets sound start. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** One short tone: `freq` in Hz, `seconds` long, `type` a waveform. */
export function blip(freq, seconds = 0.12, type = 'sine', volume = 0.12) {
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish: a failed blip never stops the game.
  }
}

/** A rising two-note chime for a finished scan. */
export function scanChime() {
  blip(660, 0.1, 'sine', 0.1);
  setTimeout(() => blip(990, 0.16, 'sine', 0.1), 90);
}

/** A bright three-note chime for a charted planet. */
export function chartChime() {
  blip(523, 0.12, 'triangle', 0.12);
  setTimeout(() => blip(659, 0.12, 'triangle', 0.12), 100);
  setTimeout(() => blip(784, 0.22, 'triangle', 0.12), 200);
}

/** The mission-complete fanfare. */
export function winFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) => {
    setTimeout(() => blip(freq, 0.25, 'triangle', 0.12), i * 130);
  });
}

/** A low falling tone for a failed mission. */
export function loseTone() {
  blip(392, 0.3, 'sawtooth', 0.06);
  setTimeout(() => blip(262, 0.5, 'sawtooth', 0.06), 220);
}

/** A soft engine hum while thrusting; call every frame with `on`. */
export function thrustHum(on) {
  const ctx = ensureContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    if (on && !thrustNodes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      gain.gain.value = 0.03;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      thrustNodes = { osc, gain };
    } else if (!on && thrustNodes) {
      thrustNodes.osc.stop();
      thrustNodes.osc.disconnect();
      thrustNodes.gain.disconnect();
      thrustNodes = null;
    }
  } catch {
    thrustNodes = null;
  }
}
