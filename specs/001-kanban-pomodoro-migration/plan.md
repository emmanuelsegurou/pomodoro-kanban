# Plan de Implementación: Migración Tablero Kanban + Pomodoro

**Branch**: `001-kanban-pomodoro-migration` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

**Input**: Especificación de funcionalidad en `/specs/001-kanban-pomodoro-migration/spec.md` y directrices arquitectónicas definidas por el usuario y `.specify/memory/constitution.md`.

## Summary

Migrar la aplicación **Tablero Kanban + Pomodoro** ubicada en `C:\Proyectos_software\Prueba Swarm` (estrictamente solo lectura) hacia una SPA modular construida con **React + Vite + TypeScript en modo estricto (sin `any`)** dentro de `c:\Proyectos_software\PomodoroKanban`. La migración preserva íntegramente el contrato `kanban_pomodoro_v1` y las exportaciones de `js/state.js` y `js/pomodoro.js` en `src/core/`, conecta React mediante `useSyncExternalStore` (`useStore`) y compensación por marcas de tiempo (`usePomodoro`), separa la interfaz en 7 componentes accesibles (`WCAG 2.1 AA`), utiliza CSS puro modular preservando las variables y `data-theme` de `CONTRACT.md`, e incorpora pruebas unitarias con Vitest, ESLint + Prettier y entregables documentales completos en español conforme a `taller-pomodoro-agentico.md`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`, `noUncheckedIndexedAccess: true`, prohibición explícita de `any`), Node.js v26.13.1 (entorno local verificado)  
**Primary Dependencies**: `react`, `react-dom` (únicas dependencias de producción); `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `eslint`, `prettier` (solo desarrollo/verificación)  
**Storage**: `localStorage` bajo clave única `kanban_pomodoro_v1` (esquema `version: 1`) con fallback automático en memoria para Node.js y entornos restringidos  
**Testing**: Vitest en entorno `node` para lógica pura de dominio (`src/core/state.ts`, `src/core/pomodoro.ts`) + verificación manual/DevTools/axe/Lighthouse para UI y accesibilidad  
**Target Platform**: Navegadores modernos de escritorio y móvil (últimas 2 versiones de Chrome, Firefox, Safari y Edge)  
**Project Type**: Aplicación Web SPA estática (desplegable por HTTPS en GitHub Pages, Vercel o Cloudflare Pages)  
**Performance Goals**: Lighthouse móvil ≥ 90 en Performance, Accessibility, Best Practices y SEO; desviación máxima del temporizador ≤ ±1 segundo tras 5 minutos en pestaña en segundo plano  
**Constraints**: `C:\Proyectos_software\Prueba Swarm` en modo solo lectura; cero librerías de estado externas y cero frameworks CSS; WCAG 2.1 AA obligatorio; interfaz, código/comentarios clave y entregables del taller íntegramente en español  
**Scale/Scope**: SPA de uso individual local con 4 módulos en `src/core/`, 3 custom hooks en `src/hooks/`, 7 componentes UI en `src/components/`, estilos modulares en `src/styles/`, pruebas unitarias en `tests/unit/` y entregables documentales (`README.md`, `requirements.md`, `design.md`, `architecture.md`, `retro.md`)

## Constitution Check

*GATE: Evaluado antes de Fase 0 y reconfirmado tras el diseño de Fase 1.*

| Principio | Estado | Evaluación y cumplimiento en este plan |
| --- | --- | --- |
| **I. Referencia solo lectura y preservación de contrato** | PASA | `C:\Proyectos_software\Prueba Swarm` nunca se modifica; se migran y preservan el esquema `kanban_pomodoro_v1`, los 16 métodos de `createStore`, `createPomodoroEngine`, variables CSS y `data-theme` en `<html>`. |
| **II. Arquitectura modular y separación de responsabilidades** | PASA | `src/core/` concentra lógica pura y almacenamiento sin acoplamiento al DOM (`Node.js` testable); `src/hooks/` enlaza el ciclo de vida React; `src/components/` solo renderiza y delega; ESLint + Prettier prohíben `any`, `console.log` olvidados y `!important` innecesarios. |
| **III. Accesibilidad primero (WCAG 2.1 AA)** | PASA | Navegación completa por teclado (`Tab`, `Shift+Tab`, `Enter`, `Space`), atajos `Espacio`/`R` desactivados en inputs, foco visible preservado y gestión de foco en modales, `aria-live="polite"` solo en transiciones clave, contraste ≥ 4.5:1 / ≥ 3:1, `label` asociados y `@media (prefers-reduced-motion: reduce)`. |
| **IV. Temporizador, audio y notificaciones resilientes** | PASA | Motor mejorado con `nowFn = () => Date.now()` y `sync()` en `visibilitychange`/`focus`; audio sintetizado con Web Audio API desbloqueado solo por gesto de usuario, disparado únicamente al completar sesión, con silencio persistente y fallback visual/vibración; `Notification` API con respaldo toast in-app; recuperación segura ante JSON corrupto. |
| **V. Cero dependencias innecesarias y disciplina de rendimiento** | PASA (Justificado) | Sin librerías externas de estado ni frameworks CSS. Solo `react` + `react-dom` en producción (requerido por el stack y justificado en `Complexity Tracking` y futuro `README.md` conforme a `RNF-07`). Responsive `320px`–`1440px+` mobile-first. |
| **VI. Verificación por pruebas y entregables del taller** | PASA | Suite Vitest obligatoria para `state.ts` y `pomodoro.ts`, lint/formato automatizados y generación en español de `README.md`, `requirements.md`, `design.md`, `architecture.md`, `retro.md` y checklist de accesibilidad. |

