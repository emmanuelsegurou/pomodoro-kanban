import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import {
  formatTime,
  type PomodoroEngineState,
  type PomodoroMode,
  type PomodoroRunStatus
} from '../core/pomodoro';
import type { Task } from '../core/state';

/**
 * Propiedades del componente de barra lateral del temporizador Pomodoro.
 */
export interface PomodoroSidebarProps {
  engineState: PomodoroEngineState;
  formattedTime?: string;
  activeTask: Task | null;
  longBreakInterval?: number;
  liveAnnouncement: string;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkip: () => void;
  onSelectMode: (mode: PomodoroMode) => void;
  onClearActiveTask: () => void;
  onOpenSettings: () => void;
  children?: ReactNode;
}

interface ModeOption {
  mode: PomodoroMode;
  label: string;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  { mode: 'work', label: 'Enfoque' },
  { mode: 'shortBreak', label: 'Descanso corto' },
  { mode: 'longBreak', label: 'Descanso largo' }
];

const MODE_LABELS: Record<PomodoroMode, string> = {
  work: 'Enfoque',
  shortBreak: 'Descanso corto',
  longBreak: 'Descanso largo'
};

const STATUS_LABELS: Record<PomodoroRunStatus, string> = {
  idle: 'Listo',
  running: 'En curso',
  paused: 'En pausa'
};

const DIAL_CENTER = 112;
const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface DialTick {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  isMajor: boolean;
}

const DIAL_TICKS: readonly DialTick[] = Array.from({ length: 60 }, (_, index) => {
  const angle = (index / 60) * Math.PI * 2;
  const isMajor = index % 5 === 0;
  const outerR = 107;
  const innerR = isMajor ? 99 : 103;
  return {
    x1: (DIAL_CENTER + innerR * Math.cos(angle)).toFixed(2),
    y1: (DIAL_CENTER + innerR * Math.sin(angle)).toFixed(2),
    x2: (DIAL_CENTER + outerR * Math.cos(angle)).toFixed(2),
    y2: (DIAL_CENTER + outerR * Math.sin(angle)).toFixed(2),
    isMajor
  };
});

/**
 * Barra lateral del temporizador Pomodoro desacoplada mediante props.
 */
