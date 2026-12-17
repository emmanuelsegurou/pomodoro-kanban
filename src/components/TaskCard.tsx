import type { DragEvent } from 'react';
import type { Task, TaskPriority } from '../core/state';

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta'
};

export interface TaskCardProps {
  task: Task;
  isActive: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  isDragging?: boolean;
  dropIndicator?: 'before' | 'after' | null;
  onToggleActive: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onMoveLeft: (taskId: string) => void;
  onMoveRight: (taskId: string) => void;
  onMoveUp: (taskId: string) => void;
  onMoveDown: (taskId: string) => void;
  onDragStart?: (taskId: string, event: DragEvent<HTMLElement>) => void;
  onDragEnd?: (event: DragEvent<HTMLElement>) => void;
}

/**
 * Tarjeta accesible de tarea Kanban con soporte drag & drop, vinculación al Pomodoro y controles de teclado.
 */
export function TaskCard({
  task,
  isActive,
  canMoveLeft,
  canMoveRight,
  canMoveUp,
  canMoveDown,
  isDragging = false,
  dropIndicator = null,
  onToggleActive,
  onEdit,
  onDelete,
  onMoveLeft,
  onMoveRight,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragEnd
}: TaskCardProps) {
  const cardClasses = [
    'task-card',
    isActive ? 'is-active-focus' : '',
    isDragging ? 'is-dragging' : '',
    dropIndicator === 'before' ? 'is-drop-before' : '',
    dropIndicator === 'after' ? 'is-drop-after' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const handleDragStart = (event: DragEvent<HTMLElement>): void => {
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', task.id);
    }
    onDragStart?.(task.id, event);
  };

  return (
    <article
      className={cardClasses}
      draggable
      data-task-id={task.id}
      data-status={task.status}
      data-priority={task.priority}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="task-card-top">
        <div className="task-badges">
          <span className={`priority-badge priority-badge--${task.priority}`}>
            {PRIORITY_LABELS[task.priority]}
          </span>
          {isActive ? <span className="focus-badge">En foco</span> : null}
        </div>
        <span
          className="pomodoro-counter"
          aria-label={`Progreso de pomodoros: ${task.completedPomodoros} de ${task.estimatedPomodoros}`}
          title="Pomodoros completados / estimados"
        >
          <svg
            className="icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" />
            <path d="M9 2h6" />
          </svg>
          <span>
            {task.completedPomodoros}/{task.estimatedPomodoros}
          </span>
        </span>
      </div>

      <h3 className="task-card-title">{task.title}</h3>
      {task.description ? <p className="task-card-desc">{task.description}</p> : null}

      <div className="task-card-actions">
        <div
          className="task-move-group"
          role="group"
          aria-label={`Mover o reordenar ${task.title}`}
        >
          <button
            type="button"
            className="btn-icon"
            data-action="move-left"
            aria-label={`Mover "${task.title}" a la columna anterior`}
            title="Mover a columna anterior"
            disabled={!canMoveLeft}
            onClick={() => onMoveLeft(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <button
            type="button"
            className="btn-icon"
            data-action="move-right"
            aria-label={`Mover "${task.title}" a la columna siguiente`}
            title="Mover a columna siguiente"
            disabled={!canMoveRight}
            onClick={() => onMoveRight(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>

          <button
            type="button"
            className="btn-icon"
            data-action="move-up"
            aria-label={`Subir "${task.title}" en la columna`}
            title="Subir en la columna"
            disabled={!canMoveUp}
            onClick={() => onMoveUp(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>

          <button
            type="button"
            className="btn-icon"
            data-action="move-down"
            aria-label={`Bajar "${task.title}" en la columna`}
            title="Bajar en la columna"
            disabled={!canMoveDown}
            onClick={() => onMoveDown(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>

        <div className="task-manage-group">
          <button
            type="button"
            className={`btn-icon btn-focus-toggle${isActive ? ' is-active' : ''}`}
            data-action="toggle-focus"
            aria-pressed={isActive}
            aria-label={
              isActive
                ? `Desvincular "${task.title}" del Pomodoro`
                : `Vincular "${task.title}" al Pomodoro`
            }
            title={isActive ? 'Desvincular del Pomodoro' : 'Vincular al Pomodoro'}
            onClick={() => onToggleActive(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.5" />
              <path d="M12 2v3" />
              <path d="M12 19v3" />
              <path d="M2 12h3" />
              <path d="M19 12h3" />
            </svg>
          </button>

          <button
            type="button"
            className="btn-icon"
            data-action="edit-task"
            aria-label={`Editar tarea "${task.title}"`}
            title="Editar tarea"
            onClick={() => onEdit(task)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              <path d="m15 5 4 4" />
            </svg>
          </button>

          <button
            type="button"
            className="btn-icon btn-delete-card"
            data-action="delete-task"
            aria-label={`Eliminar tarea "${task.title}"`}
            title="Eliminar tarea"
            onClick={() => onDelete(task.id)}
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export default TaskCard;
