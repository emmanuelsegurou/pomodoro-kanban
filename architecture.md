# Arquitectura – Tablero Kanban + Pomodoro

Este documento describe la arquitectura técnica de **Tablero Kanban + Pomodoro** en `c:\Proyectos_software\PomodoroKanban`, migrada desde la aplicación de referencia en `C:\Proyectos_software\Prueba Swarm` (mantenida estrictamente en solo lectura) hacia **React 19 + TypeScript estricto + Vite**.

---

## 1. Principios y stack técnico

- **Dependencias mínimas (`RNF-07`)**: `package.json` declara únicamente `react` (`^19.0.0`) y `react-dom` (`^19.0.0`) en `dependencies`, sin librerías externas de estado, enrutamiento ni frameworks CSS.
- **Tipado estricto**: `tsconfig.json` habilita `strict: true`, `noUncheckedIndexedAccess: true` y `noImplicitAny: true`. `eslint.config.js` prohíbe `@typescript-eslint/no-explicit-any` y `console.*` (`error`), y `.prettierrc` + `.gitattributes` estandarizan formato con saltos `LF`.
- **Compilación y pruebas**: `vite.config.ts` usa `@vitejs/plugin-react`; `vitest.config.ts` configura `environment: 'node'` sobre `tests/unit/**/*.test.ts`.

---

## 2. Arquitectura modular

```text
c:\Proyectos_software\PomodoroKanban\
├── index.html                  # Documento raíz (<html lang="es" data-theme="dark">, #root, /src/main.tsx)
├── src/
│   ├── main.tsx                # Punto de entrada React (según specs/001-kanban-pomodoro-migration/plan.md)
│   ├── App.tsx                 # Orquestación de layout, modales y toasts (plan.md)
│   ├── core/                   # Núcleo de dominio y servicios desacoplados del renderizado UI
│   │   ├── state.ts            # Store persistente kanban_pomodoro_v1 y reglas de recuperación
│   │   ├── pomodoro.ts         # Motor puro del temporizador Pomodoro y funciones puras
│   │   ├── audio.ts            # Síntesis Web Audio API, desbloqueo por gesto y vibración fallback
│   │   └── notifications.ts    # Wrapper seguro sobre Notification API del navegador
│   ├── hooks/                  # Adaptadores de ciclo de vida y suscripción para React
│   │   ├── useStore.ts         # Suscripción mediante React.useSyncExternalStore
│   │   ├── usePomodoro.ts      # Integración motor + visibilitychange/focus + audio/notificaciones
│   │   └── useKeyboardShortcuts.ts # Atajos globales Espacio y R con exclusión de inputs/modales
│   ├── components/             # Componentes UI desacoplados basados en props
│   │   ├── KanbanBoard.tsx     # Tablero de 3 columnas, filtros, búsqueda y métricas rápidas
│   │   ├── TaskCard.tsx        # Tarjeta accesible con drag & drop, prioridad y controles por teclado
│   │   ├── TaskModal.tsx       # Modal accesible de creación/edición de tareas
│   │   ├── PomodoroSidebar.tsx # Reloj tabular-nums, modos, progreso, tarea activa y aria-live
│   │   ├── SessionHistory.tsx  # Métricas diarias (TodayStats) e historial Hoy / Todas
│   │   ├── SettingsModal.tsx   # Modal accesible de preferencias persistentes y permisos
│   │   └── ToastContainer.tsx  # Avisos visuales in-app (#toast-container, aria-live="polite")
│   └── styles/                 # CSS puro modular sin dependencias ni !important innecesarios
│       ├── tokens.css          # Variables CSS compartidas para [data-theme="dark" | "light"]
│       ├── global.css          # Reset accesible, :focus-visible, tipografía, .app-shell, reduced-motion
│       └── components.css      # Estilos responsive mobile-first (320px–1440px+)
└── tests/
    └── unit/
        ├── state.test.ts       # Pruebas unitarias de src/core/state.ts (11 casos)
        └── pomodoro.test.ts    # Pruebas unitarias de src/core/pomodoro.ts (12 casos)
```

### Responsabilidades por capa