export function PomodoroSidebar({
  engineState,
  formattedTime,
  activeTask,
  longBreakInterval = 4,
  liveAnnouncement,
  onStart,
  onPause,
  onReset,
  onSkip,
  onSelectMode,
  onClearActiveTask,
  onOpenSettings,
  children
}: PomodoroSidebarProps) {
  const tabRefs = useRef<Partial<Record<PomodoroMode, HTMLButtonElement | null>>>({});

  const { mode, status, remainingSeconds, totalSeconds, completedWorkInCycle } = engineState;
  const displayTime = formattedTime ?? formatTime(remainingSeconds);
  const isRunning = status === 'running';

  const safeInterval = Math.max(1, Math.floor(longBreakInterval));
  const currentCycleStep = Math.max(
    1,
    Math.min(safeInterval, completedWorkInCycle + (mode === 'work' ? 1 : 0))
  );

  const remainingRatio =
    totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const progressPercent =
    totalSeconds > 0
      ? Math.min(
          100,
          Math.max(0, Math.round(((totalSeconds - remainingSeconds) / totalSeconds) * 100))
        )
      : 0;

  const strokeDashoffset = (RING_CIRCUMFERENCE * (1 - remainingRatio)).toFixed(2);
  const orbAngle = (1 - remainingRatio) * Math.PI * 2;
  const orbCx = (DIAL_CENTER + RING_RADIUS * Math.cos(orbAngle)).toFixed(2);
  const orbCy = (DIAL_CENTER + RING_RADIUS * Math.sin(orbAngle)).toFixed(2);

  function selectAndFocusMode(nextMode: PomodoroMode): void {
    onSelectMode(nextMode);
    // Preservar el foco en la pestaña seleccionada tras el cambio de modo
    tabRefs.current[nextMode]?.focus();
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number): void {
    let targetIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % MODE_OPTIONS.length;
    } else if (event.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + MODE_OPTIONS.length) % MODE_OPTIONS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = MODE_OPTIONS.length - 1;
    }

    if (targetIndex === null) return;
    const targetOption = MODE_OPTIONS[targetIndex];
    if (!targetOption) return;

    event.preventDefault();
    selectAndFocusMode(targetOption.mode);
  }

  return (
    <aside
      id="pomodoro-sidebar-root"
      className="pomodoro-sidebar"
      aria-label="Temporizador Pomodoro"
    >
      <section className="pomodoro-panel" aria-label="Temporizador Pomodoro y métricas diarias">
        <header className="pomodoro-header">
          <div className="pomodoro-title-row">
            <h2 className="pomodoro-title">Cronógrafo Pomodoro</h2>
            <div className="pomodoro-header-actions">
              <span className="pomodoro-cycle-badge">
                Ciclo {currentCycleStep} de {safeInterval}
              </span>
              <button
                type="button"
                className="pomodoro-settings-btn btn btn-secondary"
                onClick={onOpenSettings}
                aria-label="Abrir configuración"
              >
                Configuración
              </button>
            </div>
          </div>
        </header>

        <div className="pomodoro-modes" role="tablist" aria-label="Modo del temporizador">
          {MODE_OPTIONS.map((option, index) => {
            const isSelected = mode === option.mode;
            return (
              <button
                key={option.mode}
                ref={(element) => {
                  tabRefs.current[option.mode] = element;
                }}
                id={`pomodoro-tab-${option.mode}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="pomodoro-timer-panel"
                tabIndex={isSelected ? 0 : -1}
                className={`pomodoro-mode-btn${isSelected ? ' is-active' : ''}`}
                onClick={() => selectAndFocusMode(option.mode)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          id="pomodoro-timer-panel"
          role="tabpanel"
          aria-labelledby={`pomodoro-tab-${mode}`}
          className="pomodoro-timer-card"
          data-mode={mode}
          data-status={status}
        >
          <div className="pomodoro-ring-wrap">
            <div className="pomodoro-focus-halo" aria-hidden="true" />
            <svg
              className="pomodoro-ring"
              viewBox="0 0 224 224"
              width="224"
              height="224"
              aria-hidden="true"
            >
              <g className="pomodoro-dial-ticks">
                {DIAL_TICKS.map((tick, index) => (
                  <line
                    key={index}
                    className={`pomodoro-dial-tick${tick.isMajor ? ' is-major' : ''}`}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                  />
                ))}
              </g>
              <circle
                className="pomodoro-ring-track"
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={RING_RADIUS}
              />
              <circle
                className="pomodoro-ring-progress"
                cx={DIAL_CENTER}
                cy={DIAL_CENTER}
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
                strokeDashoffset={strokeDashoffset}
              />
              <circle className="pomodoro-ring-orb" cx={orbCx} cy={orbCy} r={4.5} />
            </svg>
            <div className="pomodoro-ring-center">
              <span className="pomodoro-mode-label">{MODE_LABELS[mode]}</span>
              <time
                className="pomodoro-time tabular-nums"
                dateTime={`PT${Math.max(0, Math.floor(remainingSeconds))}S`}
              >
                {displayTime}
              </time>
              <span className="pomodoro-status-text">{STATUS_LABELS[status]}</span>
            </div>
          </div>

          <div
            className="pomodoro-progress-track"
            role="progressbar"
            aria-label={`Progreso de ${MODE_LABELS[mode].toLowerCase()}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-valuetext={`${progressPercent}% completado, restan ${displayTime}`}
          >
            <div className="pomodoro-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          <div className="pomodoro-controls">
            <button
              type="button"
              className="pomodoro-btn pomodoro-btn-primary"
              onClick={isRunning ? onPause : onStart}
              aria-label={isRunning ? 'Pausar temporizador' : 'Iniciar temporizador'}
            >
              {isRunning ? 'Pausar' : 'Iniciar'}
            </button>
            <button
              type="button"
              className="pomodoro-btn pomodoro-btn-secondary"
              onClick={onReset}
              aria-label="Reiniciar temporizador"
            >
              Reiniciar
            </button>
            <button
              type="button"
              className="pomodoro-btn pomodoro-btn-ghost"
              onClick={onSkip}
              aria-label="Saltar al siguiente modo"
            >
              Saltar
            </button>
          </div>

          <p className="pomodoro-shortcuts">
            <kbd>Espacio</kbd>: iniciar/pausar · <kbd>R</kbd>: reiniciar
          </p>
        </div>

        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>

        <div className="pomodoro-active-task">
          {activeTask ? (
            <div className="pomodoro-active-card">
              <div className="pomodoro-active-meta">
                <span className="pomodoro-active-kicker">Tarea activa</span>
                <span className="pomodoro-active-count tabular-nums">
                  {activeTask.completedPomodoros} / {activeTask.estimatedPomodoros} ses.
                </span>
              </div>
              <div className="pomodoro-active-row">
                <p className="pomodoro-active-title">{activeTask.title}</p>
                <button
                  type="button"
                  className="pomodoro-clear-focus"
                  onClick={onClearActiveTask}
                  aria-label={`Desvincular tarea ${activeTask.title}`}
                >
                  Desvincular
                </button>
              </div>
            </div>
          ) : (
            <div className="pomodoro-active-empty">
              Ninguna tarea vinculada. Selecciona una desde el tablero.
            </div>
          )}
        </div>

        {children}
      </section>
    </aside>
  );
}

export default PomodoroSidebar;
