import { useMemo, useState } from 'react';
import type { PomodoroMode, PomodoroSession, Task, TodayStats } from '../core/state';

/**
 * Propiedades del componente de estadísticas diarias e historial de sesiones.
 */
export interface SessionHistoryProps {
  todayStats: TodayStats;
  pomodoroHistory: PomodoroSession[];
  tasks: Task[];
}

type HistoryFilter = 'today' | 'all';

const MODE_LABELS: Record<PomodoroMode, string> = {
  work: 'Enfoque',
  shortBreak: 'Descanso corto',
  longBreak: 'Descanso largo'
};

function sortSessionsNewestFirst(sessions: readonly PomodoroSession[]): PomodoroSession[] {
  return sessions
    .map((session, index) => ({
      session,
      index,
      timestamp: Date.parse(session.completedAt)
    }))
    .sort((a, b) => {
      const aValid = !Number.isNaN(a.timestamp);
      const bValid = !Number.isNaN(b.timestamp);
      if (aValid && bValid && b.timestamp !== a.timestamp) {
        return b.timestamp - a.timestamp;
      }
      // Preservar orden inverso de inserción cuando coincida la marca temporal
      return b.index - a.index;
    })
    .map((entry) => entry.session);
}

function formatSessionDateTime(isoString: string, dateKey: string, includeDate: boolean): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }

  const timeLabel = date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit'
  });

  if (!includeDate) {
    return timeLabel;
  }

  const dateLabel = date.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  return `${dateLabel} · ${timeLabel}`;
}

/**
 * Muestra estadísticas de productividad del día y el historial de sesiones Pomodoro.
 */
export function SessionHistory({ todayStats, pomodoroHistory, tasks }: SessionHistoryProps) {
  const [filter, setFilter] = useState<HistoryFilter>('today');

  const safeGoal = Math.max(1, todayStats.dailyGoal);
  const goalPercent = Math.min(100, Math.round((todayStats.completedPomodoros / safeGoal) * 100));

  const taskTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of tasks) {
      map.set(task.id, task.title);
    }
    return map;
  }, [tasks]);

  const todaySessions = useMemo(
    () => sortSessionsNewestFirst(todayStats.sessionsToday),
    [todayStats.sessionsToday]
  );

  const allSessions = useMemo(() => {
    const merged = new Map<string, PomodoroSession>();
    for (const session of pomodoroHistory) {
      merged.set(session.id, session);
    }
    for (const session of todayStats.sessionsToday) {
      merged.set(session.id, session);
    }
    return sortSessionsNewestFirst(Array.from(merged.values()));
  }, [pomodoroHistory, todayStats.sessionsToday]);

  const visibleSessions = filter === 'today' ? todaySessions : allSessions;

  return (
    <section
      className="session-history pomodoro-metrics"
      aria-label="Estadísticas del día e historial de sesiones"
    >
      <h3 className="pomodoro-section-title">Métricas de hoy</h3>

      <div className="pomodoro-stats-grid">
        <div className="pomodoro-stat-card">
          <span className="pomodoro-stat-value tabular-nums">{todayStats.completedPomodoros}</span>
          <span className="pomodoro-stat-label">Pomodoros</span>
        </div>
        <div className="pomodoro-stat-card">
          <span className="pomodoro-stat-value tabular-nums">{todayStats.focusMinutes}</span>
          <span className="pomodoro-stat-label">Min. enfoque</span>
        </div>
        <div className="pomodoro-stat-card">
          <span className="pomodoro-stat-value tabular-nums">{todayStats.tasksDoneToday}</span>
          <span className="pomodoro-stat-label">Tareas hechas</span>
        </div>
      </div>

      <div className="pomodoro-goal-wrap">
        <div className="pomodoro-goal-header">
          <span>Meta diaria</span>
          <span className="tabular-nums">
            {todayStats.completedPomodoros} / {safeGoal} ({goalPercent}%)
          </span>
        </div>
        <div
          className="pomodoro-goal-track"
          role="progressbar"
          aria-label="Progreso hacia la meta diaria"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={goalPercent}
          aria-valuetext={`${todayStats.completedPomodoros} de ${safeGoal} pomodoros completados`}
        >
          <div className="pomodoro-goal-fill" style={{ width: `${goalPercent}%` }} />
        </div>
      </div>

      <div className="pomodoro-sessions-wrap">
        <div className="session-history-header">
          <h4 className="pomodoro-subtitle">Historial de sesiones</h4>
          <div
            className="session-history-filters"
            role="group"
            aria-label="Filtrar historial de sesiones"
          >
            <button
              type="button"
              className={`session-history-filter-btn${filter === 'today' ? ' is-active' : ''}`}
              aria-pressed={filter === 'today'}
              onClick={() => setFilter('today')}
            >
              Hoy
            </button>
            <button
              type="button"
              className={`session-history-filter-btn${filter === 'all' ? ' is-active' : ''}`}
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              Todas
            </button>
          </div>
        </div>

        <ul className="pomodoro-session-list">
          {visibleSessions.length === 0 ? (
            <li className="pomodoro-session-empty">
              {filter === 'today'
                ? 'Aún no hay sesiones completadas hoy.'
                : 'Aún no hay sesiones registradas.'}
            </li>
          ) : (
            visibleSessions.map((session) => {
              const taskTitle = session.taskId
                ? (taskTitleById.get(session.taskId) ?? 'Sin tarea vinculada')
                : 'Sin tarea vinculada';
              const dateTimeLabel = formatSessionDateTime(
                session.completedAt,
                session.dateKey,
                filter === 'all'
              );
              return (
                <li key={session.id} className="pomodoro-session-item">
                  <span className="pomodoro-session-badge" data-mode={session.mode}>
                    {MODE_LABELS[session.mode]}
                  </span>
                  <span className="pomodoro-session-task" title={taskTitle}>
                    {taskTitle}
                  </span>
                  <span className="pomodoro-session-meta tabular-nums">
                    {session.durationMinutes} min · {dateTimeLabel}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </section>
  );
}

export default SessionHistory;
