/**
 * Modos de operación posibles del temporizador Pomodoro.
 */
export type PomodoroMode = 'work' | 'shortBreak' | 'longBreak';

/**
 * Estado de ejecución del motor Pomodoro.
 */
export type PomodoroRunStatus = 'idle' | 'running' | 'paused';

/**
 * Parámetros de duración e intervalo que gobiernan al motor Pomodoro.
 */
export interface EngineSettings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

/**
 * Instantánea inmutable del estado interno del motor Pomodoro.
 */
export interface PomodoroEngineState {
  mode: PomodoroMode;
  status: PomodoroRunStatus;
  remainingSeconds: number;
  totalSeconds: number;
  completedWorkInCycle: number;
}

/**
 * Información emitida al completarse una sesión del temporizador.
 */
export interface SessionCompleteInfo {
  mode: PomodoroMode;
  durationMinutes: number;
  nextMode: PomodoroMode;
}

/**
 * Opciones de configuración e inyección de dependencias para `createPomodoroEngine`.
 */
export interface PomodoroEngineOptions {
  settings?: Partial<EngineSettings>;
  onTick?: (state: PomodoroEngineState) => void;
  onModeChange?: (mode: PomodoroMode, state: PomodoroEngineState) => void;
  onSessionComplete?: (info: SessionCompleteInfo) => void;
  onStateChange?: (state: PomodoroEngineState) => void;
  setIntervalFn?: (
    callback: () => void,
    delayMs?: number
  ) => ReturnType<typeof globalThis.setInterval>;
  clearIntervalFn?: (id: ReturnType<typeof globalThis.setInterval>) => void;
  nowFn?: () => number;
}

/**
 * Interfaz pública de control del motor Pomodoro.
 */
export interface PomodoroEngine {
  start: () => PomodoroEngineState;
  pause: () => PomodoroEngineState;
  reset: () => PomodoroEngineState;
  skip: () => PomodoroEngineState;
  setMode: (mode: PomodoroMode) => PomodoroEngineState;
  updateSettings: (newSettings: Partial<EngineSettings>) => EngineSettings;
  sync: () => PomodoroEngineState;
  getState: () => PomodoroEngineState;
  destroy: () => void;
}

const VALID_MODES: readonly PomodoroMode[] = ['work', 'shortBreak', 'longBreak'];

const DEFAULT_ENGINE_SETTINGS: Readonly<EngineSettings> = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4
};

function toPositiveInt(value: unknown, fallback: number, min = 1): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const floored = Math.floor(num);
  return floored >= min ? floored : fallback;
}

function normalizeEngineSettings(raw?: Partial<EngineSettings>): EngineSettings {
  const src: Partial<EngineSettings> = raw && typeof raw === 'object' ? raw : {};
  return {
    workMinutes: toPositiveInt(src.workMinutes, DEFAULT_ENGINE_SETTINGS.workMinutes, 1),
    shortBreakMinutes: toPositiveInt(
      src.shortBreakMinutes,
      DEFAULT_ENGINE_SETTINGS.shortBreakMinutes,
      1
    ),
    longBreakMinutes: toPositiveInt(
      src.longBreakMinutes,
      DEFAULT_ENGINE_SETTINGS.longBreakMinutes,
      1
    ),
    longBreakInterval: toPositiveInt(
      src.longBreakInterval,
      DEFAULT_ENGINE_SETTINGS.longBreakInterval,
      1
    )
  };
}

function getModeDurationSeconds(mode: PomodoroMode, settings: EngineSettings): number {
  if (mode === 'shortBreak') return settings.shortBreakMinutes * 60;
  if (mode === 'longBreak') return settings.longBreakMinutes * 60;
  return settings.workMinutes * 60;
}

/**
 * Convierte una cantidad de segundos al formato `MM:SS` (mínimo `00:00`).
 */
