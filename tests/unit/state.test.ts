import { describe, it, expect, vi } from 'vitest';
import {
  STORAGE_KEY,
  SCHEMA_VERSION,
  TASK_STATUSES,
  TASK_PRIORITIES,
  POMODORO_MODES,
  DEFAULT_SETTINGS,
  getLocalDateKey,
  createStore,
  type CreateTaskInput,
  type StorageLike,
  type TaskStatus,
  type ThemeMode
} from '../../src/core/state';

interface MockStorage extends StorageLike {
  dump: () => Record<string, string>;
}

/**
 * Crea un almacenamiento en memoria compatible con StorageLike para aislar cada prueba.
 */
function createMockStorage(initial: Record<string, string> = {}): MockStorage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string): string | null {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, String(value));
    },
    removeItem(key: string): void {
      map.delete(key);
    },
    dump(): Record<string, string> {
      return Object.fromEntries(map.entries());
    }
  };
}

describe('state store', () => {
  it('exporta constantes esperadas y genera claves de fecha local YYYY-MM-DD', () => {
    expect(STORAGE_KEY).toBe('kanban_pomodoro_v1');
    expect(SCHEMA_VERSION).toBe(1);
    expect(TASK_STATUSES).toEqual(['todo', 'in-progress', 'done']);
    expect(TASK_PRIORITIES).toEqual(['low', 'medium', 'high']);
    expect(POMODORO_MODES).toEqual(['work', 'shortBreak', 'longBreak']);
    expect(DEFAULT_SETTINGS.workMinutes).toBe(25);
    expect(DEFAULT_SETTINGS.theme).toBe('dark');

    const dateKey = getLocalDateKey(new Date(2026, 2, 9));
    expect(dateKey).toBe('2026-03-09');
  });

  it('siembra 3 tareas en español cuando no existe la clave kanban_pomodoro_v1', () => {
    const storage = createMockStorage();
    const store = createStore(storage);
    const state = store.getState();

    expect(state.version).toBe(SCHEMA_VERSION);
    expect(state.tasks).toHaveLength(3);
    expect(state.tasks.map((t) => t.status).sort()).toEqual(['done', 'in-progress', 'todo']);
    expect(state.tasks.every((t) => t.title.trim().length > 0)).toBe(true);
    expect(state.activeTaskId).toBeTruthy();
    expect(store.getTaskById(state.activeTaskId ?? '')).not.toBeNull();

    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw ?? '{}') as { tasks: unknown[] };
    expect(persisted.tasks).toHaveLength(3);
  });

  it('preserva tasks: [] cuando la clave existe con un arreglo vacío sin volver a sembrar', () => {
    const emptyState = {
      version: SCHEMA_VERSION,
      tasks: [],
      pomodoroHistory: [],
      settings: { ...DEFAULT_SETTINGS },
      activeTaskId: null
    };
    const storage = createMockStorage({
      [STORAGE_KEY]: JSON.stringify(emptyState)
    });
    const store = createStore(storage);

    expect(store.getTasks()).toEqual([]);
    expect(store.getActiveTaskId()).toBeNull();
  });

  it('se recupera limpiamente ante JSON corrupto, primitivos o arreglos en almacenamiento', () => {
    const invalidPayloads = ['{json roto', 'null', '123', '"texto"', 'true', '[]'];

    for (const badValue of invalidPayloads) {
      const storage = createMockStorage({ [STORAGE_KEY]: badValue });
      const store = createStore(storage);
      const state = store.getState();

      expect(state.version).toBe(SCHEMA_VERSION);
      expect(state.tasks).toEqual([]);
      expect(state.pomodoroHistory).toEqual([]);
      expect(state.activeTaskId).toBeNull();
      expect(state.settings).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('usa el tema dark por defecto en Node/Vitest y al inyectar customStorage', () => {
    const nodeStore = createStore();
    expect(nodeStore.getSettings().theme).toBe('dark');

    const customStorage = createMockStorage();
    const injectedStore = createStore(customStorage);
    expect(injectedStore.getSettings().theme).toBe('dark');

    // Incluso si el entorno simula matchMedia claro y localStorage, customStorage mantiene dark
    vi.stubGlobal('localStorage', createMockStorage());
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true }))
    );
    try {
      const storeWithCustom = createStore(createMockStorage());
      expect(storeWithCustom.getSettings().theme).toBe('dark');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('createTask valida el título, asigna valores por defecto, ordena por columna y filtra con getTasks', () => {
    const store = createStore(createMockStorage());
    store.resetState({ seed: false });

    expect(() => store.createTask({ title: '   ' })).toThrow();
    expect(() => store.createTask({} as CreateTaskInput)).toThrow();
    expect(() => store.createTask(null as unknown as CreateTaskInput)).toThrow();

    const t1 = store.createTask({ title: '  Primera tarea  ', priority: 'high' });
    const t2 = store.createTask({
      title: 'Segunda tarea',
      description: '  Revisar documentación técnica  ',
      status: 'todo',
      priority: 'low',
      estimatedPomodoros: 3
    });
    const t3 = store.createTask({ title: 'En progreso', status: 'in-progress' });

    expect(t1.title).toBe('Primera tarea');
    expect(t1.status).toBe('todo');
    expect(t1.order).toBe(0);
    expect(t1.estimatedPomodoros).toBe(1);
    expect(t1.completedPomodoros).toBe(0);
    expect(t2.description).toBe('Revisar documentación técnica');
    expect(t2.order).toBe(1);
    expect(t2.estimatedPomodoros).toBe(3);
    expect(t3.order).toBe(0);

    expect(store.getTaskById(t1.id)?.title).toBe('Primera tarea');
    expect(store.getTaskById('inexistente')).toBeNull();

    // Filtros combinados e individuales
    expect(store.getTasks({ status: 'todo' })).toHaveLength(2);
    expect(store.getTasks({ priority: 'high' })).toHaveLength(1);
    expect(store.getTasks({ search: 'DOCUMENTACIÓN' })).toHaveLength(1);
    expect(store.getTasks({ status: 'todo', priority: 'low', search: 'segunda' })).toHaveLength(1);

    // Los objetos retornados son copias seguras
    const copy = store.getTaskById(t1.id);
    expect(copy).not.toBeNull();
    if (copy) {
      copy.title = 'Mutación externa';
    }
    expect(store.getTaskById(t1.id)?.title).toBe('Primera tarea');
  });

  it('updateTask actualiza campos, valida título no vacío y reindexa al cambiar estado u orden', () => {
    const store = createStore(createMockStorage());
    store.resetState({ seed: false });

    const a = store.createTask({ title: 'Tarea A', status: 'todo' });
    const b = store.createTask({ title: 'Tarea B', status: 'todo' });

    expect(store.updateTask('inexistente', { title: 'X' })).toBeNull();
    expect(() => store.updateTask(a.id, { title: '   ' })).toThrow();

    const updated = store.updateTask(a.id, {
      title: '  Tarea A editada ',
      description: ' Nueva descripción ',
      priority: 'high',
      estimatedPomodoros: 4,
      completedPomodoros: 2
    });

    expect(updated?.title).toBe('Tarea A editada');
    expect(updated?.description).toBe('Nueva descripción');
    expect(updated?.priority).toBe('high');
    expect(updated?.estimatedPomodoros).toBe(4);
    expect(updated?.completedPomodoros).toBe(2);

    // Mover A a done mediante updateTask debe reindexar la columna todo a 0..n-1
    store.updateTask(a.id, { status: 'done' });
    const todoTasks = store.getTasks({ status: 'todo' });
    expect(todoTasks).toHaveLength(1);
    expect(todoTasks[0]?.id).toBe(b.id);
    expect(todoTasks[0]?.order).toBe(0);
  });

  it('moveTask mueve entre columnas, reordena dentro de la misma y reindexa 0..n-1', () => {
    const store = createStore(createMockStorage());
    store.resetState({ seed: false });

    const t1 = store.createTask({ title: 'T1', status: 'todo' });
    const t2 = store.createTask({ title: 'T2', status: 'todo' });
    const t3 = store.createTask({ title: 'T3', status: 'todo' });
    const p1 = store.createTask({ title: 'P1', status: 'in-progress' });

    // Reordenar dentro de todo: mover t3 al inicio
    store.moveTask(t3.id, 'todo', 0);
    expect(store.getTasks({ status: 'todo' }).map((t) => [t.id, t.order])).toEqual([
      [t3.id, 0],
      [t1.id, 1],
      [t2.id, 2]
    ]);

    // Mover t1 a in-progress en posición 0
    store.moveTask(t1.id, 'in-progress', 0);
    expect(store.getTasks({ status: 'todo' }).map((t) => [t.id, t.order])).toEqual([
      [t3.id, 0],
      [t2.id, 1]
    ]);
    expect(store.getTasks({ status: 'in-progress' }).map((t) => [t.id, t.order])).toEqual([
      [t1.id, 0],
      [p1.id, 1]
    ]);

    // Mover p1 a done sin targetOrder (agrega al final)
    store.moveTask(p1.id, 'done');
    const doneTasks = store.getTasks({ status: 'done' });
    expect(doneTasks).toHaveLength(1);
    expect(doneTasks[0]?.id).toBe(p1.id);
    expect(doneTasks[0]?.order).toBe(0);

    // Identificador o estado inválido retorna null
    expect(store.moveTask('inexistente', 'done')).toBeNull();
    expect(store.moveTask(t1.id, 'estado-invalido' as TaskStatus)).toBeNull();
  });

  it('deleteTask elimina la tarea, reindexa la columna y limpia activeTaskId si era la activa', () => {
    const store = createStore(createMockStorage());
    store.resetState({ seed: false });

    const t1 = store.createTask({ title: 'Uno', status: 'todo' });
    const t2 = store.createTask({ title: 'Dos', status: 'todo' });
    const t3 = store.createTask({ title: 'Tres', status: 'todo' });

    expect(store.setActiveTaskId(t1.id)).toBe(t1.id);
    expect(store.getActiveTaskId()).toBe(t1.id);

    // Asignar un ID inexistente no sobrescribe activeTaskId
    expect(store.setActiveTaskId('no-existe')).toBe(t1.id);

    // Borrar otra tarea conserva activeTaskId actual
    expect(store.deleteTask(t2.id)).toBe(true);
    expect(store.getActiveTaskId()).toBe(t1.id);

    // Borrar la tarea activa limpia activeTaskId y reindexa restantes
    expect(store.deleteTask(t1.id)).toBe(true);
    expect(store.getActiveTaskId()).toBeNull();
    expect(store.deleteTask(t1.id)).toBe(false);

    const remaining = store.getTasks({ status: 'todo' });
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.id).toBe(t3.id);
    expect(remaining[0]?.order).toBe(0);

    // Limpieza explícita de activeTaskId
    store.setActiveTaskId(t3.id);
    expect(store.setActiveTaskId(null)).toBeNull();
  });

  it('recordPomodoroSession, getPomodoroHistory y getTodayStats registran y calculan métricas con precisión', () => {
    const store = createStore(createMockStorage());
    store.resetState({ seed: false });

    const task = store.createTask({ title: 'Estudiar TypeScript', status: 'in-progress' });
    const doneTask = store.createTask({ title: 'Completada', status: 'done' });

    const workSession = store.recordPomodoroSession({
      taskId: task.id,
      mode: 'work',
      durationMinutes: 25
    });
    const breakSession = store.recordPomodoroSession({
      taskId: task.id,
      mode: 'shortBreak',
      durationMinutes: 5
    });
    const longBreakSession = store.recordPomodoroSession({
      taskId: task.id,
      mode: 'longBreak',
      durationMinutes: 15
    });
    const orphanWorkSession = store.recordPomodoroSession({
      taskId: 'inexistente',
      mode: 'work',
      durationMinutes: 30
    });

    expect(workSession.taskId).toBe(task.id);
    expect(workSession.mode).toBe('work');
    expect(workSession.durationMinutes).toBe(25);
    expect(workSession.dateKey).toBe(getLocalDateKey());

    // Solo 'work' con taskId existente incrementa completedPomodoros
    expect(store.getTaskById(task.id)?.completedPomodoros).toBe(1);
    expect(breakSession.mode).toBe('shortBreak');
    expect(longBreakSession.mode).toBe('longBreak');
    expect(orphanWorkSession.taskId).toBeNull();

    expect(store.getPomodoroHistory()).toHaveLength(4);
    expect(store.getPomodoroHistory({ mode: 'work' })).toHaveLength(2);
    expect(store.getPomodoroHistory({ taskId: task.id })).toHaveLength(3);
    expect(store.getPomodoroHistory({ dateKey: '1999-01-01' })).toHaveLength(0);

    const stats = store.getTodayStats();
    expect(stats.completedPomodoros).toBe(2);
    expect(stats.focusMinutes).toBe(55);
    expect(stats.tasksDoneToday).toBe(1);
    expect(stats.dailyGoal).toBe(DEFAULT_SETTINGS.dailyGoal);
    expect(stats.sessionsToday).toHaveLength(4);
    expect(doneTask.status).toBe('done');
  });

  it('updateSettings normaliza valores, subscribe/unsubscribe gestionan oyentes y resetState alterna seed', () => {
    const storage = createMockStorage();
    const store1 = createStore(storage);
    store1.resetState({ seed: false });

    const listener = vi.fn();
    const unsubscribe = store1.subscribe(listener);

    // Un suscriptor que lanza error no interrumpe a los demás
    store1.subscribe(() => {
      throw new Error('error en oyente');
    });

    const normalized = store1.updateSettings({
      workMinutes: 50.9,
      shortBreakMinutes: 0,
      longBreakMinutes: -10,
      dailyGoal: 10,
      theme: 'light',
      soundEnabled: false
    });

    expect(normalized.workMinutes).toBe(50);
    expect(normalized.shortBreakMinutes).toBe(DEFAULT_SETTINGS.shortBreakMinutes);
    expect(normalized.longBreakMinutes).toBe(DEFAULT_SETTINGS.longBreakMinutes);
    expect(normalized.dailyGoal).toBe(10);
    expect(normalized.theme).toBe('light');
    expect(normalized.soundEnabled).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    const invalidThemeUpdate = store1.updateSettings({
      theme: 'sepia' as unknown as ThemeMode
    });
    expect(invalidThemeUpdate.theme).toBe('dark');
    expect(listener).toHaveBeenCalledTimes(2);

    const created = store1.createTask({ title: 'Persistente', status: 'in-progress' });
    store1.setActiveTaskId(created.id);
    store1.recordPomodoroSession({ taskId: created.id, mode: 'work', durationMinutes: 50 });

    unsubscribe();
    const callsBeforeUnsubscribe = listener.mock.calls.length;
    store1.updateSettings({ notificationsEnabled: true });
    expect(listener).toHaveBeenCalledTimes(callsBeforeUnsubscribe);

    // Rehidratación en otra instancia sobre el mismo almacenamiento
    const store2 = createStore(storage);
    expect(store2.getTasks()).toHaveLength(1);
    expect(store2.getTasks()[0]?.title).toBe('Persistente');
    expect(store2.getTasks()[0]?.completedPomodoros).toBe(1);
    expect(store2.getActiveTaskId()).toBe(created.id);
    expect(store2.getSettings().workMinutes).toBe(50);
    expect(store2.getSettings().notificationsEnabled).toBe(true);
    expect(store2.getPomodoroHistory()).toHaveLength(1);

    // resetState({ seed: true }) y resetState({ seed: false })
    const reseeded = store2.resetState({ seed: true });
    expect(reseeded.tasks).toHaveLength(3);
    expect(reseeded.activeTaskId).toBeTruthy();

    const cleared = store2.resetState({ seed: false });
    expect(cleared.tasks).toEqual([]);
    expect(cleared.activeTaskId).toBeNull();
  });
});
