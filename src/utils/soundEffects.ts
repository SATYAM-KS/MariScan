/**
 * Web Audio API synthesizer for subtle, non-intrusive tactical notification sounds.
 * Generates pure harmonic acoustic chimes without requiring external audio assets.
 */

let audioCtx: AudioContext | null = null;
let isMuted: boolean = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch (err) {
    console.warn('AudioContext initialization prevented:', err);
    return null;
  }
}

export function isAudioMuted(): boolean {
  return isMuted;
}

export function setAudioMuted(muted: boolean): void {
  isMuted = muted;
}

export function toggleAudioMute(): boolean {
  isMuted = !isMuted;
  return isMuted;
}

/**
 * Plays a subtle, pleasant high-priority tactical notification chime.
 * Uses a soft acoustic dual-harmonic resonance with gentle attack and smooth exponential decay.
 */
export function playHighPriorityAlertSound(customVolume = 0.16): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.connect(ctx.destination);

    // Gentle low-pass filter to remove harshness and create an organic, subtle chime
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.Q.setValueAtTime(1.2, now);
    filter.connect(masterGain);

    // Harmonic chords: F5 (698.46Hz) -> A5 (880Hz) -> C6 (1046.5Hz) soft sweep
    const tones = [
      { freq: 698.46, delay: 0.0, duration: 0.45, gain: customVolume * 0.7 },
      { freq: 880.00, delay: 0.06, duration: 0.55, gain: customVolume * 0.9 },
      { freq: 1046.50, delay: 0.12, duration: 0.70, gain: customVolume * 1.0 },
    ];

    tones.forEach(({ freq, delay, duration, gain }) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      // Sine wave with slight triangle overtone for warm acoustic timbre
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);

      // Smooth attack (15ms), gentle decay
      noteGain.gain.setValueAtTime(0.0001, now + delay);
      noteGain.gain.exponentialRampToValueAtTime(gain, now + delay + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

      osc.connect(noteGain);
      noteGain.connect(filter);

      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.05);
    });

    // Master envelope
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.01);
    masterGain.gain.setValueAtTime(1.0, now + 0.7);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
  } catch (err) {
    console.warn('Unable to play high-priority alert sound:', err);
  }
}

/**
 * Subtle low-intensity advisory ping for standard alerts.
 */
export function playSubtleAdvisorySound(customVolume = 0.10): void {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(customVolume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.36);
  } catch (err) {
    console.warn('Unable to play advisory sound:', err);
  }
}
