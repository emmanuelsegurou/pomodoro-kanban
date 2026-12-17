# Modelo de Datos: Tablero Kanban + Pomodoro

**Feature**: `001-kanban-pomodoro-migration`  
**Contrato de referencia**: `C:\Proyectos_software\Prueba Swarm\CONTRACT.md`  
**Clave de persistencia**: `kanban_pomodoro_v1` (versión de esquema `1`)

---

## 1. Tipos de Dominio

```ts
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type PomodoroMode = 'work' | 'shortBreak' | 'longBreak';
export type ThemeMode = 'dark' | 'light';
export type PomodoroRunStatus = 'idle' | 'running' | 'paused';
export type ToastType = 'info' | 'success' | 'warning' | 'error';
```

---

## 2. Entidades Principales

### 2.1 `Task` (Tarea Kanban)

| Campo | Tipo | Obligatorio | Reglas de validación / por defecto |
| --- | --- | --- | --- |
| `id` | `string` | Sí | Identificador único generado (`task_<timestamp>_<rand>`) |
| `title` | `string` | Sí | Cadena con `trim()` no vacío |
| `description` | `string` | Sí | Texto opcional; `""` por defecto |
| `status` | `TaskStatus` | Sí | `'todo' \| 'in-progress' \| 'done'` (`'todo'` por defecto) |
| `priority` | `TaskPriority` | Sí | `'low' \| 'medium' \| 'high'` (`'medium'` por defecto) |
| `estimatedPomodoros` | `number` | Sí | Entero ≥ `1` (`1` por defecto) |
| `completedPomodoros` | `number` | Sí | Entero ≥ `0` (`0` por defecto) |
| `order` | `number` | Sí | Índice entero base `0` (`0..n-1`) dentro de su columna `status` |
| `createdAt` | `string` | Sí | Marca temporal ISO-8601 |
| `updatedAt` | `string` | Sí | Marca temporal ISO-8601 actualizada en cada cambio |

### 2.2 `PomodoroSession` (Sesión completada)

| Campo | Tipo | Obligatorio | Reglas de validación / por defecto |
| --- | --- | --- | --- |
| `id` | `string` | Sí | Identificador único generado (`pom_<timestamp>_<rand>`) |
| `taskId` | `string \| null` | Sí | ID de tarea existente asociada o `null` |
| `mode` | `PomodoroMode` | Sí | `'work' \| 'shortBreak' \| 'longBreak'` |
| `durationMinutes` | `number` | Sí | Entero positivo ≥ `1` |
| `completedAt` | `string` | Sí | Marca temporal ISO-8601 de finalización |
| `dateKey` | `string` | Sí | Fecha local `YYYY-MM-DD` derivada de la zona horaria del usuario |

### 2.3 `Settings` (Preferencias persistentes)

| Campo | Tipo | Por defecto | Reglas |
| --- | --- | --- | --- |
| `workMinutes` | `number` | `25` | Entero ≥ `1` |
| `shortBreakMinutes` | `number` | `5` | Entero ≥ `1` |
| `longBreakMinutes` | `number` | `15` | Entero ≥ `1` |
| `longBreakInterval` | `number` | `4` | Entero ≥ `1` |
| `dailyGoal` | `number` | `8` | Entero ≥ `1` |
| `soundEnabled` | `boolean` | `true` | Booleano |
| `notificationsEnabled` | `boolean` | `false` | Booleano |
| `theme` | `ThemeMode` | `'dark'` (o preferencia del sistema en arranque inicial) | `'dark' \| 'light'` |

### 2.4 `AppState` (Documento raíz en `localStorage`)

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `version` | `number` | Siempre `1` (`SCHEMA_VERSION`) |
| `tasks` | `Task[]` | Colección de tareas Kanban |
| `pomodoroHistory` | `PomodoroSession[]` | Historial cronológico de sesiones |
| `settings` | `Settings` | Configuración actual del usuario |
| `activeTaskId` | `string \| null` | ID de la tarea vinculada al temporizador o `null` |

