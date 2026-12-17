import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playCompletionSound, unlockAudio } from '../core/audio';
import { notifySessionComplete } from '../core/notifications';
import {
  createPomodoroEngine,
  formatTime,
  type EngineSettings,
  type PomodoroEngine,
  type PomodoroEngineState,
  type PomodoroMode,
  type SessionCompleteInfo
} from '../core/pomodoro';
import type { Settings } from '../core/state';

export type PomodoroFeedbackType = 'info' | 'success' | 'warning' | 'error';

export interface PomodoroFeedback {
  message: string;
  type: PomodoroFeedbackType;
}

export interface PomodoroCompletionEvent extends SessionCompleteInfo {
  taskId: string | null;
}

export interface UsePomodoroOptions {
  settings: Pick<
    Settings,
    'workMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'longBreakInterval'
  > &
    Partial<Pick<Settings, 'soundEnabled' | 'notificationsEnabled'>>;
  activeTaskId?: string | null;
  onSessionComplete?: (event: PomodoroCompletionEvent) => void;
  onFeedback?: (feedback: PomodoroFeedback) => void;
}

export interface UsePomodoroResult {
  engineState: PomodoroEngineState;
  formattedTime: string;
  start: () => PomodoroEngineState;
  pause: () => PomodoroEngineState;
  reset: () => PomodoroEngineState;
  skip: () => PomodoroEngineState;
  setMode: (mode: PomodoroMode) => PomodoroEngineState;
  liveAnnouncement: string;
}

const MODE_LABELS: Readonly<Record<PomodoroMode, string>> = {
  work: 'Enfoque',
  shortBreak: 'Descanso corto',
  longBreak: 'Descanso largo'
};

function toSafeMinutes(value: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const floored = Math.floor(num);
  return floored >= 1 ? floored : fallback;
}

function extractEngineSettings(settings: UsePomodoroOptions['settings']): EngineSettings {
  return {
    workMinutes: toSafeMinutes(settings.workMinutes, 25),
    shortBreakMinutes: toSafeMinutes(settings.shortBreakMinutes, 5),
    longBreakMinutes: toSafeMinutes(settings.longBreakMinutes, 15),
    longBreakInterval: toSafeMinutes(settings.longBreakInterval, 4)
  };
}

function createInitialEngineState(engineSettings: EngineSettings): PomodoroEngineState {
  const totalSeconds = engineSettings.workMinutes * 60;
  return {
    mode: 'work',
    status: 'idle',
    remainingSeconds: totalSeconds,
    totalSeconds,
    completedWorkInCycle: 0
  };
}

function buildCompletionMessage(info: SessionCompleteInfo): string {
  if (info.mode === 'work') {
    return `¡Sesión de enfoque completada! (${info.durationMinutes} min). Siguiente: ${MODE_LABELS[info.nextMode]}.`;
  }
  return `${MODE_LABELS[info.mode]} completado (${info.durationMinutes} min). ¡Hora de volver al enfoque!`;
}

/**
 * Envuelve el motor Pomodoro en un hook de React con compensación de segundo plano,
 * audio desbloqueado por gesto de usuario, notificaciones y anuncios accesibles en español.
 */
