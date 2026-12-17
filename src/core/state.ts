export const STORAGE_KEY = 'kanban_pomodoro_v1';
export const SCHEMA_VERSION = 1;

export const TASK_STATUSES = ['todo', 'in-progress', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export const POMODORO_MODES = ['work', 'shortBreak', 'longBreak'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type PomodoroMode = (typeof POMODORO_MODES)[number];
export type ThemeMode = 'dark' | 'light';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedPomodoros: number;
  completedPomodoros: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  estimatedPomodoros?: number;
}

export interface UpdateTaskPatch {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  estimatedPomodoros?: number;
  completedPomodoros?: number;
  order?: number;
}

export interface TaskFilter {
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
}

export interface PomodoroSession {
  id: string;
  taskId: string | null;
  mode: PomodoroMode;
  durationMinutes: number;
  completedAt: string;
  dateKey: string;
}

export interface RecordSessionInput {
  taskId?: string | null;
  mode?: PomodoroMode;
  durationMinutes?: number;
}

export interface SessionFilter {
  dateKey?: string;
  taskId?: string;
  mode?: PomodoroMode;
}

export interface Settings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  dailyGoal: number;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  theme: ThemeMode;
}

export interface AppState {
  version: number;
  tasks: Task[];
  pomodoroHistory: PomodoroSession[];
  settings: Settings;
  activeTaskId: string | null;
}

export interface TodayStats {
  dateKey: string;
  completedPomodoros: number;
  focusMinutes: number;
  tasksDoneToday: number;
  dailyGoal: number;
  sessionsToday: PomodoroSession[];
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export type StateListener = (state: AppState) => void;

export interface ResetStateOptions {
  seed?: boolean;
}

export interface KanbanPomodoroStore {
  getState(): AppState;
  getTasks(filter?: TaskFilter): Task[];
  getTaskById(id: string): Task | null;
  createTask(input: CreateTaskInput): Task;
  updateTask(id: string, patch: UpdateTaskPatch): Task | null;
  moveTask(id: string, targetStatus: TaskStatus, targetOrder?: number): Task | null;
  deleteTask(id: string): boolean;
  getActiveTaskId(): string | null;
  setActiveTaskId(id?: string | null): string | null;
  recordPomodoroSession(input?: RecordSessionInput): PomodoroSession;
  getPomodoroHistory(filter?: SessionFilter): PomodoroSession[];
  getTodayStats(dateKey?: string): TodayStats;
  getSettings(): Settings;
  updateSettings(patch: Partial<Settings>): Settings;
  subscribe(listener: StateListener): () => void;
  resetState(options?: ResetStateOptions): AppState;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  dailyGoal: 8,
  soundEnabled: true,
  notificationsEnabled: false,
  theme: 'dark'
});

interface ResolvedStorage {
  storage: StorageLike;
  isBrowserLocalStorage: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && (TASK_STATUSES as readonly string[]).includes(value);
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && (TASK_PRIORITIES as readonly string[]).includes(value);
}

function isPomodoroMode(value: unknown): value is PomodoroMode {
  return typeof value === 'string' && (POMODORO_MODES as readonly string[]).includes(value);
}

function isStorageLike(candidate: unknown): candidate is StorageLike {
  if (!candidate || typeof candidate !== 'object') return false;
  const record = candidate as Record<string, unknown>;
  return typeof record.getItem === 'function' && typeof record.setItem === 'function';
}

/**
 * Crea un almacenamiento en memoria compatible con la interfaz Web Storage.
 */
function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      map.set(key, String(value));
    },
    removeItem(key: string): void {
      map.delete(key);
    }
  };
}

/**
 * Resuelve el almacenamiento a utilizar: parámetro explícito, localStorage o memoria.
 */
function resolveStorage(customStorage?: StorageLike): ResolvedStorage {
  if (isStorageLike(customStorage)) {
    return { storage: customStorage, isBrowserLocalStorage: false };
  }
  try {
    if (typeof globalThis !== 'undefined' && isStorageLike(globalThis.localStorage)) {
      return { storage: globalThis.localStorage, isBrowserLocalStorage: true };
    }
  } catch {
    // Entornos con acceso restringido a localStorage caen a memoria.
  }
  return { storage: createMemoryStorage(), isBrowserLocalStorage: false };
}

/**
 * Detecta el tema inicial del sistema solo cuando se usa localStorage del navegador.
 */