### 2.5 `TodayStats` (Proyección calculada)

| Campo | Tipo | Cálculo |
| --- | --- | --- |
| `dateKey` | `string` | Fecha local consultada (`YYYY-MM-DD`) |
| `completedPomodoros` | `number` | Cantidad de sesiones en `pomodoroHistory` con `dateKey` coincidente y `mode === 'work'` |
| `focusMinutes` | `number` | Suma de `durationMinutes` de las sesiones `'work'` de `dateKey` |
| `tasksDoneToday` | `number` | Cantidad de tareas actualmente en estado `'done'` |
| `dailyGoal` | `number` | Valor vigente de `settings.dailyGoal` |
| `sessionsToday` | `PomodoroSession[]` | Lista de sesiones registradas para `dateKey` |

### 2.6 `PomodoroEngineState` (Estado en memoria del motor)

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `mode` | `PomodoroMode` | Modo actual (`'work' \| 'shortBreak' \| 'longBreak'`) |
| `status` | `PomodoroRunStatus` | Estado de ejecución (`'idle' \| 'running' \| 'paused'`) |
| `remainingSeconds` | `number` | Segundos restantes enteros `>= 0` |
| `totalSeconds` | `number` | Duración total en segundos del modo activo |
| `completedWorkInCycle` | `number` | Contador de sesiones de enfoque completadas en el ciclo actual (`0..longBreakInterval - 1`) |

---

## 3. Reglas de Inicialización, Migración y Recuperación

1. **Clave ausente (`getItem('kanban_pomodoro_v1')` retorna `null` o `undefined`)**:
   - Se siembran exactamente **3 tareas de ejemplo en español** distribuidas en `'todo'`, `'in-progress'` y `'done'`, con `activeTaskId` apuntando a la tarea en `'in-progress'` (o `null` si se reinicia sin semilla), y se persiste inmediatamente.
   - En navegador, si la clave está ausente al arrancar la aplicación y `window.matchMedia('(prefers-color-scheme: light)').matches` es verdadero, la UI inicializa/sincroniza el tema claro de forma coherente respetando la preferencia del sistema sin romper la lógica pura en Node.js.
2. **Clave presente con estado vacío (`tasks: []`)**:
   - Se preserva `tasks: []` íntegramente; nunca se vuelven a sembrar las tareas de ejemplo.
3. **JSON corrupto, primitivo o arreglo raíz**:
   - `loadInitialState()` captura el fallo, recupera al estado vacío seguro (`createEmptyState()`) y lo persiste bajo `kanban_pomodoro_v1`.
4. **Integridad referencial**:
   - Si `activeTaskId` guardado no existe dentro de `tasks`, se normaliza a `null`.
   - Al eliminar una tarea (`deleteTask(id)`), si `activeTaskId === id`, se limpia a `null` y se reindexa `order` (`0..n-1`) en la columna afectada.
   - Al completar una sesión de `'work'` con `taskId` existente, `completedPomodoros` de dicha tarea se incrementa en `1` y se actualiza su `updatedAt`.

---

## 4. Transiciones de Estado

### 4.1 Ciclo de ejecución del temporizador

```text
  [idle] --start()--> [running] --pause()--> [paused] --start()--> [running]
    ^                     |                                             |
    |                     +---(remainingSeconds == 0 / sync())----------+
    |                                       |
    +---reset() / setMode() / skip() <------+ (registra sesión y avanza modo)
```

### 4.2 Transición automática de modo al completar sesión

- Si `completedMode === 'work'`:
  - Incrementa `completedWorkInCycle` en `1`.
  - Si `completedWorkInCycle >= settings.longBreakInterval`: siguiente modo = `'longBreak'` y reinicia `completedWorkInCycle = 0`.
  - En caso contrario: siguiente modo = `'shortBreak'`.
- Si `completedMode === 'shortBreak'` o `'longBreak'`:
  - Siguiente modo = `'work'`.
  - Si `completedMode === 'longBreak'`, asegura `completedWorkInCycle = 0`.