export function usePomodoro({
  settings,
  activeTaskId = null,
  onSessionComplete,
  onFeedback
}: UsePomodoroOptions): UsePomodoroResult {
  const normalizedEngineSettings = useMemo(() => extractEngineSettings(settings), [settings]);
  const soundEnabled = settings.soundEnabled ?? true;
  const notificationsEnabled = settings.notificationsEnabled ?? false;

  const [engineState, setEngineState] = useState<PomodoroEngineState>(() =>
    createInitialEngineState(normalizedEngineSettings)
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const engineRef = useRef<PomodoroEngine | null>(null);
  const appliedSettingsRef = useRef<EngineSettings>(normalizedEngineSettings);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const notificationsEnabledRef = useRef<boolean>(notificationsEnabled);
  const activeTaskIdRef = useRef<string | null>(activeTaskId);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const onFeedbackRef = useRef(onFeedback);

  // Mantener referencias frescas dentro de efectos para evitar lecturas/escrituras durante el render
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    notificationsEnabledRef.current = notificationsEnabled;
    activeTaskIdRef.current = activeTaskId ?? null;
    onSessionCompleteRef.current = onSessionComplete;
    onFeedbackRef.current = onFeedback;
  }, [soundEnabled, notificationsEnabled, activeTaskId, onSessionComplete, onFeedback]);

  // Instanciar el motor una sola vez y registrar listeners de visibilidad/foco
  useEffect(() => {
    const engine = createPomodoroEngine({
      settings: appliedSettingsRef.current,
      onStateChange: (nextState) => {
        setEngineState(nextState);
      },
      onSessionComplete: (info) => {
        const message = buildCompletionMessage(info);
        setLiveAnnouncement(message);

        onSessionCompleteRef.current?.({
          ...info,
          taskId: activeTaskIdRef.current
        });

        onFeedbackRef.current?.({
          message,
          type: 'success'
        });

        void playCompletionSound({
          enabled: soundEnabledRef.current,
          vibrateFallback: true
        });

        notifySessionComplete({
          title: 'Tablero Kanban + Pomodoro',
          body: message,
          enabled: notificationsEnabledRef.current
        });
      }
    });

    engineRef.current = engine;

    const handleForegroundSync = (): void => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      engine.sync();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleForegroundSync);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleForegroundSync);
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleForegroundSync);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleForegroundSync);
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Sincronizar cambios en duraciones o intervalo de descanso largo sin recrear el motor
  useEffect(() => {
    const prev = appliedSettingsRef.current;
    const changed =
      prev.workMinutes !== normalizedEngineSettings.workMinutes ||
      prev.shortBreakMinutes !== normalizedEngineSettings.shortBreakMinutes ||
      prev.longBreakMinutes !== normalizedEngineSettings.longBreakMinutes ||
      prev.longBreakInterval !== normalizedEngineSettings.longBreakInterval;

    appliedSettingsRef.current = normalizedEngineSettings;
    if (changed && engineRef.current) {
      engineRef.current.updateSettings(normalizedEngineSettings);
    }
  }, [normalizedEngineSettings]);

  const start = useCallback((): PomodoroEngineState => {
    void unlockAudio();
    const engine = engineRef.current;
    if (!engine) {
      return createInitialEngineState(appliedSettingsRef.current);
    }

    const previousStatus = engine.getState().status;
    const nextState = engine.start();

    if (previousStatus !== 'running' && nextState.status === 'running') {
      const verb = previousStatus === 'paused' ? 'reanudado' : 'iniciado';
      setLiveAnnouncement(`Temporizador ${verb} en modo ${MODE_LABELS[nextState.mode]}.`);
    }

    return nextState;
  }, []);

  const pause = useCallback((): PomodoroEngineState => {
    const engine = engineRef.current;
    if (!engine) {
      return createInitialEngineState(appliedSettingsRef.current);
    }

    const previousStatus = engine.getState().status;
    const nextState = engine.pause();

    if (previousStatus === 'running' && nextState.status === 'paused') {
      setLiveAnnouncement('Temporizador en pausa.');
    }

    return nextState;
  }, []);

  const reset = useCallback((): PomodoroEngineState => {
    const engine = engineRef.current;
    if (!engine) {
      return createInitialEngineState(appliedSettingsRef.current);
    }

    const nextState = engine.reset();
    setLiveAnnouncement(
      `Temporizador reiniciado a ${formatTime(nextState.remainingSeconds)} en modo ${MODE_LABELS[nextState.mode]}.`
    );
    return nextState;
  }, []);

  const skip = useCallback((): PomodoroEngineState => {
    const engine = engineRef.current;
    if (!engine) {
      return createInitialEngineState(appliedSettingsRef.current);
    }

    const nextState = engine.skip();
    setLiveAnnouncement(`Sesión saltada. Modo actual: ${MODE_LABELS[nextState.mode]}.`);
    return nextState;
  }, []);

  const setMode = useCallback((mode: PomodoroMode): PomodoroEngineState => {
    const engine = engineRef.current;
    if (!engine) {
      return createInitialEngineState(appliedSettingsRef.current);
    }

    const previousMode = engine.getState().mode;
    const nextState = engine.setMode(mode);

    if (nextState.mode !== previousMode) {
      setLiveAnnouncement(`Modo cambiado a ${MODE_LABELS[nextState.mode]}.`);
    }

    return nextState;
  }, []);

  const formattedTime = useMemo(
    () => formatTime(engineState.remainingSeconds),
    [engineState.remainingSeconds]
  );

  return useMemo(
    () => ({
      engineState,
      formattedTime,
      start,
      pause,
      reset,
      skip,
      setMode,
      liveAnnouncement
    }),
    [engineState, formattedTime, start, pause, reset, skip, setMode, liveAnnouncement]
  );
}

export default usePomodoro;
