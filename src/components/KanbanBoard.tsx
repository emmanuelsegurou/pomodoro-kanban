import { useMemo, useState, type DragEvent } from 'react';
import type { Task, TaskPriority, TaskStatus, ThemeMode, TodayStats } from '../core/state';
import { TaskCard } from './TaskCard';

interface KanbanColumnDefinition {
  status: TaskStatus;
  title: string;
}

const COLUMNS: readonly KanbanColumnDefinition[] = [
  { status: 'todo', title: 'Por hacer' },
  { status: 'in-progress', title: 'En progreso' },
  { status: 'done', title: 'Hecho' }
];

interface DragOverIndicator {
  status: TaskStatus;
  targetCardId: string | null;
  position: 'before' | 'after' | null;
}

export interface KanbanBoardProps {
  tasks: readonly Task[];
  activeTaskId: string | null;
  todayStats: TodayStats;
  theme: ThemeMode;
  onNewTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTask: (taskId: string, targetStatus: TaskStatus, targetOrder?: number) => void;
  onToggleActiveTask: (taskId: string) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

/**
 * Calcula la posición de inserción y la tarjeta de referencia para el indicador visual de drop.
 */
function computeDropTarget(
  columnBody: HTMLElement,
  clientY: number,
  activeDraggedId: string | null,
  allTasksInColumn: readonly Task[]
): {
  targetOrder: number;
  targetCardId: string | null;
  position: 'before' | 'after' | null;
} {
  const cards = Array.from(columnBody.querySelectorAll<HTMLElement>('.task-card')).filter(
    (card) => card.dataset.taskId !== activeDraggedId
  );

  let insertIndex = cards.length;
  let targetCardId: string | null = null;
  let position: 'before' | 'after' | null = null;

  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    if (!card) continue;
    const rect = card.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    if (clientY < midpoint) {
      insertIndex = i;
      targetCardId = card.dataset.taskId ?? null;
      position = 'before';
      break;
    }
  }

  if (!targetCardId && cards.length > 0) {
    const lastCard = cards[cards.length - 1];
    if (lastCard) {
      targetCardId = lastCard.dataset.taskId ?? null;
      position = 'after';
    }
  }

  // Traducir el índice visible al orden real en la columna completa cuando hay filtros activos.
  const withoutDragged = allTasksInColumn.filter((t) => t.id !== activeDraggedId);
  let targetOrder = withoutDragged.length;

  if (insertIndex < cards.length) {
    const refCard = cards[insertIndex];
    const refId = refCard?.dataset.taskId;
    const realIndex = withoutDragged.findIndex((t) => t.id === refId);
    targetOrder = realIndex >= 0 ? realIndex : withoutDragged.length;
  }

  return { targetOrder, targetCardId, position };
}

/**
 * Tablero Kanban interactivo con 3 columnas, métricas diarias, filtros, drag & drop y controles por teclado.
 */
