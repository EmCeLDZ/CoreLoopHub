'use client';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const enabled = window.localStorage.getItem('coreloop-sfx-enabled');
  if (enabled === '0') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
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

/** Krótki, przyjemny sygnał przy pobraniu zadania ("Biorę to zadanie"). */
export function playClaimSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 440, 0, 0.12, 0.07, 'triangle');
  playTone(ctx, 659.25, 0.07, 0.18, 0.08, 'sine');
}

/** Harmoniczny akord przy oddaniu zadania na REVIEW lub GOTOWE. */
export function playCompleteOrReviewSound(isFinalDone = false) {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.22, 0.06, 'sine'); // C5
  playTone(ctx, 659.25, 0.06, 0.26, 0.06, 'triangle'); // E5
  playTone(ctx, isFinalDone ? 1046.5 : 783.99, 0.12, 0.36, 0.07, 'sine'); // C6 lub G5
}

/** Subtelny sygnał powiadomienia. */
export function playNotificationSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 740, 0, 0.14, 0.05, 'sine');
}

export function isSoundFxEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem('coreloop-sfx-enabled') !== '0';
}

export function setSoundFxEnabled(enabled: boolean) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('coreloop-sfx-enabled', enabled ? '1' : '0');
}
