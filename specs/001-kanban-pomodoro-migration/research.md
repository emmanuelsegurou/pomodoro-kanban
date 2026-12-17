# Investigación Técnica y Decisiones de Arquitectura: Migración Tablero Kanban + Pomodoro

**Feature**: `001-kanban-pomodoro-migration`  
**Fecha**: 2026-12-17  
**Referencia de solo lectura**: `C:\Proyectos_software\Prueba Swarm`

Este documento consolida las decisiones técnicas de Fase 0 para migrar la aplicación Tablero Kanban + Pomodoro desde Vanilla JS hacia React + Vite + TypeScript estricto, respetando la constitución del proyecto y los criterios de `taller-pomodoro-agentico.md`.

---

## 1. Stack principal y cumplimiento de cero dependencias innecesarias

- **Decisión**: Utilizar **React 19 + ReactDOM 19** como únicas dependencias de producción, junto con **Vite**, **TypeScript** (`strict: true`, `noUncheckedIndexedAccess: true`), **ESLint** (`@typescript-eslint`), **Prettier** y **Vitest** como herramientas de desarrollo y verificación.
- **Justificación**:
  - React permite componer los 7 componentes solicitados (`KanbanBoard`, `TaskCard`, `TaskModal`, `PomodoroSidebar`, `SettingsModal`, `SessionHistory`, `ToastContainer`) con aislamiento de responsabilidades y manejo predecible de modales y foco.
  - TypeScript estricto sin `any` garantiza el cumplimiento del contrato `kanban_pomodoro_v1` (`CONTRACT.md`) en tiempo de compilación.
  - Vite genera un bundle estático ligero y reproducible desplegable en GitHub Pages, Vercel o Cloudflare Pages (`RNF-08`), favoreciendo puntuaciones Lighthouse ≥ 90 (`RNF-03`).
  - Se evita Redux, Zustand, React Router, Tailwind CSS o librerías de iconos/componentes externas para respetar el Principio V de la Constitución y `RNF-07`.
- **Alternativas consideradas**:
  - *Vanilla JS directo*: menor costo de dependencias, pero obliga a gestionar manualmente sincronización DOM, limpieza de listeners y tipado en tiempo de ejecución.
  - *React + Redux/Zustand + Tailwind CSS*: añade peso de dependencias externas injustificado para una SPA local de un único usuario.

---

## 2. Integración del store externo (`src/core/state.ts`) con `useSyncExternalStore`

- **Decisión**: Migrar `js/state.js` a `src/core/state.ts` manteniendo exactamente la API y semántica de `CONTRACT.md` (incluido `store.getState()` que retorna una copia segura para evitar mutaciones externas). En el hook `src/hooks/useStore.ts`, mantener una referencia de snapshot cacheada que se actualiza únicamente cuando `store.subscribe(...)` notifica un cambio, y entregar esa referencia estable a `React.useSyncExternalStore`.
- **Justificación**:
  - `React.useSyncExternalStore(subscribe, getSnapshot)` requiere que `getSnapshot()` devuelva la misma referencia (`Object.is`) si el estado no ha cambiado; si devolviera `deepClone(state)` en cada lectura provocaría un bucle infinito de renderizado.
  - Envolver la referencia estable en `useStore` permite conservar intacta la seguridad defensiva de `store.getState()` descrita en `CONTRACT.md` y reutilizar exactamente el mismo motor de estado en Node/Vitest y en React.
- **Alternativas consideradas**:
  - *Modificar `store.getState()` para devolver el objeto interno sin clonar*: rompería el contrato de copia segura frente a mutaciones accidentales en pruebas o consumidores externos.
  - *`useState` + `useEffect`*: susceptible a desincronización (*tearing*) entre componentes y actualizaciones antes del montaje del efecto.

---

## 3. Precisión del temporizador Pomodoro ante throttling en segundo plano

- **Decisión**: Migrar `createPomodoroEngine` desde `js/pomodoro.js` a `src/core/pomodoro.ts` manteniendo su interfaz (`start`, `pause`, `reset`, `skip`, `setMode`, `updateSettings`, `getState`, `destroy`) y añadiendo:
  1. Dependencia inyectable de reloj `nowFn = () => Date.now()` para pruebas deterministas en Vitest.
  2. Cálculo de `endTimeMs` al iniciar/reanudar y método `sync()` que recalcula `remainingSeconds = Math.max(0, Math.ceil((endTimeMs - nowFn()) / 1000))` para evitar deriva cuando los navegadores limitan `setInterval` a 1 ejecución por minuto (o más) en pestañas inactivas.
  3. Guardia idempotente de finalización para garantizar que, aunque `sync()` o un tick tardío detecten `remainingSeconds === 0`, cada sesión se registre exactamente una vez.
  4. Exportación explícita de funciones puras testables: `formatTime`, `nextMode`, `shouldLongBreak`.
  5. En `src/hooks/usePomodoro.ts`, invocar `engine.sync()` en los eventos `document` `visibilitychange` y `window` `focus`.
- **Justificación**: Resuelve el error común documentado en `taller-pomodoro-agentico.md` (§8.7: `setInterval` throttleado en background) y satisface `SC-003` (desviación ≤ ±1s tras 5 minutos en segundo plano).
- **Alternativas consideradas**:
  - *Web Worker dedicado*: introduce complejidad de empaquetado/mensajería innecesaria cuando el cálculo por marca de tiempo `Date.now()` al despertar o en cada tick ya ofrece precisión de segundo.
  - *Decremento fijo `-1` en `setInterval`*: falla gravemente en pestañas en segundo plano o dispositivos suspendidos.