1. **`src/core/` (Dominio y servicios)**:
   - `state.ts` y `pomodoro.ts` no importan `react` ni dependen de APIs del DOM (`document` o `window`), por lo que se ejecutan directamente en Node.js con Vitest.
   - `audio.ts` y `notifications.ts` encapsulan las APIs del navegador (`AudioContext`/`webkitAudioContext`, `navigator.vibrate`, `Notification`) con detección defensiva y retorno seguro sin lanzar excepciones.
2. **`src/hooks/` (Enlace con React)**:
   - `useStore.ts`, `usePomodoro.ts` y `useKeyboardShortcuts.ts` conectan el estado externo, temporizadores, eventos de ventana (`visibilitychange`, `focus`, `keydown`) y callbacks hacia la vista.
3. **`src/components/` (Presentación accesible)**:
   - Los 7 componentes reciben datos y callbacks por props, evitando acoplamiento directo con `localStorage` o motores imperativos.
4. **`src/styles/` (Sistema visual)**:
   - `tokens.css` centraliza las 23 variables CSS de tema (`--bg-app`, `--bg-surface`, `--bg-elevated`, `--bg-subtle`, `--text-primary`, `--text-secondary`, `--border-color`, `--border-strong`, `--radius-sm`, `--radius-md`, `--radius-lg`, `--accent`, `--accent-hover`, `--accent-contrast`, `--success`, `--warning`, `--danger`, `--font-display`, `--font-body`, `--shadow-sm`, `--shadow-md`, `--ease-out-expo`, `--ease-spring`).
   - `global.css` define la rejilla `.app-shell` (1 columna de `320px` a `960px` y 2 columnas `minmax(0, 1fr) 380px` desde `961px`), jerarquía tipográfica de 3 niveles y `@media (prefers-reduced-motion: reduce)`.

---

## 3. Separación lógica pura vs UI y preservación del contrato `kanban_pomodoro_v1`

La referencia original en `C:\Proyectos_software\Prueba Swarm` (`CONTRACT.md`, `js/state.js`, `js/pomodoro.js`) se mantuvo estrictamente en solo lectura. Para evitar regresiones, `src/core/state.ts` y `src/core/pomodoro.ts` conservan íntegramente el contrato de datos y API:

### Persistencia y esquema `kanban_pomodoro_v1` (`src/core/state.ts`)

- **Constantes y clave**: `STORAGE_KEY = 'kanban_pomodoro_v1'`, `SCHEMA_VERSION = 1`, `TASK_STATUSES = ['todo', 'in-progress', 'done']`, `TASK_PRIORITIES = ['low', 'medium', 'high']`, `POMODORO_MODES = ['work', 'shortBreak', 'longBreak']` y `DEFAULT_SETTINGS`.
- **Estructura `AppState`**: `{ version, tasks, pomodoroHistory, settings, activeTaskId }`, junto con los tipos `Task`, `PomodoroSession`, `Settings` y la proyección `TodayStats`.
- **Adaptador de almacenamiento**: `resolveStorage(customStorage?)` prioriza un `StorageLike` inyectado (útil para aislar pruebas en `tests/unit/state.test.ts`), usa `globalThis.localStorage` en navegador si es accesible y cae automáticamente a `createMemoryStorage()` en Node.js o entornos restringidos.
- **API completa de 16 métodos (`KanbanPomodoroStore`)**: `getState`, `getTasks`, `getTaskById`, `createTask`, `updateTask`, `moveTask`, `deleteTask`, `getActiveTaskId`, `setActiveTaskId`, `recordPomodoroSession`, `getPomodoroHistory`, `getTodayStats`, `getSettings`, `updateSettings`, `subscribe` y `resetState`.
- **Reglas de inicialización, recuperación e integridad**:
  1. **Clave ausente (`null` o `undefined`)**: `loadInitialState()` invoca `createSeedState()`, sembrando 3 tareas de ejemplo en español (`task_seed_1` en `'todo'`, `task_seed_2` en `'in-progress'` y `task_seed_3` en `'done'`) con `activeTaskId = 'task_seed_2'`. Solo cuando se usa `globalThis.localStorage` del navegador (sin `customStorage` inyectado), `resolveInitialTheme()` consulta `globalThis.matchMedia?.('(prefers-color-scheme: light)').matches`.
  2. **Clave presente con `tasks: []`**: `normalizeState()` preserva el arreglo vacío y nunca vuelve a sembrar ejemplos.
  3. **JSON corrupto, primitivo o arreglo raíz**: `loadInitialState()` captura el error, genera `createEmptyState()` y lo persiste bajo `kanban_pomodoro_v1`.
  4. **Integridad referencial**: `normalizeState()` limpia `activeTaskId` a `null` si la tarea no existe; `deleteTask(id)` limpia `activeTaskId` si coincidía y reindexa `order` (`0..n-1`) en la columna afectada; `recordPomodoroSession()` incrementa `completedPomodoros` únicamente cuando `mode === 'work'` y `taskId` corresponde a una tarea existente.

