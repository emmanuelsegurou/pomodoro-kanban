/**
 * Servicio de audio sintetizado mediante Web Audio API sin archivos externos.
 * Garantiza desbloqueo únicamente bajo gesto de usuario y respaldo seguro con vibración.
 */

export interface PlayCompletionSoundOptions {
  enabled?: boolean;
  vibrateFallback?: boolean;
}

export interface PlayCompletionSoundResult {
  played: boolean;
  fallbackUsed: 'none' | 'vibration';
}

type AudioContextConstructor = typeof AudioContext;

interface GlobalAudioHost {
  AudioContext?: AudioContextConstructor;
  webkitAudioContext?: AudioContextConstructor;
}

let sharedAudioContext: AudioContext | null = null;
let audioUnlocked = false;

function getAudioContextConstructor(): AudioContextConstructor | null {
  const host = globalThis as unknown as GlobalAudioHost;
  if (typeof host.AudioContext === 'function') {
    return host.AudioContext;
  }
  if (typeof host.webkitAudioContext === 'function') {
    return host.webkitAudioContext;
  }
  return null;
}

function tryVibrationFallback(vibrateFallback: boolean): 'none' | 'vibration' {
  if (!vibrateFallback) {
    return 'none';
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const vibrated = navigator.vibrate([180, 80, 180]);
      return vibrated ? 'vibration' : 'none';
    }
  } catch {
    // Ignorar fallos si la API de vibración está bloqueada o no disponible.
  }
  return 'none';
}

function synthesizeSoftBell(ctx: AudioContext): void {
  const now = ctx.currentTime;
  // Acorde armónico suave (Do5, Mi5, Sol5) con ataque y caída exponencial tipo campana
  const notes = [523.25, 659.25, 783.99];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startAt = now + idx * 0.11;
    const endAt = startAt + 0.55;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startAt);
    osc.stop(endAt + 0.02);
  });
}

/**
 * Crea o reanuda el `AudioContext` compartido exclusivamente durante un gesto del usuario.
 */
export async function unlockAudio(): Promise<boolean> {
  try {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      audioUnlocked = false;
      return false;
    }

    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }

    if (sharedAudioContext.state === 'suspended') {
      await sharedAudioContext.resume();
    }

    audioUnlocked = sharedAudioContext.state === 'running';
    return audioUnlocked;
  } catch {
    audioUnlocked = false;
    return false;
  }
}

/**
 * Reproduce una campana suave al completar la sesión si el sonido está habilitado y desbloqueado.
 * Si falla o no hay soporte de audio, intenta usar vibración como respaldo sin lanzar excepciones.
 */
export async function playCompletionSound(
  options: PlayCompletionSoundOptions = {}
): Promise<PlayCompletionSoundResult> {
  const { enabled = true, vibrateFallback = true } = options;

  // Respetar preferencia de silencio sin emitir sonido ni vibración
  if (enabled === false) {
    return { played: false, fallbackUsed: 'none' };
  }

  try {
    if (audioUnlocked && sharedAudioContext && sharedAudioContext.state !== 'closed') {
      if (sharedAudioContext.state === 'suspended') {
        await sharedAudioContext.resume();
      }

      if (sharedAudioContext.state === 'running') {
        synthesizeSoftBell(sharedAudioContext);
        return { played: true, fallbackUsed: 'none' };
      }
    }
  } catch {
    // Continuar hacia el respaldo de vibración si Web Audio falla.
  }

  return {
    played: false,
    fallbackUsed: tryVibrationFallback(vibrateFallback)
  };
}
