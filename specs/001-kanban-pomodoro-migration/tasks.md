---

description: "Lista de tareas ordenada por dependencias para la migración Tablero Kanban + Pomodoro"
---

# Tareas: Migración Tablero Kanban + Pomodoro

**Input**: Documentos de diseño en `/specs/001-kanban-pomodoro-migration/`  
**Prerequisites**: `plan.md` (obligatorio), `spec.md` (obligatorio), `research.md`, `data-model.md`, `contracts/core-contracts.md`, `quickstart.md`

**Tests**: Se incluyen tareas de pruebas unitarias para la lógica pura (`src/core/state.ts` y `src/core/pomodoro.ts`) conforme a la Constitución del proyecto y `taller-pomodoro-agentico.md`.

**Organization**: Tareas agrupadas en las 5 fases alineadas con las ramas Gitflow (`feat/setup`, `feat/core-state`, `feat/ui-pomodoro`, `feat/ui-kanban`, `feat/polish-docs`) y trazadas contra las historias de usuario (`US1`–`US6`).

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias bloqueantes entre sí)
- **[Story]**: Historia de usuario asociada (`US1`–`US6`) en las fases de UI/funcionalidad
- Cada tarea incluye la ruta exacta de los archivos objetivo en `c:\Proyectos_software\PomodoroKanban`
- `C:\Proyectos_software\Prueba Swarm` permanece estrictamente como referencia de solo lectura

---

## Fase 1: Setup del proyecto (`feat/setup`)

**Purpose**: Inicialización del proyecto React + Vite + TypeScript estricto, calidad de código, pruebas y tokens CSS base.

- [X] T001 Inicializar proyecto React 19 + Vite + TypeScript en `package.json` con `react` y `react-dom` como únicas dependencias de producción y scripts `dev`, `build`, `preview`, `test`, `lint`, `format` y `format:check`
- [X] T002 Configurar TypeScript en modo estricto (`strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitAny: true`) en `tsconfig.json` y crear configuración de build en `vite.config.ts`
- [X] T003 [P] Configurar Vitest en entorno `node` para pruebas unitarias de lógica pura en `vitest.config.ts`
- [X] T004 [P] Configurar ESLint flat config prohibiendo `@typescript-eslint/no-explicit-any` y `console.log` en `eslint.config.js`, junto con formato consistente en `.prettierrc`
- [X] T005 [P] Crear documento HTML base en `index.html` (`lang="es"`, `data-theme="dark"`, fuentes) y definir variables CSS de tema en `src/styles/tokens.css` preservando los tokens y valores de `C:\Proyectos_software\Prueba Swarm\CONTRACT.md`

**Checkpoint Fase 1**: El proyecto compila la configuración base, `lint` y `test` responden sin errores de configuración.

---

## Fase 2: Núcleo y estado (`feat/core-state`) — Prerrequisito Fundacional

**Purpose**: Migrar el núcleo de estado y motor Pomodoro en TypeScript puro sin acoplamiento al DOM, conectarlo a React mediante `useSyncExternalStore` y verificarlo con Vitest.

**⚠️ CRITICAL**: Ninguna fase de UI (`feat/ui-pomodoro` ni `feat/ui-kanban`) debe comenzar antes de completar y probar esta fase.

