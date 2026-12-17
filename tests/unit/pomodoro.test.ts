import { describe, it, expect, vi } from 'vitest';
import {
  createPomodoroEngine,
  formatTime,
  nextMode,
  shouldLongBreak,
  type PomodoroMode,
  type PomodoroEngineOptions,
  type PomodoroEngineState,
  type SessionCompleteInfo
} from '../../src/core/pomodoro';

type IntervalHandle = ReturnType<typeof globalThis.setInterval>;

interface FakeTimers {
  setIntervalFn: NonNullable<PomodoroEngineOptions['setIntervalFn']>;
  clearIntervalFn: NonNullable<PomodoroEngineOptions['clearIntervalFn']>;
  tick: (times?: number) => void;
  triggerLastCallback: () => void;
  activeCount: () => number;
}

// Temporizadores deterministas en memoria para simular ticks sin esperar tiempo real
function createFakeTimers(): FakeTimers {
  let nextId = 1;
  const active = new Map<IntervalHandle, () => void>();
  let lastCallback: (() => void) | null = null;

  return {
    setIntervalFn(fn) {
      const id = nextId as unknown as IntervalHandle;
      nextId += 1;
      active.set(id, fn);
      lastCallback = fn;
      return id;
    },
    clearIntervalFn(id) {
      active.delete(id);
    },
    tick(times = 1) {
      for (let i = 0; i < times; i += 1) {
        const callbacks = Array.from(active.values());
        for (const fn of callbacks) {
          fn();
        }
      }
    },
    triggerLastCallback() {
      lastCallback?.();
    },
    activeCount() {
      return active.size;
    }
  };
}

describe('funciones puras de pomodoro', () => {
  it('formatea correctamente cero, negativos, decimales, valores no finitos y >60 minutos', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(-15)).toBe('00:00');
    expect(formatTime(59.9)).toBe('00:59');
    expect(formatTime(125.4)).toBe('02:05');
    expect(formatTime(65 * 60 + 7)).toBe('65:07');
    expect(formatTime(Number.NaN)).toBe('00:00');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('00:00');
  });

  it('determina cuándo corresponde descanso largo con shouldLongBreak', () => {
    expect(shouldLongBreak(0, 4)).toBe(false);
    expect(shouldLongBreak(3, 4)).toBe(false);
    expect(shouldLongBreak(4, 4)).toBe(true);
    expect(shouldLongBreak(5, 4)).toBe(true);
    expect(shouldLongBreak(3.9, 4)).toBe(false);
    expect(shouldLongBreak(4, 0)).toBe(false);
    expect(shouldLongBreak(Number.NaN, 4)).toBe(false);
  });

  it('calcula la transición de modos y reinicia el ciclo tras longBreak', () => {
    expect(nextMode('work', 0, 4)).toEqual({
      nextMode: 'shortBreak',
      nextCompletedWorkInCycle: 1
    });
    expect(nextMode('shortBreak', 1, 4)).toEqual({
      nextMode: 'work',
      nextCompletedWorkInCycle: 1
    });
    expect(nextMode('work', 3, 4)).toEqual({
      nextMode: 'longBreak',
      nextCompletedWorkInCycle: 0
    });
    expect(nextMode('longBreak', 2, 4)).toEqual({
      nextMode: 'work',
      nextCompletedWorkInCycle: 0
    });
  });
});