---

## 4. Audio (Web Audio API), notificaciones y respaldos accesibles

- **Decisión**:
  - Crear `src/core/audio.ts` usando **Web Audio API** para sintetizar una campana/tono suave sin requerir archivos MP3/WAV externos (cero activos pesados ni riesgo de fallos de red).
  - Desbloquear/crear o reanudar `AudioContext` exclusivamente dentro de gestos de usuario (al pulsar Iniciar o el botón de prueba de sonido) para respetar la política de autoplay de navegadores.
  - Disparar el sonido únicamente en el evento de finalización natural de sesión (`onSessionComplete`) y nunca en `pause` o `reset`.
  - Si `soundEnabled` es `false` o el navegador bloquea/carece de Web Audio API, omitir el sonido sin lanzar excepciones y aplicar fallback con vibración (`navigator.vibrate?.([180, 80, 180])`) cuando esté disponible, además del toast visual in-app.
  - Crear `src/core/notifications.ts` para gestionar la **Notification API** con solicitud de permiso explícita únicamente por acción del usuario en configuración, mostrando siempre un toast in-app (`#toast-container`, `aria-live="polite"`) como canal principal/respaldo.
- **Justificación**: Cumple íntegramente `RF-04`, `RF-06`, §5.4 del taller y `FR-012` / `FR-013` de `spec.md`.
- **Alternativas consideradas**:
  - *Archivos de audio estáticos*: incrementan peso, requieren gestión de carga/errores y documentación de licencias externas.

---

## 5. Sistema de estilos, temas y accesibilidad WCAG 2.1 AA

- **Decisión**:
  - Estructurar estilos en CSS modular puro (`src/styles/tokens.css`, `src/styles/global.css`, `src/styles/components.css`) conservando todas las variables CSS (`--bg-app`, `--bg-surface`, `--bg-elevated`, `--bg-subtle`, `--text-primary`, `--text-secondary`, `--border-color`, `--border-strong`, `--radius-*`, `--accent`, `--accent-hover`, `--accent-contrast`, `--success`, `--warning`, `--danger`, `--font-display`, `--font-body`, `--shadow-*`, `--ease-*`) y el atributo `data-theme="dark" | "light"` en `<html>` definido en `CONTRACT.md`.
  - Respetar la paleta contrastada de la referencia (o ajuste mínimo para garantizar ≥ `4.5:1` en texto normal y ≥ `3:1` en componentes UI en ambos temas), con `font-variant-numeric: tabular-nums` en el reloj del temporizador y 3 niveles jerárquicos principales.
  - En primera ejecución sin preferencia guardada en `localStorage`, detectar `window.matchMedia('(prefers-color-scheme: light)')` para inicializar el tema de forma coherente antes de persistir un ajuste manual.
  - Soportar `@media (prefers-reduced-motion: reduce)` desactivando transiciones y animaciones intensas sin depender de `!important` salvo donde sea estrictamente necesario (evitándolo en reglas regulares de acuerdo con el taller §8.6).
  - Separar en `aria-live="polite"` los anuncios relevantes del temporizador (*"Sesión de enfoque iniciada"*, *"Temporizador en pausa"*, *"Sesión completada"*) del nodo visual del reloj (`MM:SS`) para no saturar lectores de pantalla cada segundo.
- **Alternativas consideradas**:
  - *CSS-in-JS o Tailwind*: añade dependencia innecesaria o clases utilitarias que oscurecen las variables semánticas de `CONTRACT.md`.

---

## 6. Atajos de teclado globales y manejo de modales

- **Decisión**:
  - Implementar `src/hooks/useKeyboardShortcuts.ts` para escuchar `keydown` a nivel de documento:
    - `Space` (`e.code === 'Space'`): alterna iniciar/pausar el temporizador.
    - `R` (`e.key.toLowerCase() === 'r'` sin modificadores `ctrlKey`/`metaKey`/`altKey`): reinicia el temporizador en el modo actual.
  - Ignorar automáticamente el atajo cuando un modal está abierto o cuando el foco está en elementos interactivos de entrada/control (`INPUT`, `TEXTAREA`, `SELECT`, `BUTTON`, `A`, `[contenteditable="true"]`) para que `Space`/`Enter` sigan activando botones enfocados nativamente y escribiendo en campos de texto sin conflictos.
  - Documentar visiblemente los atajos en una ayuda compacta dentro de `PomodoroSidebar`.
  - En `TaskModal` y `SettingsModal`, implementar cierre con `Escape`, retorno del foco al elemento disparador al cerrar y trampa de foco accesible (*focus containment*) mientras el modal está abierto.

---

## 7. Estrategia de pruebas unitarias, lint y formato

- **Decisión**:
  - Configurar `vitest.config.ts` en entorno `node` para ejecutar pruebas unitarias rápidas sobre `src/core/state.ts`, `src/core/pomodoro.ts` y utilidades puras (`tests/unit/state.test.ts`, `tests/unit/pomodoro.test.ts`).
  - Migrar y ampliar los casos existentes en `Prueba Swarm/tests/state.test.js` y `Prueba Swarm/tests/pomodoro.test.js`, añadiendo casos de compensación por `nowFn` ante saltos de tiempo en segundo plano, `nextMode`, `shouldLongBreak` y `formatTime`.
  - Configurar `eslint.config.js` (flat config) con reglas estrictas para TypeScript y React (`@typescript-eslint/no-explicit-any: "error"`, `react-hooks`, `jsx-a11y` opcional o reglas de accesibilidad/calidad, `no-console: "warn"`) y `.prettierrc` consistente.