- [ ] T006 Implementar el store persistente en `src/core/state.ts` migrando `C:\Proyectos_software\Prueba Swarm\js\state.js` (solo lectura) con `STORAGE_KEY = 'kanban_pomodoro_v1'`, `SCHEMA_VERSION = 1`, detección de `globalThis.matchMedia?.('(prefers-color-scheme: light)').matches` únicamente cuando `kanban_pomodoro_v1` no existe en `localStorage` en entorno navegador (manteniendo `'dark'` por defecto en Node/Vitest o con `customStorage` inyectado), los 16 métodos de `contracts/core-contracts.md` y validaciones/reglas canónicas de `data-model.md` para `Task.id`, `Task.title`, `Task.description`, `Task.status`, `Task.priority`, `Task.estimatedPomodoros`, `Task.completedPomodoros`, `Task.order`, `Task.createdAt`, `Task.updatedAt`, `PomodoroSession.id`, `PomodoroSession.taskId`, `PomodoroSession.mode`, `PomodoroSession.durationMinutes`, `PomodoroSession.completedAt`, `PomodoroSession.dateKey`, `Settings.workMinutes`, `Settings.shortBreakMinutes`, `Settings.longBreakMinutes`, `Settings.longBreakInterval`, `Settings.dailyGoal`, `Settings.soundEnabled`, `Settings.notificationsEnabled`, `Settings.theme`, `AppState.version`, `AppState.tasks`, `AppState.pomodoroHistory`, `AppState.settings`, `AppState.activeTaskId`, `TodayStats.dateKey`, `TodayStats.completedPomodoros`, `TodayStats.focusMinutes`, `TodayStats.tasksDoneToday`, `TodayStats.dailyGoal` y `TodayStats.sessionsToday`
- [ ] T007 [P] Implementar el motor puro del temporizador en `src/core/pomodoro.ts` migrando `C:\Proyectos_software\Prueba Swarm\js\pomodoro.js` (solo lectura) con `createPomodoroEngine`, reloj inyectable `nowFn`, método `sync()` contra throttling en segundo plano, guardia idempotente de finalización, funciones puras `formatTime`, `nextMode`, `shouldLongBreak` y campos canónicos de `data-model.md` (`PomodoroEngineState.mode`, `PomodoroEngineState.status`, `PomodoroEngineState.remainingSeconds`, `PomodoroEngineState.totalSeconds`, `PomodoroEngineState.completedWorkInCycle`)
- [ ] T008 Crear el custom hook `src/hooks/useStore.ts` conectando `store.subscribe()` con `React.useSyncExternalStore` mediante snapshot cacheado referencialmente estable y exponiendo acciones tipadas y `todayStats` (depende de T006)
- [ ] T009 [P] Escribir pruebas unitarias completas del store en `tests/unit/state.test.ts` validando siembra inicial de 3 tareas en español, preservación de `tasks: []`, recuperación segura ante JSON corrupto, CRUD/reordenamiento/movimiento, limpieza de `activeTaskId` al eliminar tarea, `recordPomodoroSession` y `getTodayStats`
- [ ] T010 [P] Escribir pruebas unitarias completas del motor en `tests/unit/pomodoro.test.ts` cubriendo `formatTime`, `nextMode`, `shouldLongBreak`, transiciones de ciclo completo, `updateSettings` y compensación de 5 minutos en segundo plano mediante saltos de `nowFn` y `sync()`

**Checkpoint Fase 2**: `npm run test` pasa 100% sobre `src/core/state.ts` y `src/core/pomodoro.ts`, y el contrato `kanban_pomodoro_v1` queda verificado.

---

## Fase 3: UI Pomodoro (`feat/ui-pomodoro`) — Historias US2, US3, US4 y US5

**Goal**: Implementar el ciclo completo del temporizador Pomodoro con compensación en segundo plano, alertas sonoras Web Audio API desbloqueadas por gesto de usuario, notificaciones del sistema con respaldo in-app, atajos de teclado, configuración persistente e historial diario.

**Independent Test**:
- **US2**: Iniciar, pausar, reiniciar y saltar modos con tarea activa vinculada; confirmar incremento de `Task.completedPomodoros`, transición automática a descanso largo según intervalo y precisión ≤ ±1s tras cambiar de pestaña.
- **US3**: Verificar sonido solo al finalizar tras gesto previo, silencio persistente, fallback visual/vibración, atajos `Espacio` y `R` ignorados en inputs, y anuncios `aria-live="polite"` sin spam por segundo.
- **US4**: Modificar duraciones, intervalo, meta diaria, audio, notificaciones y tema en `SettingsModal`, recargar y comprobar persistencia y mensajes de error accesibles.
- **US5**: Completar sesiones y revisar métricas diarias e historial en `SessionHistory` tras recarga.