function resolveInitialTheme(useSystemTheme: boolean): ThemeMode {
  if (!useSystemTheme) {
    return DEFAULT_SETTINGS.theme;
  }
  try {
    return globalThis.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return DEFAULT_SETTINGS.theme;
  }
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function generateId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

/**
 * Retorna la clave de fecha local en formato YYYY-MM-DD.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toPositiveInt(value: unknown, fallback: number, min = 1): number {
  const parsed = toFiniteNumber(value);
  if (parsed === null) return fallback;
  const rounded = Math.floor(parsed);
  return rounded >= min ? rounded : fallback;
}

function normalizeSettings(rawSettings: unknown): Settings {
  const src: Record<string, unknown> = isRecord(rawSettings) ? rawSettings : {};
  return {
    workMinutes: toPositiveInt(src.workMinutes, DEFAULT_SETTINGS.workMinutes, 1),
    shortBreakMinutes: toPositiveInt(src.shortBreakMinutes, DEFAULT_SETTINGS.shortBreakMinutes, 1),
    longBreakMinutes: toPositiveInt(src.longBreakMinutes, DEFAULT_SETTINGS.longBreakMinutes, 1),
    longBreakInterval: toPositiveInt(src.longBreakInterval, DEFAULT_SETTINGS.longBreakInterval, 1),
    dailyGoal: toPositiveInt(src.dailyGoal, DEFAULT_SETTINGS.dailyGoal, 1),
    soundEnabled:
      typeof src.soundEnabled === 'boolean' ? src.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    notificationsEnabled:
      typeof src.notificationsEnabled === 'boolean'
        ? src.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
    theme: src.theme === 'light' || src.theme === 'dark' ? src.theme : DEFAULT_SETTINGS.theme
  };
}

function normalizeTask(rawTask: unknown, fallbackOrder = 0): Task | null {
  if (!isRecord(rawTask)) return null;
  const title = typeof rawTask.title === 'string' ? rawTask.title.trim() : '';
  if (!title) return null;

  const now = new Date().toISOString();
  const status: TaskStatus = isTaskStatus(rawTask.status) ? rawTask.status : 'todo';
  const priority: TaskPriority = isTaskPriority(rawTask.priority) ? rawTask.priority : 'medium';
  const parsedOrder = toFiniteNumber(rawTask.order);

  return {
    id: typeof rawTask.id === 'string' && rawTask.id.trim() ? rawTask.id : generateId('task'),
    title,
    description: typeof rawTask.description === 'string' ? rawTask.description : '',
    status,
    priority,
    estimatedPomodoros: toPositiveInt(rawTask.estimatedPomodoros, 1, 1),
    completedPomodoros: toPositiveInt(rawTask.completedPomodoros, 0, 0),
    order: parsedOrder ?? fallbackOrder,
    createdAt: typeof rawTask.createdAt === 'string' ? rawTask.createdAt : now,
    updatedAt: typeof rawTask.updatedAt === 'string' ? rawTask.updatedAt : now
  };
}

function normalizeSession(rawSession: unknown): PomodoroSession | null {
  if (!isRecord(rawSession)) return null;
  const mode: PomodoroMode = isPomodoroMode(rawSession.mode) ? rawSession.mode : 'work';
  const now = new Date();
  const completedAt =
    typeof rawSession.completedAt === 'string' ? rawSession.completedAt : now.toISOString();
  const completedDate = new Date(completedAt);
  const validDate = Number.isNaN(completedDate.getTime()) ? now : completedDate;
  const dateKey =
    typeof rawSession.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawSession.dateKey)
      ? rawSession.dateKey
      : getLocalDateKey(validDate);

  return {
    id:
      typeof rawSession.id === 'string' && rawSession.id.trim() ? rawSession.id : generateId('pom'),
    taskId:
      typeof rawSession.taskId === 'string' && rawSession.taskId.trim() ? rawSession.taskId : null,
    mode,
    durationMinutes: toPositiveInt(rawSession.durationMinutes, DEFAULT_SETTINGS.workMinutes, 1),
    completedAt,
    dateKey
  };
}

function reindexColumnOrders(tasks: Task[]): void {
  for (const status of TASK_STATUSES) {
    const colTasks = tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);
    colTasks.forEach((task, idx) => {
      task.order = idx;
    });
  }
}

function createSeedState(initialTheme: ThemeMode = DEFAULT_SETTINGS.theme): AppState {
  const now = new Date().toISOString();
  const inProgressId = 'task_seed_2';
  return {
    version: SCHEMA_VERSION,
    tasks: [
      {
        id: 'task_seed_1',
        title: 'Planificar objetivos del día',
        description: 'Revisar prioridades y estimar los pomodoros necesarios.',
        status: 'todo',
        priority: 'medium',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
        order: 0,
        createdAt: now,
        updatedAt: now
      },
      {
        id: inProgressId,
        title: 'Avanzar en tarea principal',
        description: 'Trabajar en bloques de 25 minutos sin distracciones.',
        status: 'in-progress',
        priority: 'high',
        estimatedPomodoros: 4,
        completedPomodoros: 1,
        order: 0,
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'task_seed_3',
        title: 'Configurar espacio de trabajo',
        description: 'Preparar tablero Kanban y temporizador Pomodoro.',
        status: 'done',
        priority: 'low',
        estimatedPomodoros: 1,
        completedPomodoros: 1,
        order: 0,
        createdAt: now,
        updatedAt: now
      }
    ],
    pomodoroHistory: [],
    settings: { ...DEFAULT_SETTINGS, theme: initialTheme },
    activeTaskId: inProgressId
  };
}

function createEmptyState(): AppState {
  return {
    version: SCHEMA_VERSION,
    tasks: [],
    pomodoroHistory: [],
    settings: { ...DEFAULT_SETTINGS },
    activeTaskId: null
  };
}

function normalizeState(raw: unknown): AppState {
  if (!isRecord(raw)) {
    return createEmptyState();
  }

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : [];
  const tasks: Task[] = rawTasks
    .map((t, idx) => normalizeTask(t, idx))
    .filter((t): t is Task => t !== null);
  reindexColumnOrders(tasks);

  const rawHistory = Array.isArray(raw.pomodoroHistory) ? raw.pomodoroHistory : [];
  const pomodoroHistory: PomodoroSession[] = rawHistory
    .map((s) => normalizeSession(s))
    .filter((s): s is PomodoroSession => s !== null);

  const settings = normalizeSettings(raw.settings);
  const activeTaskId =
    typeof raw.activeTaskId === 'string' && tasks.some((t) => t.id === raw.activeTaskId)
      ? raw.activeTaskId
      : null;

  return {
    version: SCHEMA_VERSION,
    tasks,
    pomodoroHistory,
    settings,
    activeTaskId
  };
}

/**
 * Crea una instancia del store de estado para el tablero Kanban y Pomodoro.
 */
export function createStore(customStorage?: StorageLike): KanbanPomodoroStore {
  const { storage, isBrowserLocalStorage } = resolveStorage(customStorage);
  const listeners = new Set<StateListener>();

  function persist(nextState: AppState): void {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignorar errores de cuota o escritura restringida sin romper la ejecución.
    }
  }

  function loadInitialState(): AppState {
    let rawValue: string | null | undefined = null;
    try {
      rawValue = storage.getItem(STORAGE_KEY);
    } catch {
      rawValue = null;
    }

    // Clave ausente: sembrar tareas de ejemplo en español.
    if (rawValue === null || rawValue === undefined) {
      const seeded = createSeedState(resolveInitialTheme(isBrowserLocalStorage));
      persist(seeded);
      return seeded;
    }

    // Clave presente: parsear y preservar estado vacío si tasks: [].
    try {
      const parsed: unknown = JSON.parse(rawValue);
      if (!isRecord(parsed)) {
        const recovered = createEmptyState();
        persist(recovered);
        return recovered;
      }
      return normalizeState(parsed);
    } catch {
      const recovered = createEmptyState();
      persist(recovered);
      return recovered;
    }
  }

  let state: AppState = loadInitialState();

  function notify(): void {
    const snapshot = deepClone(state);
    for (const listener of listeners) {
      try {
        listener(snapshot);
      } catch {
        // Evitar que un suscriptor con error detenga a los demás.
      }
    }
  }

  function commit(): void {
    persist(state);
    notify();
  }

  function getState(): AppState {
    return deepClone(state);
  }

  function getTasks(filter: TaskFilter = {}): Task[] {
    let list = state.tasks.slice();
    if (isRecord(filter)) {
      if (isTaskStatus(filter.status)) {
        list = list.filter((t) => t.status === filter.status);
      }
      if (isTaskPriority(filter.priority)) {
        list = list.filter((t) => t.priority === filter.priority);
      }
      if (typeof filter.search === 'string' && filter.search.trim()) {
        const q = filter.search.trim().toLowerCase();
        list = list.filter(
          (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
        );
      }
    }
    list.sort((a, b) => a.order - b.order);
    return deepClone(list);
  }

  function getTaskById(id: string): Task | null {
    if (typeof id !== 'string') return null;
    const found = state.tasks.find((t) => t.id === id);
    return found ? deepClone(found) : null;
  }

  function createTask(input: CreateTaskInput): Task {
    if (!isRecord(input)) {
      throw new Error('Se requiere un objeto de tarea válido.');
    }
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title) {
      throw new Error('El título de la tarea es obligatorio.');
    }

    const status: TaskStatus = isTaskStatus(input.status) ? input.status : 'todo';
    const priority: TaskPriority = isTaskPriority(input.priority) ? input.priority : 'medium';
    const now = new Date().toISOString();
    const colCount = state.tasks.filter((t) => t.status === status).length;

    const newTask: Task = {
      id: generateId('task'),
      title,
      description: typeof input.description === 'string' ? input.description.trim() : '',
      status,
      priority,
      estimatedPomodoros: toPositiveInt(input.estimatedPomodoros, 1, 1),
      completedPomodoros: 0,
      order: colCount,
      createdAt: now,
      updatedAt: now
    };

    state.tasks.push(newTask);
    commit();
    return deepClone(newTask);
  }

  function updateTask(id: string, patch: UpdateTaskPatch): Task | null {
    if (typeof id !== 'string' || !isRecord(patch)) return null;
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return null;

    if (typeof patch.title === 'string') {
      const trimmed = patch.title.trim();
      if (!trimmed) {
        throw new Error('El título de la tarea no puede estar vacío.');
      }
      task.title = trimmed;
    }
    if (typeof patch.description === 'string') {
      task.description = patch.description.trim();
    }
    if (isTaskPriority(patch.priority)) {
      task.priority = patch.priority;
    }
    if (patch.estimatedPomodoros !== undefined) {
      task.estimatedPomodoros = toPositiveInt(patch.estimatedPomodoros, task.estimatedPomodoros, 1);
    }
    if (patch.completedPomodoros !== undefined) {
      task.completedPomodoros = toPositiveInt(patch.completedPomodoros, task.completedPomodoros, 0);
    }

    const nextStatus = isTaskStatus(patch.status) ? patch.status : null;
    const statusChanged = nextStatus !== null && nextStatus !== task.status;
    if (statusChanged) {
      const prevStatus = task.status;
      task.status = nextStatus;
      const targetColCount = state.tasks.filter(
        (t) => t.status === task.status && t.id !== task.id
      ).length;
      const parsedOrder = toFiniteNumber(patch.order);
      task.order = parsedOrder ?? targetColCount;
      // Reindexar columna origen y destino
      const affected: TaskStatus[] = [prevStatus, task.status];
      for (const s of affected) {
        const col = state.tasks.filter((t) => t.status === s).sort((a, b) => a.order - b.order);
        col.forEach((item, idx) => {
          item.order = idx;
        });
      }
    } else if (patch.order !== undefined) {
      const parsedOrder = toFiniteNumber(patch.order);
      if (parsedOrder !== null) {
        task.order = parsedOrder;
        reindexColumnOrders(state.tasks);
      }
    }

    task.updatedAt = new Date().toISOString();
    commit();
    return deepClone(task);
  }

  function moveTask(id: string, targetStatus: TaskStatus, targetOrder?: number): Task | null {
    if (typeof id !== 'string' || !isTaskStatus(targetStatus)) return null;
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return null;

    const sourceStatus = task.status;
    const targetList = state.tasks
      .filter((t) => t.status === targetStatus && t.id !== id)
      .sort((a, b) => a.order - b.order);

    let insertIndex = targetList.length;
    const parsedTargetOrder = toFiniteNumber(targetOrder);
    if (parsedTargetOrder !== null) {
      insertIndex = Math.max(0, Math.min(Math.floor(parsedTargetOrder), targetList.length));
    }

    task.status = targetStatus;
    task.updatedAt = new Date().toISOString();
    targetList.splice(insertIndex, 0, task);
    targetList.forEach((item, idx) => {
      item.order = idx;
    });

    if (sourceStatus !== targetStatus) {
      const sourceList = state.tasks
        .filter((t) => t.status === sourceStatus)
        .sort((a, b) => a.order - b.order);
      sourceList.forEach((item, idx) => {
        item.order = idx;
      });
    }

    commit();
    return deepClone(task);
  }

  function deleteTask(id: string): boolean {
    if (typeof id !== 'string') return false;
    const index = state.tasks.findIndex((t) => t.id === id);
    if (index === -1) return false;

    const [removed] = state.tasks.splice(index, 1);
    if (!removed) return false;

    const col = state.tasks
      .filter((t) => t.status === removed.status)
      .sort((a, b) => a.order - b.order);
    col.forEach((item, idx) => {
      item.order = idx;
    });

    if (state.activeTaskId === id) {
      state.activeTaskId = null;
    }

    commit();
    return true;
  }

  function getActiveTaskId(): string | null {
    return state.activeTaskId;
  }

  function setActiveTaskId(id?: string | null): string | null {
    if (id === null || id === undefined || id === '') {
      state.activeTaskId = null;
      commit();
      return null;
    }
    const exists = state.tasks.some((t) => t.id === id);
    if (!exists) {
      return state.activeTaskId;
    }
    state.activeTaskId = id;
    commit();
    return state.activeTaskId;
  }

  function recordPomodoroSession(input: RecordSessionInput = {}): PomodoroSession {
    const { taskId = null, mode = 'work', durationMinutes } = isRecord(input) ? input : {};
    const validMode: PomodoroMode = isPomodoroMode(mode) ? mode : 'work';
    const defaultDuration =
      validMode === 'work'
        ? state.settings.workMinutes
        : validMode === 'shortBreak'
          ? state.settings.shortBreakMinutes
          : state.settings.longBreakMinutes;

    const now = new Date();
    const validTaskId =
      typeof taskId === 'string' && state.tasks.some((t) => t.id === taskId) ? taskId : null;

    const session: PomodoroSession = {
      id: generateId('pom'),
      taskId: validTaskId,
      mode: validMode,
      durationMinutes: toPositiveInt(durationMinutes, defaultDuration, 1),
      completedAt: now.toISOString(),
      dateKey: getLocalDateKey(now)
    };

    state.pomodoroHistory.push(session);

    if (validMode === 'work' && validTaskId) {
      const task = state.tasks.find((t) => t.id === validTaskId);
      if (task) {
        task.completedPomodoros += 1;
        task.updatedAt = now.toISOString();
      }
    }

    commit();
    return deepClone(session);
  }

  function getPomodoroHistory(filter: SessionFilter = {}): PomodoroSession[] {
    let list = state.pomodoroHistory.slice();
    if (isRecord(filter)) {
      if (typeof filter.dateKey === 'string') {
        list = list.filter((s) => s.dateKey === filter.dateKey);
      }
      if (typeof filter.taskId === 'string') {
        list = list.filter((s) => s.taskId === filter.taskId);
      }
      if (isPomodoroMode(filter.mode)) {
        list = list.filter((s) => s.mode === filter.mode);
      }
    }
    return deepClone(list);
  }

  function getTodayStats(dateKey: string = getLocalDateKey()): TodayStats {
    const sessionsToday = state.pomodoroHistory.filter((s) => s.dateKey === dateKey);
    const workSessions = sessionsToday.filter((s) => s.mode === 'work');
    const completedPomodoros = workSessions.length;
    const focusMinutes = workSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const tasksDoneToday = state.tasks.filter((t) => t.status === 'done').length;

    return {
      dateKey,
      completedPomodoros,
      focusMinutes,
      tasksDoneToday,
      dailyGoal: state.settings.dailyGoal,
      sessionsToday: deepClone(sessionsToday)
    };
  }

  function getSettings(): Settings {
    return deepClone(state.settings);
  }

  function updateSettings(patch: Partial<Settings>): Settings {
    if (!isRecord(patch)) {
      return getSettings();
    }
    state.settings = normalizeSettings({ ...state.settings, ...patch });
    commit();
    return getSettings();
  }

  function subscribe(listener: StateListener): () => void {
    if (typeof listener !== 'function') {
      return () => {};
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function resetState(options: ResetStateOptions = {}): AppState {
    const seed = isRecord(options) ? Boolean(options.seed) : false;
    state = seed ? createSeedState() : createEmptyState();
    commit();
    return getState();
  }

  return {
    getState,
    getTasks,
    getTaskById,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
    getActiveTaskId,
    setActiveTaskId,
    recordPomodoroSession,
    getPomodoroHistory,
    getTodayStats,
    getSettings,
    updateSettings,
    subscribe,
    resetState
  };
}

export const store: KanbanPomodoroStore = createStore();
export default store;
