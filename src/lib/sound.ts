// Subtle synthesized Web Audio API feedback for tactile tabletop feel

let audioCtx: AudioContext | null = null;
const MUTE_KEY = 'outlier_muted';

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (isSoundMuted()) return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playJoinSound() {
  playTone(523.25, 0.14, 'triangle', 0.06, 0);
  playTone(659.25, 0.18, 'triangle', 0.06, 0.07);
}

export function playCardFlipSound() {
  playTone(320, 0.12, 'sine', 0.05, 0);
  playTone(480, 0.14, 'sine', 0.04, 0.05);
}

export function playTurnChime() {
  playTone(587.33, 0.16, 'sine', 0.06, 0);
}

export function playVoteSound() {
  playTone(440, 0.1, 'triangle', 0.05, 0);
  playTone(554.37, 0.12, 'triangle', 0.05, 0.06);
}

export function playRevealResultSound(civiliansWon: boolean) {
  if (civiliansWon) {
    playTone(523.25, 0.2, 'triangle', 0.07, 0);
    playTone(659.25, 0.2, 'triangle', 0.07, 0.1);
    playTone(783.99, 0.35, 'triangle', 0.08, 0.2);
  } else {
    playTone(392.0, 0.22, 'sawtooth', 0.04, 0);
    playTone(369.99, 0.22, 'sawtooth', 0.04, 0.14);
    playTone(311.13, 0.42, 'sawtooth', 0.05, 0.28);
  }
}
