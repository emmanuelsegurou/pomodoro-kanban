import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import type { Task, TaskPriority, TaskStatus } from '../core/state';

export interface TaskFormValues {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimatedPomodoros: number;
}

export interface TaskModalProps {
  isOpen: boolean;
  task: Task | null;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onSubmit: (values: TaskFormValues, editingTaskId: string | null) => void;
  onDelete?: (taskId: string) => void;
}

interface TaskModalFormProps {
  task: Task | null;
  defaultStatus: TaskStatus;
  onClose: () => void;
  onSubmit: (values: TaskFormValues, editingTaskId: string | null) => void;
  onDelete?: (taskId: string) => void;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('hidden') && el.offsetParent !== null
  );
}

function TaskModalForm({ task, defaultStatus, onClose, onSubmit, onDelete }: TaskModalFormProps) {
  const titleId = useId();
  const titleInputId = useId();
  const titleErrorId = useId();
  const descInputId = useId();
  const priorityInputId = useId();
  const statusInputId = useId();
  const pomodorosInputId = useId();
  const pomodorosErrorId = useId();

  const [title, setTitle] = useState<string>(task ? task.title : '');
  const [description, setDescription] = useState<string>(task ? task.description : '');
  const [priority, setPriority] = useState<TaskPriority>(task ? task.priority : 'medium');
  const [status, setStatus] = useState<TaskStatus>(task ? task.status : defaultStatus);
  const [estimatedInput, setEstimatedInput] = useState<string>(
    task ? String(task.estimatedPomodoros) : '1'
  );
  const [titleError, setTitleError] = useState<string>('');
  const [pomodorosError, setPomodorosError] = useState<string>('');

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const pomodorosInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Capturar el elemento disparador al abrir, enfocar el título y devolver foco al cerrar.
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    titleInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!first || !last) return;

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const parsedPomodoros = Number(estimatedInput.trim());
    const isPomodorosValid =
      estimatedInput.trim() !== '' &&
      Number.isFinite(parsedPomodoros) &&
      Number.isInteger(parsedPomodoros) &&
      parsedPomodoros >= 1;

    const nextTitleError = trimmedTitle ? '' : 'El título de la tarea es obligatorio.';
    const nextPomodorosError = isPomodorosValid
      ? ''
      : 'Los pomodoros estimados deben ser un número entero mayor o igual a 1.';

    setTitleError(nextTitleError);
    setPomodorosError(nextPomodorosError);

    if (nextTitleError) {
      titleInputRef.current?.focus();
      return;
    }

    if (nextPomodorosError) {
      pomodorosInputRef.current?.focus();
      return;
    }

    onSubmit(
      {
        title: trimmedTitle,
        description: description.trim(),
        priority,
        status,
        estimatedPomodoros: parsedPomodoros
      },
      task ? task.id : null
    );
  };

  return (
    <div className="modal-backdrop is-open" onMouseDown={handleBackdropMouseDown}>
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">
            {task ? 'Editar tarea' : 'Nueva tarea'}
          </h2>
          <button type="button" className="btn-icon" aria-label="Cerrar modal" onClick={onClose}>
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
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form className="task-form" noValidate onSubmit={handleFormSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor={titleInputId}>
              Título *
            </label>
            <input
              ref={titleInputRef}
              type="text"
              id={titleInputId}
              name="title"
              className="form-control"
              required
              maxLength={140}
              placeholder="Ej. Implementar autenticación"
              value={title}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? titleErrorId : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                if (titleError && event.target.value.trim()) {
                  setTitleError('');
                }
              }}
            />
            {titleError ? (
              <p id={titleErrorId} className="form-error" role="alert">
                {titleError}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor={descInputId}>
              Descripción
            </label>
            <textarea
              id={descInputId}
              name="description"
              className="form-control"
              rows={3}
              placeholder="Detalles opcionales de la tarea..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label className="form-label" htmlFor={priorityInputId}>
                Prioridad
              </label>
              <select
                id={priorityInputId}
                name="priority"
                className="form-control"
                value={priority}
                onChange={(event) => setPriority(event.target.value as TaskPriority)}
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor={statusInputId}>
                Columna
              </label>
              <select
                id={statusInputId}
                name="status"
                className="form-control"
                value={status}
                onChange={(event) => setStatus(event.target.value as TaskStatus)}
              >
                <option value="todo">Por hacer</option>
                <option value="in-progress">En progreso</option>
                <option value="done">Hecho</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor={pomodorosInputId}>
                Pomodoros est.
              </label>
              <input
                ref={pomodorosInputRef}
                type="number"
                id={pomodorosInputId}
                name="estimatedPomodoros"
                className="form-control"
                min={1}
                max={99}
                step={1}
                value={estimatedInput}
                aria-invalid={Boolean(pomodorosError)}
                aria-describedby={pomodorosError ? pomodorosErrorId : undefined}
                onChange={(event) => {
                  const nextVal = event.target.value;
                  setEstimatedInput(nextVal);
                  const num = Number(nextVal.trim());
                  if (
                    pomodorosError &&
                    nextVal.trim() !== '' &&
                    Number.isInteger(num) &&
                    num >= 1
                  ) {
                    setPomodorosError('');
                  }
                }}
              />
            </div>
          </div>

          {pomodorosError ? (
            <p id={pomodorosErrorId} className="form-error" role="alert">
              {pomodorosError}
            </p>
          ) : null}

          <div className="modal-footer">
            {task && onDelete ? (
              <button type="button" className="btn btn-danger" onClick={() => onDelete(task.id)}>
                Eliminar
              </button>
            ) : null}
            <div className="modal-footer-right">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Guardar tarea
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Diálogo modal accesible para crear o editar una tarea Kanban.
 */
export function TaskModal({
  isOpen,
  task,
  defaultStatus = 'todo',
  onClose,
  onSubmit,
  onDelete
}: TaskModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <TaskModalForm
      key={task ? task.id : `new-${defaultStatus}`}
      task={task}
      defaultStatus={defaultStatus}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}

export default TaskModal;