describe('ciclo de vida del motor Pomodoro', () => {
  it('inicia en modo work e idle con la duración predeterminada de 25 minutos', () => {
    const timers = createFakeTimers();
    const engine = createPomodoroEngine({
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn
    });

    expect(engine.getState()).toEqual({
      mode: 'work',
      status: 'idle',
      totalSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      completedWorkInCycle: 0
    });
  });

  it('ejecuta start, pause, resume sin perder tiempo restante y reset', () => {
    const timers = createFakeTimers();
    let nowMs = 1_000_000;
    const ticks: number[] = [];

    const engine = createPomodoroEngine({
      settings: { workMinutes: 1 },
      onTick: (state) => ticks.push(state.remainingSeconds),
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
      nowFn: () => nowMs
    });

    const started = engine.start();
    expect(started.status).toBe('running');
    expect(timers.activeCount()).toBe(1);
    // Llamar start estando running no crea un segundo intervalo
    engine.start();
    expect(timers.activeCount()).toBe(1);

    for (let i = 0; i < 5; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(engine.getState().remainingSeconds).toBe(55);
    expect(ticks).toEqual([59, 58, 57, 56, 55]);

    const paused = engine.pause();
    expect(paused.status).toBe('paused');
    expect(timers.activeCount()).toBe(0);
    nowMs += 10_000;
    timers.tick(3);
    expect(engine.getState().remainingSeconds).toBe(55);

    // Reanudar conserva los 55 segundos restantes
    const resumed = engine.start();
    expect(resumed.status).toBe('running');
    expect(resumed.remainingSeconds).toBe(55);
    for (let i = 0; i < 2; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(engine.getState().remainingSeconds).toBe(53);

    const resetState = engine.reset();
    expect(resetState.status).toBe('idle');
    expect(resetState.remainingSeconds).toBe(60);
    expect(resetState.totalSeconds).toBe(60);
    expect(timers.activeCount()).toBe(0);
  });

  it('cambia modos con skip y setMode sin disparar onSessionComplete e ignora modos inválidos', () => {
    const timers = createFakeTimers();
    const onSessionComplete = vi.fn<(info: SessionCompleteInfo) => void>();
    const modeChanges: PomodoroMode[] = [];

    const engine = createPomodoroEngine({
      settings: { workMinutes: 2, shortBreakMinutes: 1, longBreakMinutes: 3 },
      onModeChange: (mode) => modeChanges.push(mode),
      onSessionComplete,
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn
    });

    engine.start();
    timers.tick(4);

    const skippedToBreak = engine.skip();
    expect(onSessionComplete).not.toHaveBeenCalled();
    expect(skippedToBreak.mode).toBe('shortBreak');
    expect(skippedToBreak.status).toBe('idle');
    expect(skippedToBreak.remainingSeconds).toBe(60);
    expect(timers.activeCount()).toBe(0);

    const skippedToWork = engine.skip();
    expect(skippedToWork.mode).toBe('work');
    expect(skippedToWork.remainingSeconds).toBe(120);

    const longBreakState = engine.setMode('longBreak');
    expect(longBreakState.mode).toBe('longBreak');
    expect(longBreakState.remainingSeconds).toBe(180);

    const invalidMode = 'invalidMode' as unknown as PomodoroMode;
    expect(engine.setMode(invalidMode).mode).toBe('longBreak');
    expect(modeChanges).toEqual(['shortBreak', 'work', 'longBreak']);
  });

  it('completa un ciclo entero hasta longBreak al alcanzar longBreakInterval', () => {
    const timers = createFakeTimers();
    let nowMs = 5_000_000;
    const completedEvents: SessionCompleteInfo[] = [];

    const engine = createPomodoroEngine({
      settings: { workMinutes: 1, shortBreakMinutes: 1, longBreakMinutes: 2, longBreakInterval: 2 },
      onSessionComplete: (info) => completedEvents.push(info),
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
      nowFn: () => nowMs
    });

    // 1.ª sesión de enfoque -> shortBreak
    engine.start();
    for (let i = 0; i < 60; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(completedEvents[0]).toEqual({
      mode: 'work',
      durationMinutes: 1,
      nextMode: 'shortBreak'
    });
    expect(engine.getState().mode).toBe('shortBreak');
    expect(engine.getState().completedWorkInCycle).toBe(1);
    expect(engine.getState().status).toBe('idle');

    // Descanso corto -> work
    engine.start();
    for (let i = 0; i < 60; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(completedEvents[1]).toEqual({
      mode: 'shortBreak',
      durationMinutes: 1,
      nextMode: 'work'
    });
    expect(engine.getState().mode).toBe('work');
    expect(engine.getState().completedWorkInCycle).toBe(1);

    // 2.ª sesión de enfoque -> longBreak (longBreakInterval = 2)
    engine.start();
    for (let i = 0; i < 60; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(completedEvents[2]).toEqual({
      mode: 'work',
      durationMinutes: 1,
      nextMode: 'longBreak'
    });
    expect(engine.getState().mode).toBe('longBreak');
    expect(engine.getState().completedWorkInCycle).toBe(0);
    expect(engine.getState().remainingSeconds).toBe(120);
  });

  it('limpia el intervalo y deja el estado en idle al llamar destroy', () => {
    const timers = createFakeTimers();
    const engine = createPomodoroEngine({
      settings: { workMinutes: 1 },
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn
    });

    engine.start();
    expect(timers.activeCount()).toBe(1);

    engine.destroy();
    expect(timers.activeCount()).toBe(0);
    expect(engine.getState().status).toBe('idle');
  });
});

describe('updateSettings según estado del motor', () => {
  it('actualiza totalSeconds y remainingSeconds inmediatamente solo cuando status es idle', () => {
    const timers = createFakeTimers();
    const stateChanges: PomodoroEngineState[] = [];
    const engine = createPomodoroEngine({
      settings: { workMinutes: 25, shortBreakMinutes: 5 },
      onStateChange: (state) => stateChanges.push(state),
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn
    });

    const updated = engine.updateSettings({ workMinutes: 10 });
    expect(updated.workMinutes).toBe(10);
    expect(engine.getState().totalSeconds).toBe(600);
    expect(engine.getState().remainingSeconds).toBe(600);
    expect(stateChanges.at(-1)?.remainingSeconds).toBe(600);
  });

  it('conserva remainingSeconds y totalSeconds mientras está running o paused', () => {
    const timers = createFakeTimers();
    let nowMs = 2_000_000;
    const engine = createPomodoroEngine({
      settings: { workMinutes: 25 },
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
      nowFn: () => nowMs
    });

    engine.start();
    for (let i = 0; i < 10; i += 1) {
      nowMs += 1000;
      timers.tick(1);
    }
    expect(engine.getState().remainingSeconds).toBe(1490);

    // En running no se sobrescribe la sesión en curso
    engine.updateSettings({ workMinutes: 15 });
    expect(engine.getState().status).toBe('running');
    expect(engine.getState().totalSeconds).toBe(1500);
    expect(engine.getState().remainingSeconds).toBe(1490);

    // En paused tampoco se altera el tiempo restante
    engine.pause();
    engine.updateSettings({ workMinutes: 20 });
    expect(engine.getState().status).toBe('paused');
    expect(engine.getState().totalSeconds).toBe(1500);
    expect(engine.getState().remainingSeconds).toBe(1490);

    // Tras reset sí aplica la nueva duración configurada
    engine.reset();
    expect(engine.getState().status).toBe('idle');
    expect(engine.getState().totalSeconds).toBe(1200);
    expect(engine.getState().remainingSeconds).toBe(1200);
  });
});

describe('compensación de throttling en segundo plano con sync()', () => {
  it('descuenta exactamente un salto de reloj de 5 minutos (300 000 ms) durante una sesión larga', () => {
    const timers = createFakeTimers();
    let nowMs = 10_000_000;
    const ticks: number[] = [];

    const engine = createPomodoroEngine({
      settings: { workMinutes: 25 },
      onTick: (state) => ticks.push(state.remainingSeconds),
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
      nowFn: () => nowMs
    });

    engine.start();
    // Simula suspensión en segundo plano durante exactamente 5 minutos
    nowMs += 300_000;

    const synced = engine.sync();
    expect(synced.status).toBe('running');
    expect(synced.remainingSeconds).toBe(20 * 60);
    expect(ticks).toEqual([1200]);

    // Llamar sync() de nuevo sin avanzar el reloj no vuelve a emitir tick
    engine.sync();
    expect(ticks).toEqual([1200]);
  });

  it('completa la sesión una sola vez de forma idempotente si el salto de 300 000 ms supera el tiempo restante', () => {
    const timers = createFakeTimers();
    let nowMs = 20_000_000;
    const onSessionComplete = vi.fn<(info: SessionCompleteInfo) => void>();
    const ticks: number[] = [];

    const engine = createPomodoroEngine({
      settings: { workMinutes: 5, shortBreakMinutes: 5 },
      onTick: (state) => ticks.push(state.remainingSeconds),
      onSessionComplete,
      setIntervalFn: timers.setIntervalFn,
      clearIntervalFn: timers.clearIntervalFn,
      nowFn: () => nowMs
    });

    engine.start();
    nowMs += 300_000;

    const afterSync = engine.sync();
    expect(onSessionComplete).toHaveBeenCalledTimes(1);
    expect(onSessionComplete).toHaveBeenCalledWith({
      mode: 'work',
      durationMinutes: 5,
      nextMode: 'shortBreak'
    });
    expect(ticks).toEqual([0]);
    expect(afterSync.status).toBe('idle');
    expect(afterSync.mode).toBe('shortBreak');
    expect(afterSync.remainingSeconds).toBe(300);
    expect(timers.activeCount()).toBe(0);

    // Reintentar sync() o ejecutar un tick residual no dispara otra finalización
    engine.sync();
    timers.triggerLastCallback();
    expect(onSessionComplete).toHaveBeenCalledTimes(1);
    expect(engine.getState().mode).toBe('shortBreak');
    expect(engine.getState().status).toBe('idle');
  });
});
