# Retrospectiva

Este documento recoge la retrospectiva del proceso de migración y desarrollo de **Tablero Kanban + Pomodoro** siguiendo la plantilla §15 de `taller-pomodoro-agentico.md`.

## Qué funcionó

- **Especificación previa con Spec Kit**: definir `spec.md`, `plan.md`, `data-model.md`, `contracts/core-contracts.md` y `tasks.md` antes de escribir código permitió fijar el esquema `kanban_pomodoro_v1`, los 16 métodos de `KanbanPomodoroStore` y las firmas de hooks/componentes sin ambigüedades.
- **Ejecución por fases con compuertas de verificación**: separar el trabajo en Fase 1 (`feat/setup`), Fase 2 (`feat/core-state`), Fases 3–4 (`feat/ui-pomodoro` y `feat/ui-kanban`) y Fase 5 (`feat/polish-docs`), con un agente `@verifier` independiente tras cada fase, aseguró bases estables antes de construir la UI.
- **Propiedad exclusiva de archivos en el enjambre**: asignar conjuntos disjuntos de archivos a cada agente (`@setup-core`, `@vitest-cfg`, `@lint-format`, `@html-tokens`, `@core-state`, `@core-pomodoro`, `@hook-store`, `@test-state`, `@test-pomodoro`, `@pomo-hooks`, `@ui-pomodoro`, `@ui-kanban`, `@app-integrator`, `@docs-main`, `@docs-arch`) evitó colisiones de edición simultánea.
- **Núcleo puro y pruebas rápidas en Node.js**: mantener `src/core/state.ts` y `src/core/pomodoro.ts` sin dependencias del DOM permitió validar 23 pruebas unitarias en Vitest (`11` en `tests/unit/state.test.ts` y `12` en `tests/unit/pomodoro.test.ts`) en menos de medio segundo, incluyendo la simulación de 5 minutos en segundo plano mediante `nowFn` + `sync()`.
- **Disciplina de calidad desde el setup**: activar TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitAny`) y reglas ESLint contra `any` y `console.*` desde `T002`–`T004` evitó acumular deuda técnica.

## Qué no funcionó

- **Desajuste de finales de línea (`CRLF` vs `LF`) en Windows**: al finalizar Fase 2, `npm run format:check` falló sobre 11 archivos porque `core.autocrlf=true` en Git convivió inicialmente sin un `.gitattributes` que fijara `eol=lf`, mientras `.prettierrc` exigía `"endOfLine": "lf"`. Fue necesario crear una tarea correctiva (`@eol-fix`) para añadir `.gitattributes` y normalizar todos los archivos.
- **Ejecución incompleta de Prettier en algunas subtareas de Fase 1**: `eslint.config.js` y `src/styles/tokens.css` quedaron inicialmente sin formatear tras reportar el cierre de `T004` y `T005`, lo que obligó a una ronda extra de formato antes de aprobar Fase 1.
- **Cobertura automatizada limitada a lógica pura**: Vitest está configurado en `environment: 'node'` (`vitest.config.ts`) solo para `tests/unit/**/*.test.ts`, por lo que las interacciones DOM de React (drag & drop, trampas de foco en `TaskModal`/`SettingsModal`, atajos `useKeyboardShortcuts` y renderizado en `320px`–`1440px+`) no cuentan con pruebas automatizadas de navegador en esta iteración.
- **Documentación en paralelo con integración final**: redactar `architecture.md` y `retro.md` en paralelo con la integración de `App.tsx`/`main.tsx` y la auditoría `T024` impide incluir en esta retrospectiva métricas finales de `npm run build` o puntuaciones reales de Lighthouse hasta cerrar `T028`.

## Qué haría distinto

- **Crear `.gitattributes` (`* text=auto eol=lf`) en `T001`**, antes de generar cualquier archivo fuente o de configuración, para eliminar desde el inicio discrepancias `CRLF`/`LF` en Windows.
- **Exigir verificación local por tarea antes de reportar `[done]`**: incluir `npx prettier --check <archivo>` y `npx eslint <archivo>` como comprobación obligatoria dentro de cada brief individual para evitar rondas correctivas en el tablero.
- **Agregar pruebas automatizadas de UI y accesibilidad**: incorporar pruebas de componentes (por ejemplo con React Testing Library o Playwright + `@axe-core/playwright`) para verificar automáticamente foco en modales, atajos de teclado y ausencia de desbordamiento horizontal entre `320px` y `1440px`.
- **Secuenciar los entregables documentales tras el build final (`T024`)**: dejar `T025`–`T027` justo después de la integración y auditoría para documentar también la verificación completa de `App.tsx`, `main.tsx` y los resultados de Lighthouse.

## Aprendizajes sobre trabajar con el agente

- **Spec Kit potencia al enjambre de agentes**: disponer de `.specify/memory/constitution.md`, `data-model.md` y `contracts/core-contracts.md` funcionó como un contrato compartido entre agentes que nunca compartieron contexto directo, haciendo que `useStore.ts`, `usePomodoro.ts` y los 7 componentes en `src/components/` encajaran por interfaz.
- **La coordinación por tablero de mensajes necesita contratos precisos**: los briefs con alcance explícito (_qué archivos posees_, _qué referencia no tocar_, _qué comandos validar_) redujeron el retrabajo y mantuvieron intacta la carpeta de solo lectura `C:\Proyectos_software\Prueba Swarm`.
- **Separar implementación y verificación detecta fallos reales**: contar con `@verifier` ejecutando checks reales en el workspace permitió detectar a tiempo problemas transversales como el de `CRLF`/`LF` y verificar que `useSyncExternalStore` no introdujera bucles por `deepClone`.
- **Anticipar casos borde en la fase de diseño (`research.md`) ahorra correcciones**: resolver por diseño el throttling de `setInterval` (`nowFn` + `sync()`), el bloqueo de autoplay en Web Audio (`unlockAudio` en gesto) y el fallback de `Notification` hacia `ToastContainer` evitó bugs clásicos de aplicaciones Pomodoro.

## Próximos pasos (si continuara)

- Ejecutar la validación integral de `T028` (`npx tsc --noEmit`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run build`) y recorrer los escenarios de `specs/001-kanban-pomodoro-migration/quickstart.md` sobre `npm run preview`.
- Auditar la aplicación compilada con **axe DevTools** y **Lighthouse** en móvil y escritorio (`320px`, `375px`, `768px`, `1024px`, `1440px`) para confirmar puntuaciones ≥ 90 y cero errores críticos.
- Añadir pruebas E2E automatizadas (Playwright) para flujos críticos: drag & drop, navegación por teclado, persistencia tras recarga y recuperación de `kanban_pomodoro_v1`.
- Incorporar exportación e importación manual en JSON de `kanban_pomodoro_v1` para respaldar tareas e historial entre dispositivos.
- Publicar el build estático generado en `dist/` mediante HTTPS en GitHub Pages, Vercel o Cloudflare Pages.
