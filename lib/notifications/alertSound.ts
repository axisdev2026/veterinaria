let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** Debe llamarse tras una interacción del usuario para desbloquear el audio del navegador. */
export function unlockAlertAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => undefined);
  }
}

function tone(ctx: AudioContext, startAt: number, frequency: number, duration: number, gainValue: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(gainValue, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

/** Aviso sonoro tipo Uber para un nuevo traslado asignado. */
export function playAssignmentAlert(): void {
  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    const now = ctx.currentTime + 0.02;
    tone(ctx, now, 880, 0.18, 0.18);
    tone(ctx, now + 0.22, 1174.66, 0.22, 0.2);
    tone(ctx, now + 0.5, 880, 0.2, 0.16);
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([220, 120, 220]);
    } catch {
      // La vibración es opcional.
    }
  }
}

export function playSoftConfirmation(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  const now = ctx.currentTime + 0.02;
  tone(ctx, now, 660, 0.14, 0.12);
  tone(ctx, now + 0.16, 990, 0.18, 0.12);
}
