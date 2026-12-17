# Contratos de Módulos, Hooks y UI: Tablero Kanban + Pomodoro

**Feature**: `001-kanban-pomodoro-migration`  
**Base de contrato**: `C:\Proyectos_software\Prueba Swarm\CONTRACT.md`

---

## 1. Contrato de Estado (`src/core/state.ts`)

### Exportaciones públicas

- `STORAGE_KEY = 'kanban_pomodoro_v1'`
- `SCHEMA_VERSION = 1`
- `TASK_STATUSES = ['todo', 'in-progress', 'done'] as const`
- `TASK_PRIORITIES = ['low', 'medium', 'high'] as const`
- `POMODORO_MODES = ['work', 'shortBreak', 'longBreak'] as const`
- `DEFAULT_SETTINGS: Readonly<Settings>`
- `getLocalDateKey(date?: Date): string`
- `createStore(customStorage?: StorageLike): KanbanPomodoroStore`
- `store: KanbanPomodoroStore` (exportación nombrada y `export default store`)

### Métodos del store (`KanbanPomodoroStore`)

| Método | Firma / Comportamiento garantizado |
| --- | --- |
| `getState()` | Retorna copia segura de `AppState` (`{ version, tasks, pomodoroHistory, settings, activeTaskId }`). |
| `getTasks(filter?)` | Retorna `Task[]` ordenadas ascendentemente por `order`. Soporta `{ status?, priority?, search? }`. |
| `getTaskById(id)` | Retorna `Task \| null`. |
| `createTask(input)` | `{ title, description?, status?, priority?, estimatedPomodoros? }`. Valida `title.trim()` no vacío (lanza error si inválido), inserta al final de su columna, persiste y notifica. |
| `updateTask(id, patch)` | Actualiza campos permitidos, valida `title` si se provee, reindexa columnas si cambia `status` u `order`, actualiza `updatedAt`, persiste y notifica. Retorna `Task \| null`. |
| `moveTask(id, targetStatus, targetOrder?)` | Mueve la tarea a `targetStatus` en `targetOrder` (o al final), reindexa `0..n-1` en columnas afectadas, persiste y notifica. Retorna `Task \| null`. |
| `deleteTask(id)` | Elimina la tarea, reindexa su columna, limpia `activeTaskId` si coincidía, persiste y notifica. Retorna `boolean`. |
| `getActiveTaskId()` | Retorna `string \| null`. |
| `setActiveTaskId(id)` | Establece `activeTaskId` si `id` existe en `tasks` o `null` para limpiar. Persiste y notifica. |
| `recordPomodoroSession({ taskId?, mode?, durationMinutes? })` | Agrega sesión a `pomodoroHistory` con `id`, `completedAt` y `dateKey`. Si `mode === 'work'` y `taskId` existe, incrementa `completedPomodoros` de la tarea en `1`. |
| `getPomodoroHistory(filter?)` | Filtra por `{ dateKey?, taskId?, mode? }`. |
| `getTodayStats(dateKey?)` | Retorna `{ dateKey, completedPomodoros, focusMinutes, tasksDoneToday, dailyGoal, sessionsToday }`. |
| `getSettings()` | Retorna copia segura de `Settings`. |
| `updateSettings(patch)` | Normaliza valores enteros positivos y booleanos/tema válidos, persiste y notifica. |
| `subscribe(listener)` | Suscribe `listener(state)` y retorna `unsubscribe()`. |
| `resetState(options?)` | `{ seed?: boolean }`. Reinicia a estado sembrado (`seed: true`) o vacío (`seed: false`), persiste y notifica. |

---

## 2. Contrato del Motor Pomodoro (`src/core/pomodoro.ts`)

### Funciones puras exportadas

- `formatTime(seconds: number): string` — Convierte segundos en formato `MM:SS` (mínimo `00:00`, tolera entradas negativas/decimales).
- `shouldLongBreak(completedWorkInCycle: number, longBreakInterval: number): boolean` — Indica si corresponde descanso largo al alcanzar el intervalo.
- `nextMode(completedMode: PomodoroMode, completedWorkInCycle: number, longBreakInterval: number): { nextMode: PomodoroMode; nextCompletedWorkInCycle: number }` — Calcula el modo siguiente y contador de ciclo resultante.

### Fábrica `createPomodoroEngine(options?)`

```ts
export interface PomodoroEngineOptions {
  settings?: Partial<EngineSettings>;
  onTick?: (state: PomodoroEngineState) => void;
  onModeChange?: (mode: PomodoroMode, state: PomodoroEngineState) => void;
  onSessionComplete?: (info: {
    mode: PomodoroMode;
    durationMinutes: number;
    nextMode: PomodoroMode;
  }) => void;
  onStateChange?: (state: PomodoroEngineState) => void;
  setIntervalFn?: typeof globalThis.setInterval;
  clearIntervalFn?: typeof globalThis.clearInterval;
  nowFn?: () => number;
}
```

- Métodos devueltos:
  - `start(): PomodoroEngineState`
  - `pause(): PomodoroEngineState`
  - `reset(): PomodoroEngineState`
  - `skip(): PomodoroEngineState`
  - `setMode(mode: PomodoroMode): PomodoroEngineState`
  - `updateSettings(newSettings: Partial<EngineSettings>): EngineSettings`
  - `sync(): PomodoroEngineState` — Recalcula tiempo restante respecto a `nowFn()` cuando `status === 'running'` para compensar throttling en segundo plano.
  - `getState(): PomodoroEngineState`
  - `destroy(): void`

