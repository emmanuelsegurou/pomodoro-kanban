import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KanbanBoard } from './components/KanbanBoard';
import { PomodoroSidebar } from './components/PomodoroSidebar';
import { SessionHistory } from './components/SessionHistory';
import { SettingsModal, type NotificationPermissionStatus } from './components/SettingsModal';
import { TaskModal, type TaskFormValues } from './components/TaskModal';
import { ToastContainer, type ToastMessage, type ToastType } from './components/ToastContainer';
import { getNotificationPermission, requestNotificationPermission } from './core/notifications';
import type { Settings, Task, TaskStatus } from './core/state';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import {
  usePomodoro,
  type PomodoroCompletionEvent,
  type PomodoroFeedback
} from './hooks/usePomodoro';
import { useStore } from './hooks/useStore';

const TOAST_AUTO_DISMISS_MS = 4500;
const MAX_VISIBLE_TOASTS = 4;

/**
 * Componente raíz que integra el tablero Kanban, el temporizador Pomodoro,
 * los modales accesibles, las notificaciones toast y los atajos de teclado.
 */
export function App() {
  const {
    state,
    todayStats,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
    setActiveTaskId,
    recordPomodoroSession,
    updateSettings
  } = useStore();

  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionStatus>(() => getNotificationPermission());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastCounterRef = useRef<number>(0);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof globalThis.setTimeout>>>(new Map());

  // Sincronizar el atributo data-theme con la preferencia almacenada o detectada en state.ts
  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme;
  }, [state.settings.theme]);

  // Limpiar temporizadores de toasts pendientes al desmontar la aplicación
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        globalThis.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string): void => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer !== undefined) {
      globalThis.clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info'): void => {
    const trimmed = message.trim();
    if (!trimmed) return;

    toastCounterRef.current += 1;
    const id = `toast-${Date.now()}-${toastCounterRef.current}`;

    setToasts((prev) => {
      const next = [...prev, { id, message: trimmed, type }];
      if (next.length > MAX_VISIBLE_TOASTS) {
        const overflow = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
        for (const item of overflow) {
          const timerId = toastTimersRef.current.get(item.id);
          if (timerId !== undefined) {
            globalThis.clearTimeout(timerId);
            toastTimersRef.current.delete(item.id);
          }
        }
        return next.slice(next.length - MAX_VISIBLE_TOASTS);
      }
      return next;
    });

    const timerId = globalThis.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, TOAST_AUTO_DISMISS_MS);

    toastTimersRef.current.set(id, timerId);
  }, []);

  const handleSessionComplete = useCallback(
    (event: PomodoroCompletionEvent): void => {
      recordPomodoroSession({
        taskId: event.taskId,
        mode: event.mode,
        durationMinutes: event.durationMinutes
      });
    },
    [recordPomodoroSession]
  );

  const handlePomodoroFeedback = useCallback(
    (feedback: PomodoroFeedback): void => {
      showToast(feedback.message, feedback.type);
    },
    [showToast]
  );

  const { engineState, formattedTime, start, pause, reset, skip, setMode, liveAnnouncement } =
    usePomodoro({
      settings: state.settings,
      activeTaskId: state.activeTaskId,
      onSessionComplete: handleSessionComplete,
      onFeedback: handlePomodoroFeedback
    });

  const handleToggleRun = useCallback((): void => {
    if (engineState.status === 'running') {
      pause();
    } else {
      start();
    }
  }, [engineState.status, pause, start]);

  const handleShortcutReset = useCallback((): void => {
    reset();
  }, [reset]);

  useKeyboardShortcuts({
    enabled: !isTaskModalOpen && !isSettingsModalOpen,
    onToggleRun: handleToggleRun,
    onReset: handleShortcutReset
  });

  const activeTask = useMemo(
    () => state.tasks.find((task) => task.id === state.activeTaskId) ?? null,
    [state.tasks, state.activeTaskId]
  );

  const handleOpenNewTask = useCallback((): void => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  }, []);

  const handleOpenEditTask = useCallback((task: Task): void => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  }, []);

  const handleCloseTaskModal = useCallback((): void => {
    setIsTaskModalOpen(false);
    setEditingTask(null);
  }, []);

  const handleTaskSubmit = useCallback(
    (values: TaskFormValues, editingTaskId: string | null): void => {
      if (editingTaskId) {
        const updated = updateTask(editingTaskId, values);
        if (updated) {
          showToast('Tarea actualizada.', 'success');
        }
      } else {
        createTask(values);
        showToast('Tarea creada.', 'success');
      }
      setIsTaskModalOpen(false);
      setEditingTask(null);
    },
    [createTask, updateTask, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string): void => {
      const deleted = deleteTask(taskId);
      if (deleted) {
        showToast('Tarea eliminada.', 'info');
      }
      if (isTaskModalOpen && editingTask?.id === taskId) {
        setIsTaskModalOpen(false);
        setEditingTask(null);
      }
    },
    [deleteTask, editingTask, isTaskModalOpen, showToast]
  );

  const handleMoveTask = useCallback(
    (taskId: string, targetStatus: TaskStatus, targetOrder?: number): void => {
      moveTask(taskId, targetStatus, targetOrder);
    },
    [moveTask]
  );

  const handleToggleActiveTask = useCallback(
    (taskId: string): void => {
      if (state.activeTaskId === taskId) {
        setActiveTaskId(null);
        showToast('Tarea desvinculada del Pomodoro.', 'info');
        return;
      }

      const targetTask = state.tasks.find((task) => task.id === taskId);
      setActiveTaskId(taskId);
      showToast(
        targetTask ? `Tarea activa: "${targetTask.title}".` : 'Tarea vinculada al Pomodoro.',
        'info'
      );
    },
    [setActiveTaskId, showToast, state.activeTaskId, state.tasks]
  );

  const handleClearActiveTask = useCallback((): void => {
    if (state.activeTaskId !== null) {
      setActiveTaskId(null);
      showToast('Tarea desvinculada del Pomodoro.', 'info');
    }
  }, [setActiveTaskId, showToast, state.activeTaskId]);

  const handleToggleTheme = useCallback((): void => {
    const nextTheme = state.settings.theme === 'light' ? 'dark' : 'light';
    updateSettings({ theme: nextTheme });
  }, [state.settings.theme, updateSettings]);

  const handleOpenSettings = useCallback((): void => {
    setNotificationPermission(getNotificationPermission());
    setIsSettingsModalOpen(true);
  }, []);

  const handleCloseSettings = useCallback((): void => {
    setIsSettingsModalOpen(false);
  }, []);

  const handleSaveSettings = useCallback(
    (nextSettings: Partial<Settings>): void => {
      updateSettings(nextSettings);
      showToast('Configuración guardada.', 'success');
    },
    [showToast, updateSettings]
  );

  const handleRequestNotificationPermission =
    useCallback(async (): Promise<NotificationPermissionStatus> => {
      const nextPermission = await requestNotificationPermission();
      setNotificationPermission(nextPermission);

      if (nextPermission === 'granted') {
        showToast('Notificaciones del navegador habilitadas.', 'success');
      } else if (nextPermission === 'denied') {
        showToast(
          'Permiso de notificaciones denegado. Se usarán avisos visuales en la aplicación.',
          'warning'
        );
      } else if (nextPermission === 'unsupported') {
        showToast(
          'Tu navegador no admite notificaciones del sistema; se usarán avisos visuales.',
          'info'
        );
      }

      return nextPermission;
    }, [showToast]);

  return (
    <>
      <div className="app-shell">
        <KanbanBoard
          tasks={state.tasks}
          activeTaskId={state.activeTaskId}
          todayStats={todayStats}
          theme={state.settings.theme}
          onNewTask={handleOpenNewTask}
          onEditTask={handleOpenEditTask}
          onDeleteTask={handleDeleteTask}
          onMoveTask={handleMoveTask}
          onToggleActiveTask={handleToggleActiveTask}
          onToggleTheme={handleToggleTheme}
          onOpenSettings={handleOpenSettings}
        />

        <PomodoroSidebar
          engineState={engineState}
          formattedTime={formattedTime}
          activeTask={activeTask}
          longBreakInterval={state.settings.longBreakInterval}
          liveAnnouncement={liveAnnouncement}
          onStart={start}
          onPause={pause}
          onReset={reset}
          onSkip={skip}
          onSelectMode={setMode}
          onClearActiveTask={handleClearActiveTask}
          onOpenSettings={handleOpenSettings}
        >
          <SessionHistory
            todayStats={todayStats}
            pomodoroHistory={state.pomodoroHistory}
            tasks={state.tasks}
          />
        </PomodoroSidebar>
      </div>

      <TaskModal
        isOpen={isTaskModalOpen}
        task={editingTask}
        onClose={handleCloseTaskModal}
        onSubmit={handleTaskSubmit}
        onDelete={handleDeleteTask}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        settings={state.settings}
        notificationPermission={notificationPermission}
        onSave={handleSaveSettings}
        onClose={handleCloseSettings}
        onRequestNotificationPermission={handleRequestNotificationPermission}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