export function formatTime(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Indica si corresponde descanso largo al alcanzar el intervalo configurado del ciclo.
 */
export function shouldLongBreak(completedWorkInCycle: number, longBreakInterval: number): boolean {
  if (!Number.isFinite(completedWorkInCycle) || !Number.isFinite(longBreakInterval)) {
    return false;
  }
  const interval = Math.floor(longBreakInterval);
  if (interval < 1) return false;
  return Math.floor(completedWorkInCycle) >= interval;
}

/**
 * Calcula el modo siguiente y el contador actualizado de sesiones de enfoque en el ciclo.
 */
export function nextMode(
  completedMode: PomodoroMode,
  completedWorkInCycle: number,
  longBreakInterval: number
): { nextMode: PomodoroMode; nextCompletedWorkInCycle: number } {
  const safeInterval = toPositiveInt(
    longBreakInterval,
    DEFAULT_ENGINE_SETTINGS.longBreakInterval,
    1
  );
  const safeCompleted = Number.isFinite(completedWorkInCycle)
    ? Math.max(0, Math.floor(completedWorkInCycle))
    : 0;

  if (completedMode === 'work') {
    const updatedCompleted = safeCompleted + 1;
    if (shouldLongBreak(updatedCompleted, safeInterval)) {
      return { nextMode: 'longBreak', nextCompletedWorkInCycle: 0 };
    }
    return { nextMode: 'shortBreak', nextCompletedWorkInCycle: updatedCompleted };
  }

  return {
    nextMode: 'work',
    nextCompletedWorkInCycle: completedMode === 'longBreak' ? 0 : safeCompleted
  };
}

/**
 * Crea una instancia pura del motor de temporizador Pomodoro sin acoplamiento al DOM.
 * Soporta compensación de throttling en segundo plano mediante `nowFn` y `sync()`.
 */
export function createPomodoroEngine(options: PomodoroEngineOptions = {}): PomodoroEngine {
  const {
    settings,
    onTick,
    onModeChange,
    onSessionComplete,
    onStateChange,
    setIntervalFn = typeof globalThis.setInterval === 'function'
      ? globalThis.setInterval.bind(globalThis)
      : undefined,
    clearIntervalFn = typeof globalThis.clearInterval === 'function'
      ? globalThis.clearInterval.bind(globalThis)
      : undefined,
    nowFn = () => Date.now()
  } = options;

  let currentSettings: EngineSettings = normalizeEngineSettings(settings);
  let mode: PomodoroMode = 'work';
  let status: PomodoroRunStatus = 'idle';
  let totalSeconds = getModeDurationSeconds(mode, currentSettings);
  let remainingSeconds = totalSeconds;
  let completedWorkInCycle = 0;

  let timerId: ReturnType<typeof globalThis.setInterval> | null = null;
  let endTimeMs: number | null = null;
  // Token por ejecución activa para garantizar que una sesión nunca se complete dos veces
  let sessionSequence = 0;
  let activeSessionToken: number | null = null;

  function clearTimer(): void {
    if (timerId !== null && typeof clearIntervalFn === 'function') {
      clearIntervalFn(timerId);
    }
    timerId = null;
  }

  function getState(): PomodoroEngineState {
    return {
      mode,
      status,
      remainingSeconds,
      totalSeconds,
      completedWorkInCycle
    };
  }

  function emitStateChange(): void {
    onStateChange?.(getState());
  }

  function emitTick(): void {
    onTick?.(getState());
  }

  function emitModeChange(targetMode: PomodoroMode): void {
    onModeChange?.(targetMode, getState());
  }

  function completeSession(token: number): void {
    if (status !== 'running' || activeSessionToken === null || activeSessionToken !== token) {
      return;
    }

    // Invalidar inmediatamente la ejecución activa antes de emitir eventos
    activeSessionToken = null;
    endTimeMs = null;
    clearTimer();
    status = 'idle';
    remainingSeconds = 0;
    emitTick();

    const completedMode = mode;
    const durationMinutes = Math.max(1, Math.round(totalSeconds / 60));
    const transition = nextMode(
      completedMode,
      completedWorkInCycle,
      currentSettings.longBreakInterval
    );

    completedWorkInCycle = transition.nextCompletedWorkInCycle;

    onSessionComplete?.({
      mode: completedMode,
      durationMinutes,
      nextMode: transition.nextMode
    });

    mode = transition.nextMode;
    totalSeconds = getModeDurationSeconds(mode, currentSettings);
    remainingSeconds = totalSeconds;

    emitModeChange(mode);
    emitStateChange();
  }

  function step(): void {
    if (status !== 'running' || activeSessionToken === null) return;
    const token = activeSessionToken;

    const clockRemaining =
      endTimeMs !== null
        ? Math.max(0, Math.ceil((endTimeMs - nowFn()) / 1000))
        : remainingSeconds - 1;
    // Tomar el menor valor permite avanzar en ticks manuales y compensar saltos de reloj
    remainingSeconds = Math.max(0, Math.min(remainingSeconds - 1, clockRemaining));

    if (remainingSeconds > 0) {
      emitTick();
      emitStateChange();
      return;
    }

    completeSession(token);
  }

  function start(): PomodoroEngineState {
    if (status === 'running') return getState();

    if (remainingSeconds <= 0) {
      totalSeconds = getModeDurationSeconds(mode, currentSettings);
      remainingSeconds = totalSeconds;
    }

    sessionSequence += 1;
    activeSessionToken = sessionSequence;
    endTimeMs = nowFn() + remainingSeconds * 1000;
    status = 'running';

    clearTimer();
    if (typeof setIntervalFn === 'function') {
      timerId = setIntervalFn(step, 1000);
    }

    emitStateChange();
    return getState();
  }

  function pause(): PomodoroEngineState {
    if (status !== 'running') return getState();

    clearTimer();
    activeSessionToken = null;
    endTimeMs = null;
    status = 'paused';

    emitStateChange();
    return getState();
  }

  function reset(): PomodoroEngineState {
    clearTimer();
    activeSessionToken = null;
    endTimeMs = null;
    status = 'idle';
    totalSeconds = getModeDurationSeconds(mode, currentSettings);
    remainingSeconds = totalSeconds;

    emitStateChange();
    return getState();
  }

  function setMode(targetMode: PomodoroMode): PomodoroEngineState {
    if (!VALID_MODES.includes(targetMode)) return getState();

    clearTimer();
    activeSessionToken = null;
    endTimeMs = null;
    const changed = mode !== targetMode;
    mode = targetMode;
    status = 'idle';
    totalSeconds = getModeDurationSeconds(mode, currentSettings);
    remainingSeconds = totalSeconds;

    if (changed) {
      emitModeChange(mode);
    }
    emitStateChange();
    return getState();
  }

  function skip(): PomodoroEngineState {
    const targetMode: PomodoroMode = mode === 'work' ? 'shortBreak' : 'work';
    return setMode(targetMode);
  }

  function updateSettings(newSettings: Partial<EngineSettings>): EngineSettings {
    currentSettings = normalizeEngineSettings({
      ...currentSettings,
      ...(newSettings && typeof newSettings === 'object' ? newSettings : {})
    });

    // Solo recalcular la duración actual cuando el temporizador está en reposo
    if (status === 'idle') {
      totalSeconds = getModeDurationSeconds(mode, currentSettings);
      remainingSeconds = totalSeconds;
    }

    emitStateChange();
    return { ...currentSettings };
  }

  function sync(): PomodoroEngineState {
    if (status !== 'running' || activeSessionToken === null || endTimeMs === null) {
      return getState();
    }

    const token = activeSessionToken;
    const recalculated = Math.max(0, Math.ceil((endTimeMs - nowFn()) / 1000));

    if (recalculated > 0) {
      if (recalculated !== remainingSeconds) {
        remainingSeconds = recalculated;
        emitTick();
        emitStateChange();
      }
      return getState();
    }

    completeSession(token);
    return getState();
  }

  function destroy(): void {
    clearTimer();
    activeSessionToken = null;
    endTimeMs = null;
    status = 'idle';
  }

  return {
    start,
    pause,
    reset,
    skip,
    setMode,
    updateSettings,
    sync,
    getState,
    destroy
  };
}