*Resultado post-diseño (Fase 1)*: Todas las compuertas pasan sin violaciones no justificadas.

## Project Structure

### Documentation (this feature)

```text
specs/001-kanban-pomodoro-migration/
├── plan.md                         # Este archivo (/speckit-plan)
├── research.md                     # Fase 0: decisiones técnicas y alternativas
├── data-model.md                   # Fase 1: entidades, validaciones y transiciones
├── quickstart.md                   # Fase 1: guía rápida de verificación end-to-end
├── contracts/
│   └── core-contracts.md           # Fase 1: contratos de core, hooks, componentes y DOM
└── tasks.md                        # Fase 2 (/speckit-tasks - NO creado aquí)
```

### Source Code (repository root)

```text
c:\Proyectos_software\PomodoroKanban\
├── index.html                      # Documento raíz con <html lang="es" data-theme="dark"> y fuentes
├── package.json                    # Scripts (dev, build, preview, test, lint, format) y deps mínimas
├── tsconfig.json                   # TypeScript estricto (strict, noUncheckedIndexedAccess, noImplicitAny)
├── vite.config.ts                  # Configuración Vite + build estático reproducible
├── vitest.config.ts                # Configuración Vitest (entorno node para src/core/)
├── eslint.config.js                # ESLint flat config (React + TS estricto sin `any`)
├── .prettierrc                     # Reglas de formato Prettier
├── README.md                       # Documentación principal en español (stack, uso, despliegue, deps)
├── requirements.md                 # Entregable taller: requisitos RF/RNF en español
├── design.md                       # Entregable taller: propuesta visual, paleta, tipografía y a11y
├── architecture.md                 # Entregable taller: arquitectura modular y flujo de datos
├── retro.md                        # Entregable taller: retrospectiva del proceso agéntico
├── src/
│   ├── main.tsx                    # Punto de entrada React (montaje y sincronización inicial de tema)
│   ├── App.tsx                     # Orquestación principal (layout Kanban + Pomodoro + modales + toasts)
│   ├── core/
│   │   ├── state.ts                # Migración exacta de js/state.js (createStore, store, tipos, localStorage)
│   │   ├── pomodoro.ts             # Migración de js/pomodoro.js (createPomodoroEngine + nowFn/sync + puras)
│   │   ├── audio.ts                # Web Audio API (desbloqueo por gesto, tono fin de sesión, fallback vibración)
│   │   └── notifications.ts        # Notification API con permiso explícito y respaldo seguro
│   ├── hooks/
│   │   ├── useStore.ts             # Hook React con useSyncExternalStore conectado a store.subscribe()
│   │   ├── usePomodoro.ts          # Hook ciclo temporizador + sync en visibilitychange/focus + aria-live
│   │   └── useKeyboardShortcuts.ts # Atajos globales Espacio (play/pausa) y R (reiniciar)
│   ├── components/
│   │   ├── KanbanBoard.tsx         # Cabecera, filtros/búsqueda, métricas rápidas y 3 columnas Kanban
│   │   ├── TaskCard.tsx            # Tarjeta de tarea accesible (prioridad, pomodoros, acciones teclado/drag)
│   │   ├── TaskModal.tsx           # Modal accesible para crear y editar tareas
│   │   ├── PomodoroSidebar.tsx     # Barra lateral del temporizador, modos, controles, progreso y atajos
│   │   ├── SettingsModal.tsx       # Modal de configuración persistente (tiempos, audio, notif., tema)
│   │   ├── SessionHistory.tsx      # Resumen diario y listado de historial de sesiones completadas
│   │   └── ToastContainer.tsx      # Contenedor de avisos in-app (aria-live="polite")
│   └── styles/
│       ├── tokens.css              # Variables CSS de CONTRACT.md ([data-theme="dark" | "light"])
│       ├── global.css              # Reset accesible, foco visible, tipografía, reduced-motion, layout
│       └── components.css          # Estilos mobile-first (320px–1440px+) de tablero, sidebar y modales
└── tests/
    └── unit/
        ├── state.test.ts           # Pruebas unitarias del store (migradas y ampliadas desde referencia)
        └── pomodoro.test.ts        # Pruebas unitarias de motor, funciones puras y compensación temporal
```

**Structure Decision**: Se adopta una arquitectura **Single Project SPA** en la raíz del repositorio (`src/` + `tests/unit/` + entregables documentales del taller en raíz). El núcleo de negocio en `src/core/` no importa `react` ni APIs exclusivas del DOM en `state.ts` y `pomodoro.ts`, garantizando compatibilidad directa con `CONTRACT.md` y ejecución instantánea de pruebas en Node.js con Vitest.

## Complexity Tracking

> Justificación explícita conforme al Principio V de la Constitución y `RNF-07` (`taller-pomodoro-agentico.md`).

| Decisión / Dependencia | Por qué se necesita | Alternativa más simple rechazada porque |
| --- | --- | --- |
| `react` y `react-dom` (únicas dependencias de producción) | Solicitadas explícitamente para estructurar la UI en componentes declarativos reutilizables (`KanbanBoard`, `TaskCard`, `TaskModal`, `PomodoroSidebar`, `SettingsModal`, `SessionHistory`, `ToastContainer`), aprovechar `useSyncExternalStore` y garantizar manejo predecible de estado de modales y foco accesible. | Mantener DOM imperativo en Vanilla JS dificulta escalar el mantenimiento tipado estricto, fragmenta la gestión de modales accesibles y no aprovecha el stack React + TypeScript definido para esta migración. |