export function KanbanBoard({
  tasks,
  activeTaskId,
  todayStats,
  theme,
  onNewTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onToggleActiveTask,
  onToggleTheme,
  onOpenSettings
}: KanbanBoardProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverState, setDragOverState] = useState<DragOverIndicator | null>(null);

  const isLightTheme = theme === 'light';
  const hasFilters = Boolean(searchQuery.trim() || priorityFilter);

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      todo: [],
      'in-progress': [],
      done: []
    };

    for (const task of tasks) {
      grouped[task.status].push(task);
    }

    for (const col of COLUMNS) {
      grouped[col.status].sort((a, b) => a.order - b.order);
    }

    return grouped;
  }, [tasks]);

  const filteredTasksByStatus = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered: Record<TaskStatus, Task[]> = {
      todo: [],
      'in-progress': [],
      done: []
    };

    for (const col of COLUMNS) {
      filtered[col.status] = tasksByStatus[col.status].filter((task) => {
        if (priorityFilter && task.priority !== priorityFilter) {
          return false;
        }
        if (normalizedQuery) {
          const matchesTitle = task.title.toLowerCase().includes(normalizedQuery);
          const matchesDescription = task.description.toLowerCase().includes(normalizedQuery);
          if (!matchesTitle && !matchesDescription) {
            return false;
          }
        }
        return true;
      });
    }

    return filtered;
  }, [tasksByStatus, searchQuery, priorityFilter]);

  const handleCardDragStart = (taskId: string): void => {
    setDraggedTaskId(taskId);
  };

  const handleCardDragEnd = (): void => {
    setDraggedTaskId(null);
    setDragOverState(null);
  };

  const handleColumnDragOver = (status: TaskStatus, event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const activeId = draggedTaskId || event.dataTransfer?.getData('text/plain') || null;
    const { targetCardId, position } = computeDropTarget(
      event.currentTarget,
      event.clientY,
      activeId,
      tasksByStatus[status]
    );
    setDragOverState({ status, targetCardId, position });
  };

  const handleColumnDragLeave = (status: TaskStatus, event: DragEvent<HTMLDivElement>): void => {
    const related = event.relatedTarget;
    if (related instanceof Node && event.currentTarget.contains(related)) {
      return;
    }
    setDragOverState((prev) => (prev?.status === status ? null : prev));
  };

  const handleColumnDrop = (status: TaskStatus, event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    const taskId = draggedTaskId || event.dataTransfer?.getData('text/plain') || '';
    if (!taskId) {
      setDragOverState(null);
      return;
    }

    const { targetOrder } = computeDropTarget(
      event.currentTarget,
      event.clientY,
      taskId,
      tasksByStatus[status]
    );

    setDragOverState(null);
    setDraggedTaskId(null);
    onMoveTask(taskId, status, targetOrder);
  };

  const handleMoveWithinColumn = (task: Task, direction: 'up' | 'down'): void => {
    const visibleColumn = filteredTasksByStatus[task.status];
    const visibleIndex = visibleColumn.findIndex((t) => t.id === task.id);
    if (visibleIndex === -1) return;

    const neighborIndex = direction === 'up' ? visibleIndex - 1 : visibleIndex + 1;
    const neighbor = visibleColumn[neighborIndex];
    if (!neighbor) return;

    const fullWithoutSelf = tasksByStatus[task.status].filter((t) => t.id !== task.id);
    const neighborFullIndex = fullWithoutSelf.findIndex((t) => t.id === neighbor.id);
    if (neighborFullIndex === -1) return;

    const targetOrder = direction === 'up' ? neighborFullIndex : neighborFullIndex + 1;
    onMoveTask(task.id, task.status, targetOrder);
  };

  const handleMoveAcrossColumn = (task: Task, direction: 'left' | 'right'): void => {
    const currentIndex = COLUMNS.findIndex((col) => col.status === task.status);
    if (currentIndex === -1) return;
    const targetColumn = COLUMNS[direction === 'left' ? currentIndex - 1 : currentIndex + 1];
    if (!targetColumn) return;

    onMoveTask(task.id, targetColumn.status);
  };

  return (
    <main id="kanban-app" className="kanban-app" aria-label="Tablero Kanban">
      <header className="kanban-header">
        <div className="kanban-brand">
          <h1 className="kanban-title">Tablero Kanban + Pomodoro</h1>
          <p className="kanban-subtitle">Organiza tus tareas y enfócate en bloques de tiempo</p>
          <div className="kanban-metrics" aria-label="Métricas rápidas del día">
            <span className="kanban-metric-pill">
              Pomodoros hoy:{' '}
              <strong>
                {todayStats.completedPomodoros}/{todayStats.dailyGoal}
              </strong>
            </span>
            <span className="kanban-metric-pill">
              Enfoque: <strong>{todayStats.focusMinutes} min</strong>
            </span>
          </div>
        </div>

        <div className="kanban-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            id="theme-toggle-btn"
            aria-pressed={isLightTheme}
            aria-label={isLightTheme ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'}
            onClick={onToggleTheme}
          >
            {isLightTheme ? (
              <svg
                className="icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            ) : (
              <svg
                className="icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            )}
            <span>{isLightTheme ? 'Tema oscuro' : 'Tema claro'}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            id="settings-open-btn"
            aria-label="Abrir ajustes"
            onClick={onOpenSettings}
          >
            <svg
              className="icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Ajustes</span>
          </button>

          <button type="button" className="btn btn-primary" id="new-task-btn" onClick={onNewTask}>
            <svg
              className="icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </svg>
            <span>Nueva tarea</span>
          </button>
        </div>
      </header>

      <section className="kanban-toolbar" aria-label="Filtros de tareas">
        <div className="search-field">
          <svg
            className="icon search-field-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            id="kanban-search"
            className="search-input"
            placeholder="Buscar tareas por título o descripción..."
            aria-label="Buscar tareas"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label" htmlFor="kanban-priority-filter">
            Prioridad:
          </label>
          <select
            id="kanban-priority-filter"
            className="filter-select"
            aria-label="Filtrar por prioridad"
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value as TaskPriority | '')}
          >
            <option value="">Todas</option>
            <option value="high">Alta</option>
            <option value="medium">Media</option>
            <option value="low">Baja</option>
          </select>
        </div>
      </section>

      <section
        id="kanban-board"
        className="kanban-board kanban-columns"
        aria-label="Columnas Kanban"
      >
        {COLUMNS.map((col, colIndex) => {
          const colTasks = filteredTasksByStatus[col.status];
          const isColumnDragOver = dragOverState?.status === col.status;

          return (
            <section
              key={col.status}
              className="kanban-column"
              data-status={col.status}
              aria-label={`Columna ${col.title}`}
            >
              <header className="kanban-column-header">
                <div className="kanban-column-title-wrap">
                  <span className={`column-dot column-dot--${col.status}`} aria-hidden="true" />
                  <h2 className="kanban-column-title">{col.title}</h2>
                </div>
                <span
                  className="kanban-column-count"
                  aria-label={`Cantidad de tareas en ${col.title}: ${colTasks.length}`}
                >
                  {colTasks.length}
                </span>
              </header>

              <div
                className={`kanban-column-body${isColumnDragOver ? ' is-drag-over' : ''}`}
                data-status={col.status}
                onDragOver={(event) => handleColumnDragOver(col.status, event)}
                onDragLeave={(event) => handleColumnDragLeave(col.status, event)}
                onDrop={(event) => handleColumnDrop(col.status, event)}
              >
                {colTasks.length === 0 ? (
                  <div className="kanban-empty">
                    {hasFilters
                      ? 'No hay tareas que coincidan con los filtros.'
                      : 'Sin tareas aquí. Arrastra una tarjeta o crea una nueva.'}
                  </div>
                ) : (
                  colTasks.map((task, taskIndex) => {
                    const dropIndicator =
                      isColumnDragOver && dragOverState?.targetCardId === task.id
                        ? dragOverState.position
                        : null;

                    return (
                      <TaskCard
                        key={task.id}
                        task={task}
                        isActive={task.id === activeTaskId}
                        canMoveLeft={colIndex > 0}
                        canMoveRight={colIndex < COLUMNS.length - 1}
                        canMoveUp={taskIndex > 0}
                        canMoveDown={taskIndex < colTasks.length - 1}
                        isDragging={draggedTaskId === task.id}
                        dropIndicator={dropIndicator}
                        onToggleActive={onToggleActiveTask}
                        onEdit={onEditTask}
                        onDelete={onDeleteTask}
                        onMoveLeft={() => handleMoveAcrossColumn(task, 'left')}
                        onMoveRight={() => handleMoveAcrossColumn(task, 'right')}
                        onMoveUp={() => handleMoveWithinColumn(task, 'up')}
                        onMoveDown={() => handleMoveWithinColumn(task, 'down')}
                        onDragStart={handleCardDragStart}
                        onDragEnd={handleCardDragEnd}
                      />
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </section>
    </main>
  );
}

export default KanbanBoard;