### Contratos de DOM, estilos y motor puro

- **DOM y tema**: `index.html` declara `<html lang="es" data-theme="dark">` y `#root`; `KanbanBoard.tsx` usa `<main id="kanban-app">`, `PomodoroSidebar.tsx` usa `<aside id="pomodoro-sidebar-root">` y `ToastContainer.tsx` usa `<div id="toast-container" aria-live="polite" aria-atomic="true">`.
- **Motor puro (`src/core/pomodoro.ts`)**: exporta `formatTime`, `shouldLongBreak`, `nextMode` y `createPomodoroEngine`. `updateSettings()` actualiza `totalSeconds` y `remainingSeconds` inmediatamente solo cuando `status === 'idle'`, preservando los tiempos de una sesión activa o en pausa.

---

## 4. Flujos de datos críticos

### 4.1 Suscripción de React con `useSyncExternalStore` (`src/hooks/useStore.ts`)

`store.getState()` devuelve un `deepClone(state)` en cada llamada para evitar mutaciones accidentales desde el exterior. Si `useSyncExternalStore` invocara directamente `targetStore.getState()` como `getSnapshot`, cada render recibiría una referencia nueva (`Object.is` falso) y dispararía un bucle infinito de renderizados.

Para preservar la copia segura de `state.ts` sin romper React:

1. `createStoreSubscription(targetStore)` inicializa `cachedSnapshot = targetStore.getState()`.
2. `subscribe(onStoreChange)` se suscribe a `targetStore.subscribe((nextState) => { cachedSnapshot = nextState; onStoreChange(); })`.
3. `getSnapshot()` retorna `cachedSnapshot`, manteniendo estabilidad referencial entre mutaciones reales del store.
4. `useStore` memoriza `storeSubscription` por `[targetStore]`, deriva `todayStats` con `useMemo` cuando cambia `state` y expone callbacks tipados estables.

```text
Acción UI (p. ej. createTask / moveTask / recordPomodoroSession)
   │
   ▼
store (src/core/state.ts) ──► persist(localStorage 'kanban_pomodoro_v1')
   │
   └──► notify(deepClone(state))
           │
           ▼
    useStore.ts: cachedSnapshot = nextState; onStoreChange()
           │
           ▼
    useSyncExternalStore ──► re-render controlado de componentes React
```

### 4.2 Compensación contra throttling en segundo plano (`pomodoro.ts` + `usePomodoro.ts`)

Los navegadores reducen la frecuencia de `setInterval` en pestañas ocultas o minimizadas. Para evitar desviaciones:

1. **`nowFn` y marca de fin (`src/core/pomodoro.ts`)**: `createPomodoroEngine` recibe `nowFn = () => Date.now()` (inyectable para pruebas deterministas en `tests/unit/pomodoro.test.ts`). Al llamar `start()`, calcula `endTimeMs = nowFn() + remainingSeconds * 1000` y genera un `activeSessionToken` incremental (`sessionSequence`).
2. **Cálculo en `step()` y `sync()`**:
   - En cada tick (`step()`), calcula `clockRemaining = Math.max(0, Math.ceil((endTimeMs - nowFn()) / 1000))` y aplica `Math.max(0, Math.min(remainingSeconds - 1, clockRemaining))`.
   - El método `sync()` recalcula `recalculated = Math.max(0, Math.ceil((endTimeMs - nowFn()) / 1000))` cuando `status === 'running'`: si `recalculated > 0` y difiere de `remainingSeconds`, sincroniza el estado y emite `onTick`/`onStateChange`; si es `0`, ejecuta `completeSession(token)`.