---

## 3. Contratos de Audio y Notificaciones (`src/core/audio.ts`, `src/core/notifications.ts`)

### `src/core/audio.ts`
- `unlockAudio(): Promise<boolean>` — Crea o reanuda `AudioContext` únicamente durante un gesto del usuario. Devuelve `false` de forma segura si Web Audio API no existe o está bloqueada.
- `playCompletionSound(options?: { enabled?: boolean; vibrateFallback?: boolean }): Promise<{ played: boolean; fallbackUsed: 'none' | 'vibration' }>` — Reproduce tono sintetizado suave solo cuando `enabled !== false`; si falla o no hay soporte, intenta `navigator.vibrate?.([180, 80, 180])` sin lanzar excepciones.

### `src/core/notifications.ts`
- `getNotificationPermission(): NotificationPermission | 'unsupported'`
- `requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'>`
- `notifySessionComplete(payload: { title: string; body: string; enabled: boolean }): boolean` — Envía notificación del sistema solo si `enabled === true` y `Notification.permission === 'granted'`; retorna `false` en caso contrario para que la UI confíe en el toast in-app.

---

## 4. Contratos de Custom Hooks (`src/hooks/`)

- **`useStore(targetStore = store)`**:
  - Usa `useSyncExternalStore` con snapshot referencialmente estable actualizado únicamente al dispararse `subscribe()`.
  - Expone `state` completo más acciones delegadas (`createTask`, `updateTask`, `moveTask`, `deleteTask`, `setActiveTaskId`, `recordPomodoroSession`, `updateSettings`, `resetState`, `todayStats`).
- **`usePomodoro({ settings, activeTaskId, onSessionComplete, onFeedback })`**:
  - Instancia y mantiene `createPomodoroEngine` sincronizado con `settings`.
  - Registra listeners `visibilitychange` y `focus` para llamar `engine.sync()` al volver a primer plano.
  - Expone `engineState`, `formattedTime`, `start` (desbloquea audio por gesto de usuario), `pause`, `reset`, `skip`, `setMode` y `liveAnnouncement` (mensaje textual solo en transiciones clave para `aria-live="polite"`).
- **`useKeyboardShortcuts({ enabled, onToggleRun, onReset })`**:
  - Maneja `Espacio` (play/pausa) y `R` (reiniciar), ignorando eventos en campos editables, botones/enlaces enfocados (para `Space`) o modales abiertos.

---

## 5. Contratos de Componentes UI y DOM (`src/components/` + `src/styles/`)

### Puntos de montaje y atributos globales
- Raíz React en `#root` (o `#app`) renderizando la estructura principal (`main` para el tablero Kanban, `aside` para la barra lateral Pomodoro).
- `document.documentElement.dataset.theme` actualizado en `'dark'` o `'light'`.
- Contenedor de toasts con `aria-live="polite"` y `aria-atomic="true"`.

### Componentes en `src/components/`
1. **`KanbanBoard`**: Header con métricas resumidas del día, barra de búsqueda/filtro de prioridad, botón de nueva tarea, botón de tema y ajustes, y las 3 columnas (*Por hacer*, *En progreso*, *Hecho*) con drag & drop accesible + controles de movimiento/reordenación por teclado.
2. **`TaskCard`**: Muestra título, descripción truncada/legible, insignia de prioridad, progreso `completedPomodoros / estimatedPomodoros`, botón de vincular/desvincular al Pomodoro, acciones de editar, mover de columna/reordenar por teclado y eliminar.
3. **`TaskModal`**: Diálogo modal accesible (`role="dialog"`, `aria-modal="true"`, `<label>` asociados, validación accesible de título vacío y estimación ≥ 1, cierre con `Escape` y retorno de foco) para crear y editar tareas.
4. **`PomodoroSidebar`**: Tabs de modo (*Enfoque*, *Descanso corto*, *Descanso largo*) con preservación de foco, indicador de tarea activa vinculada, reloj tabular (`tabular-nums`), barra o anillo de progreso (respetando `prefers-reduced-motion`), región `aria-live="polite"` para anuncios de estado (sin anunciar cada segundo), controles `Iniciar`/`Pausar`, `Reiniciar`, `Saltar`, leyenda de atajos (`Espacio`, `R`) y acceso a historial y configuración.
5. **`SettingsModal`**: Formulario accesible para `workMinutes`, `shortBreakMinutes`, `longBreakMinutes`, `longBreakInterval`, `dailyGoal`, `soundEnabled`, `notificationsEnabled` (con botón/flujo explícito de permiso de navegador) y `theme`.
6. **`SessionHistory`**: Resumen del día (`completedPomodoros`, `focusMinutes`, `tasksDoneToday`, progreso hacia `dailyGoal`) y listado de sesiones recientes con modo, hora, duración y título de tarea asociada.
7. **`ToastContainer`**: Lista de notificaciones visuales in-app (`info`, `success`, `warning`, `error`) con cierre accesible y anuncio `aria-live="polite"`.