- [ ] T011 [P] [US3] Implementar servicio de audio con Web Audio API en `src/core/audio.ts` (`unlockAudio` únicamente tras gesto de usuario y `playCompletionSound` respetando silencio con respaldo de vibración cuando esté disponible)
- [ ] T012 [P] [US3] Implementar servicio de notificaciones en `src/core/notifications.ts` (`getNotificationPermission`, `requestNotificationPermission` y `notifySessionComplete` con respaldo seguro ante permiso denegado o no soportado)
- [ ] T013 [US2] Implementar hook `src/hooks/usePomodoro.ts` conectando `createPomodoroEngine`, `unlockAudio` al iniciar, `sync()` en `visibilitychange`/`focus`, registro automático de `PomodoroSession` vía `store.recordPomodoroSession`, invocación de `playCompletionSound`/`notifySessionComplete` y `liveAnnouncement` solo en cambios de estado clave (depende de T007, T008, T011, T012)
- [ ] T014 [P] [US3] Implementar hook `src/hooks/useKeyboardShortcuts.ts` para atajos `Espacio` (iniciar/pausar) y `R` (reiniciar) desactivados automáticamente cuando el foco está en campos editables, botones/enlaces o modales abiertos
- [ ] T015 [US2] Implementar componente `src/components/PomodoroSidebar.tsx` con elemento raíz `<aside id="pomodoro-sidebar-root">`, pestañas de modo (*Enfoque*, *Descanso corto*, *Descanso largo*) preservando foco, reloj `tabular-nums`, tarjeta de tarea activa vinculada, barra/anillo de progreso compatible con `prefers-reduced-motion`, región `aria-live="polite"`, controles de ejecución y leyenda visible de atajos `Espacio` y `R` (depende de T013, T014)
- [ ] T016 [P] [US5] Implementar componente `src/components/SessionHistory.tsx` mostrando estadísticas del día (`TodayStats.completedPomodoros`, `TodayStats.focusMinutes`, `TodayStats.tasksDoneToday`, progreso respecto a `TodayStats.dailyGoal`) junto con el historial reciente completo (`AppState.pomodoroHistory` y `TodayStats.sessionsToday` de `data-model.md`) con filtro **Hoy / Todas**, mostrando modo, hora/fecha, duración y tarea asociada
- [ ] T017 [P] [US4] Implementar modal accesible `src/components/SettingsModal.tsx` (`role="dialog"`, `aria-modal="true"`, cierre con `Escape`, retorno de foco y `<label>` asociados) para editar y validar `Settings.workMinutes`, `Settings.shortBreakMinutes`, `Settings.longBreakMinutes`, `Settings.longBreakInterval`, `Settings.dailyGoal`, `Settings.soundEnabled`, `Settings.notificationsEnabled` (con botón explícito de solicitud de permiso) y `Settings.theme` conforme a `data-model.md`

**Checkpoint Fase 3**: El módulo Pomodoro completo (temporizador, audio, notificaciones, atajos, configuración e historial) es funcional y comprobable de forma independiente.

---

## Fase 4: UI Kanban (`feat/ui-kanban`) — Historias US1, US3 y US4

**Goal**: Implementar el tablero Kanban interactivo de 3 columnas (*Por hacer*, *En progreso*, *Hecho*), creación/edición en modal accesible, drag & drop y movimiento por teclado, notificaciones toast in-app, tema claro/oscuro sincronizado con `<html>` y orquestación principal de la aplicación.

**Independent Test**:
- **US1 (MVP)**: En navegador limpio confirmar 3 tareas semilla en español; crear, editar, buscar/filtrar, reordenar y mover tareas entre columnas por drag & drop y por teclado; vincular/desvincular tarea activa; eliminar todas las tareas y verificar que tras recargar se preserva el tablero vacío.
- **US3/US4**: Confirmar toasts en `#toast-container` (`aria-live="polite"`), cambio de tema reflejado en `document.documentElement.dataset.theme` respetando `prefers-color-scheme` inicial cuando no exista preferencia guardada.