3. **Idempotencia de finalización**: `completeSession(token)` valida `status === 'running' && activeSessionToken === token` e invalida de inmediato `activeSessionToken = null` y `endTimeMs = null` antes de disparar `onSessionComplete` y `nextMode()`, garantizando que una sesión nunca se registre dos veces aunque coincidan `sync()` y un tick tardío.
4. **Eventos de primer plano (`src/hooks/usePomodoro.ts`)**: un `useEffect` registra `document.addEventListener('visibilitychange', handleForegroundSync)` (ignorando `document.visibilityState === 'hidden'`) y `window.addEventListener('focus', handleForegroundSync)` para invocar `engine.sync()` en cuanto el usuario regresa a la pestaña.

### 4.3 Web Audio API con desbloqueo por gesto de usuario (`src/core/audio.ts`)

- **Sin archivos externos**: `synthesizeSoftBell(ctx)` genera un acorde suave (`523.25 Hz`, `659.25 Hz`, `783.99 Hz`) con osciladores `sine` y envolvente exponencial en `GainNode`.
- **Desbloqueo por gesto**: `unlockAudio()` crea o reanuda el `AudioContext` compartido (`AudioContext` o `webkitAudioContext`). En `usePomodoro.ts`, `start()` invoca `void unlockAudio()` dentro del evento de interacción del usuario para cumplir la política de autoplay.
- **Disparo exclusivo y respaldo**: `playCompletionSound({ enabled, vibrateFallback })` se invoca únicamente en `onSessionComplete` (nunca en `pause()` o `reset()`). Si `enabled === false`, retorna `{ played: false, fallbackUsed: 'none' }` sin vibrar. Si el audio no está desbloqueado o falla, intenta `navigator.vibrate([180, 80, 180])` de forma segura sin lanzar excepciones.

### 4.4 Notificaciones del sistema, fallback toast y anuncios `aria-live` (`notifications.ts`, `ToastContainer.tsx`, `PomodoroSidebar.tsx`)

- **`src/core/notifications.ts`**: `getNotificationPermission()` retorna `NotificationPermission | 'unsupported'`; `requestNotificationPermission()` solicita autorización explícita sin propagar errores; `notifySessionComplete({ title, body, enabled })` crea `new Notification(...)` únicamente si `enabled === true` y el permiso es `'granted'`, devolviendo `false` en caso contrario.
- **Respaldo visual (`ToastContainer.tsx`)**: al completar una sesión, `usePomodoro.ts` siempre emite `onFeedback({ message, type: 'success' })` para que el contenedor `#toast-container` (`aria-live="polite"`, `aria-atomic="true"`) muestre el aviso visual con `role="status"` (o `role="alert"` para errores) y botón accesible de cierre, independientemente de si la Notification API está permitida o disponible.
- **Lectores de pantalla sin ruido**: `usePomodoro.ts` actualiza `liveAnnouncement` solo en transiciones relevantes (inicio, reanudación, pausa, reinicio, salto, cambio de modo y fin de sesión), y `PomodoroSidebar.tsx` lo expone en `<div className="sr-only" aria-live="polite" aria-atomic="true">` separado del reloj visual `tabular-nums`.

### 4.5 Atajos globales de teclado (`src/hooks/useKeyboardShortcuts.ts`)

- Registra un listener `keydown` en `window` cuando `enabled` es `true`.
- **`Space`** (`event.code === 'Space' || event.key === ' '`) alterna inicio/pausa (`onToggleRun`) y **`R`** (`event.key === 'r' || event.key === 'R'`) reinicia el modo actual (`onReset`).
- Ignora repeticiones (`event.repeat`), modificadores (`ctrlKey`, `metaKey`, `altKey`), eventos ya prevenidos, cualquier foco u origen en `INPUT`, `TEXTAREA`, `SELECT`, `BUTTON`, `A` o `[contenteditable]`, y cualquier diálogo abierto (`hasOpenDialog()` detecta `[role="dialog"]:not([hidden]):not([aria-hidden="true"])`).
