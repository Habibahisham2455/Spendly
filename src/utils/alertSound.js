// Synthesized notification sounds using the Web Audio API (no external audio files required).

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Play a short alert sound based on the notification severity/type.
 * Safely no-ops in browsers/environments where Web Audio is unavailable.
 *
 * @param {'success'|'warning'|'danger'|'info'} type
 */
export function playAlertSound(type = 'info') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const patterns = {
    danger: [
      { freq: 880, duration: 0.12, delay: 0, wave: 'sawtooth', gain: 0.08 },
      { freq: 660, duration: 0.16, delay: 0.14, wave: 'sawtooth', gain: 0.08 },
    ],
    warning: [
      { freq: 620, duration: 0.12, delay: 0, wave: 'triangle', gain: 0.1 },
      { freq: 520, duration: 0.14, delay: 0.15, wave: 'triangle', gain: 0.08 },
    ],
    success: [
      { freq: 523.25, duration: 0.1, delay: 0, wave: 'sine', gain: 0.08 },
      { freq: 659.25, duration: 0.14, delay: 0.1, wave: 'sine', gain: 0.08 },
    ],
    info: [{ freq: 587.33, duration: 0.12, delay: 0, wave: 'sine', gain: 0.07 }],
  };

  const notes = patterns[type] || patterns.info;
  const now = ctx.currentTime;

  notes.forEach(({ freq, duration, delay, wave, gain }) => {
    try {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      vol.gain.setValueAtTime(gain, now + delay);
      vol.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    } catch {
      // Ignore audio playback errors (e.g. autoplay restrictions)
    }
  });
}