- [ ] T018 [P] [US1] Implementar tarjeta de tarea accesible en `src/components/TaskCard.tsx` mostrando `Task.title`, `Task.description`, `Task.priority`, progreso `Task.completedPomodoros`/`Task.estimatedPomodoros` (`data-model.md`), botón para vincular/desvincular al Pomodoro, arrastre HTML5 y botones accesibles por teclado para editar, mover de columna, reordenar y eliminar
- [ ] T019 [P] [US1] Implementar modal accesible de creación/edición de tareas en `src/components/TaskModal.tsx` (`role="dialog"`, `aria-modal="true"`, cierre con `Escape`, retorno de foco, `<label>` asociados) validando `Task.title`, `Task.description`, `Task.status`, `Task.priority` y `Task.estimatedPomodoros` conforme a `data-model.md`
- [ ] T020 [P] [US3] Implementar contenedor de notificaciones in-app en `src/components/ToastContainer.tsx` con elemento raíz `id="toast-container"`, renderizando avisos (`info`, `success`, `warning`, `error`) con botón de cierre accesible dentro de región `aria-live="polite"` y `aria-atomic="true"`
- [ ] T021 [US1] Implementar tablero Kanban en `src/components/KanbanBoard.tsx` con elemento raíz `<main id="kanban-app">`, cabecera, métricas rápidas del día, búsqueda y filtro por `Task.priority`, botón de nueva tarea, acceso rápido a cambio de tema/ajustes y 3 columnas (`Por hacer`, `En progreso`, `Hecho`) con soporte de reordenamiento y movimiento entre columnas por drag & drop y controles de teclado (depende de T018)
- [ ] T022 [P] [US4] Crear estilos base accesibles en `src/styles/global.css` (`:focus-visible`, `@media (prefers-reduced-motion: reduce)`, jerarquía tipográfica de 3 niveles, sin `!important` innecesarios) y estilos responsive mobile-first (`320px` a `1440px+`) en `src/styles/components.css` consumiendo las variables CSS de `src/styles/tokens.css`
- [ ] T023 [US1] Orquestar la aplicación completa en `src/App.tsx` (integrando `useStore`, `usePomodoro`, `useKeyboardShortcuts`, `KanbanBoard`, `PomodoroSidebar`, `TaskModal`, `SettingsModal`, `SessionHistory`, `ToastContainer` y sincronización de `document.documentElement.dataset.theme` respetando `prefers-color-scheme` en primera carga) y configurar el punto de entrada en `src/main.tsx` (depende de T015, T016, T017, T019, T020, T021, T022)

**Checkpoint Fase 4**: Flujo completo Kanban + Pomodoro integrado y operativo de extremo a extremo con persistencia en `kanban_pomodoro_v1`.

---

## Fase 5: Pulido, accesibilidad WCAG 2.1 AA, documentación y build (`feat/polish-docs`)

**Goal**: Garantizar cumplimiento WCAG 2.1 AA, experiencia responsive `320px`–`1440px+`, entregables documentales en español exigidos por `taller-pomodoro-agentico.md` y verificación final del build.

- [ ] T024 Auditar y ajustar accesibilidad WCAG 2.1 AA y responsive en `src/styles/tokens.css`, `src/styles/components.css` y `src/components/` verificando contraste `>= 4.5:1` (texto) y `>= 3:1` (UI), orden de tabulación sin trampas de foco, `aria-label` descriptivos y ausencia de scroll horizontal en `320px`, `375px`, `768px`, `1024px` y `1440px`
- [ ] T025 [P] Redactar `README.md` en español con visión del proyecto, stack, justificación de dependencias (`RNF-07`), instrucciones de instalación/ejecución/despliegue HTTPS, atajos de teclado, decisiones técnicas, checklist de accesibilidad y créditos a `time.fyi` y `Pomofocus`
- [ ] T026 [P] Redactar `requirements.md` y `design.md` en español siguiendo las plantillas de `taller-pomodoro-agentico.md` (§13 y §14) con tabla RF/RNF, paleta verificada, tipografía, layout y estado de accesibilidad
- [ ] T027 [P] Redactar `architecture.md` y `retro.md` en español documentando la arquitectura modular (`src/core/`, `src/hooks/`, `src/components/`), el flujo de datos `kanban_pomodoro_v1` y la retrospectiva del taller (§15)
- [ ] T028 Ejecutar verificación integral según `specs/001-kanban-pomodoro-migration/quickstart.md` (`npm run test`, `npm run lint`, `npm run format:check`, `npm run build`), comprobar que `C:\Proyectos_software\Prueba Swarm` permanece sin modificaciones y validar entregables listos para despliegue

---

## Dependencies & Execution Order

### Dependencias entre Fases (Gitflow)

