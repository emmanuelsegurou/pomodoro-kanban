import { useMemo, useSyncExternalStore } from 'react';
import {
  store,
  type AppState,
  type CreateTaskInput,
  type KanbanPomodoroStore,
  type PomodoroSession,
  type RecordSessionInput,
  type ResetStateOptions,
  type SessionFilter,
  type Settings,
  type Task,
  type TaskFilter,
  type TaskStatus,
  type TodayStats,
  type UpdateTaskPatch
} from '../core/state';

export interface UseStoreResult {
  state: AppState;
  todayStats: TodayStats;
  getTasks: (filter?: TaskFilter) => Task[];
  getTaskById: (id: string) => Task | null;
  createTask: (input: CreateTaskInput) => Task;
  updateTask: (id: string, patch: UpdateTaskPatch) => Task | null;
  moveTask: (id: string, targetStatus: TaskStatus, targetOrder?: number) => Task | null;
  deleteTask: (id: string) => boolean;
  getActiveTaskId: () => string | null;
  setActiveTaskId: (id?: string | null) => string | null;
  recordPomodoroSession: (input?: RecordSessionInput) => PomodoroSession;
  getPomodoroHistory: (filter?: SessionFilter) => PomodoroSession[];
  getTodayStats: (dateKey?: string) => TodayStats;
  getSettings: () => Settings;
  updateSettings: (patch: Partial<Settings>) => Settings;
  resetState: (options?: ResetStateOptions) => AppState;
}

interface StoreSubscription {
  subscribe: (onStoreChange: () => void) => () => void;
  getSnapshot: () => AppState;
}

/**
 * Crea un adaptador de suscripción con snapshot cacheado para `useSyncExternalStore`.
 */
function createStoreSubscription(targetStore: KanbanPomodoroStore): StoreSubscription {
  let cachedSnapshot: AppState = targetStore.getState();

  return {
    getSnapshot: (): AppState => cachedSnapshot,
    subscribe: (onStoreChange: () => void): (() => void) =>
      targetStore.subscribe((nextState) => {
        cachedSnapshot = nextState;
        onStoreChange();
      })
  };
}

/**
 * Suscribe un componente React al store Kanban/Pomodoro con snapshot referencialmente estable.
 */
export function useStore(targetStore: KanbanPomodoroStore = store): UseStoreResult {
  // Reiniciar el snapshot cacheado cuando cambie la instancia del store y actualizarlo solo en subscribe().
  const storeSubscription = useMemo(() => createStoreSubscription(targetStore), [targetStore]);

  const state = useSyncExternalStore(
    storeSubscription.subscribe,
    storeSubscription.getSnapshot,
    storeSubscription.getSnapshot
  );

  // Recalcular métricas del día únicamente cuando cambie el estado observado o la instancia del store.
  const todayStats = useMemo<TodayStats>(() => {
    void state;
    return targetStore.getTodayStats();
  }, [targetStore, state]);

  const actions = useMemo(
    () => ({
      getTasks: (filter?: TaskFilter): Task[] => targetStore.getTasks(filter),
      getTaskById: (id: string): Task | null => targetStore.getTaskById(id),
      createTask: (input: CreateTaskInput): Task => targetStore.createTask(input),
      updateTask: (id: string, patch: UpdateTaskPatch): Task | null =>
        targetStore.updateTask(id, patch),
      moveTask: (id: string, targetStatus: TaskStatus, targetOrder?: number): Task | null =>
        targetStore.moveTask(id, targetStatus, targetOrder),
      deleteTask: (id: string): boolean => targetStore.deleteTask(id),
      getActiveTaskId: (): string | null => targetStore.getActiveTaskId(),
      setActiveTaskId: (id?: string | null): string | null => targetStore.setActiveTaskId(id),
      recordPomodoroSession: (input?: RecordSessionInput): PomodoroSession =>
        targetStore.recordPomodoroSession(input),
      getPomodoroHistory: (filter?: SessionFilter): PomodoroSession[] =>
        targetStore.getPomodoroHistory(filter),
      getTodayStats: (dateKey?: string): TodayStats => targetStore.getTodayStats(dateKey),
      getSettings: (): Settings => targetStore.getSettings(),
      updateSettings: (patch: Partial<Settings>): Settings => targetStore.updateSettings(patch),
      resetState: (options?: ResetStateOptions): AppState => targetStore.resetState(options)
    }),
    [targetStore]
  );

  return useMemo(
    () => ({
      state,
      todayStats,
      ...actions
    }),
    [state, todayStats, actions]
  );
}

export default useStore;