- **Fase 1 (`feat/setup`)**: Sin dependencias — inicia inmediatamente.
- **Fase 2 (`feat/core-state`)**: Depende de Fase 1 — **BLOQUEA** las Fases 3 y 4.
- **Fase 3 (`feat/ui-pomodoro`)** y **Fase 4 (`feat/ui-kanban`)**: Dependen de completar la Fase 2. Sus componentes hoja (`T011`, `T012`, `T014`, `T016`, `T017`, `T018`, `T019`, `T020`, `T022`) pueden desarrollarse en paralelo tras Fase 2; `T023` (`src/App.tsx`) integra ambas fases.
- **Fase 5 (`feat/polish-docs`)**: Depende de completar las Fases 3 y 4.

### Dependencias entre Historias de Usuario (`spec.md`)

- **US1 (P1 — Tablero Kanban)**, **US2 (P1 — Temporizador)** y **US3 (P1 — Audio/Notificaciones/A11y)**: Dependen únicamente de Fase 2 (`feat/core-state`); se integran juntas en `T023`.
- **US4 (P2 — Configuración y Tema)** y **US5 (P2 — Historial y Estadísticas)**: Pueden implementarse en paralelo con US1/US2 una vez terminado `src/core/state.ts` y `useStore.ts`.
- **US6 (P3 — Responsive y Documentación del taller)**: Se consolida y verifica en Fase 4 (`T022`) y Fase 5 (`T024`–`T028`).

### Oportunidades de Paralelismo

- En **Fase 1**: `T003`, `T004` y `T005` pueden ejecutarse en paralelo tras `T001`–`T002`.
- En **Fase 2**: `T006` y `T007` avanzan en paralelo; luego `T009` y `T010` en paralelo junto con `T008`.
- En **Fase 3**: `T011`, `T012`, `T014`, `T016` y `T017` pueden desarrollarse en paralelo mientras se arma `T013` → `T015`.
- En **Fase 4**: `T018`, `T019`, `T020` y `T022` pueden desarrollarse en paralelo antes de `T021` y la integración final `T023`.
- En **Fase 5**: `T025`, `T026` y `T027` pueden redactarse en paralelo mientras o después de `T024`, cerrando con `T028`.

---

## Parallel Examples

### Paralelo en Fase 2 (`feat/core-state`)

```text
Paralelo A:
- T006: Migrar store persistente en src/core/state.ts
- T007: Migrar motor puro con nowFn y sync() en src/core/pomodoro.ts

Paralelo B (tras T006 y T007):
- T008: Hook useStore con useSyncExternalStore en src/hooks/useStore.ts
- T009: Pruebas unitarias en tests/unit/state.test.ts
- T010: Pruebas unitarias en tests/unit/pomodoro.test.ts
```

### Paralelo entre UI Pomodoro (Fase 3) y UI Kanban (Fase 4)

```text
Tras Fase 2:
- Rama feat/ui-pomodoro: T011 (audio.ts), T012 (notifications.ts), T014 (useKeyboardShortcuts.ts), T016 (SessionHistory.tsx), T017 (SettingsModal.tsx)
- Rama feat/ui-kanban:   T018 (TaskCard.tsx), T019 (TaskModal.tsx), T020 (ToastContainer.tsx), T022 (global.css + components.css)
```

---

## Implementation Strategy

### MVP Primero (Incremento P1 Core + Tablero + Temporizador)

1. Completar **Fase 1 (`feat/setup`)** (`T001`–`T005`).
2. Completar **Fase 2 (`feat/core-state`)** (`T006`–`T010`) y validar `npm run test` en verde.
3. Implementar núcleo visual P1 de **Fase 3** (`T011`–`T015`) y **Fase 4** (`T018`–`T023`).
4. **DETENERSE y VALIDAR MVP**: Probar tablero Kanban + temporizador vinculado + persistencia `kanban_pomodoro_v1` + accesibilidad por teclado.

### Entrega Incremental Gitflow

1. `feat/setup` → base Vite/TS/ESLint/Vitest lista.
2. `feat/core-state` → núcleo de dominio 100% cubierto por pruebas unitarias.
3. `feat/ui-pomodoro` → temporizador, audio Web Audio API, notificaciones, atajos, historial y ajustes.
4. `feat/ui-kanban` → tablero, modal de tareas, toasts, estilos responsive/temas y `App.tsx`.
5. `feat/polish-docs` → auditoría WCAG 2.1 AA, entregables en español (`README.md`, `requirements.md`, `design.md`, `architecture.md`, `retro.md`) y validación de build final.
