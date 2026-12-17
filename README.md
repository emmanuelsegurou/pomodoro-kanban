# Tablero Kanban + Pomodoro

Aplicación web SPA que integra un **tablero Kanban de tres columnas** (_Por hacer_, _En progreso_, _Hecho_) con un **temporizador Pomodoro** vinculado a tareas, historial de sesiones, métricas diarias, alertas sonoras/visuales, temas claro y oscuro, y soporte completo de accesibilidad **WCAG 2.1 AA**.

- **Sitio publicado (HTTPS):** https://emmanuelsegurou.github.io/pomodoro-kanban/
- **Repositorio en GitHub:** https://github.com/emmanuelsegurou/pomodoro-kanban

El proyecto es una migración modular hacia **React + Vite + TypeScript estricto** manteniendo compatibilidad total con el esquema de persistencia local `kanban_pomodoro_v1` definido en el proyecto de referencia.

---

## Tabla de contenidos

- [Visión general](#visión-general)
- [Stack tecnológico](#stack-tecnológico)
- [Justificación de dependencias (RNF-07)](#justificación-de-dependencias-rnf-07)
- [Instalación y ejecución local](#instalación-y-ejecución-local)
- [Pruebas, tipos, lint y formato](#pruebas-tipos-lint-y-formato)
- [Compilación y despliegue por HTTPS](#compilación-y-despliegue-por-https)
- [Atajos de teclado](#atajos-de-teclado)
- [Contrato de persistencia `kanban_pomodoro_v1`](#contrato-de-persistencia-kanban_pomodoro_v1)
- [Decisiones técnicas](#decisiones-técnicas)
- [Limitaciones conocidas](#limitaciones-conocidas)
- [Checklist de accesibilidad y audio (§5.3 y §5.4)](#checklist-de-accesibilidad-y-audio-53-y-54)
- [Licencia y créditos](#licencia-y-créditos)

---

## Visión general

La aplicación permite organizar el trabajo diario en columnas Kanban y ejecutar bloques de concentración sin cambiar de herramienta:

- **Tablero Kanban**: tres columnas fijas (_Por hacer_, _En progreso_, _Hecho_) con contadores, búsqueda por texto, filtro por prioridad (_Baja_, _Media_, _Alta_), arrastrar y soltar (_drag & drop_) y controles equivalentes por teclado para mover y reordenar tarjetas.
- **Temporizador Pomodoro**: modos _Enfoque_, _Descanso corto_ y _Descanso largo_, transición automática según el intervalo configurado, vinculación opcional con una tarea activa (incrementando automáticamente sus Pomodoros completados al concluir un bloque de enfoque) y compensación por tiempo real ante _throttling_ en segundo plano.
- **Métricas e historial**: conteo diario de Pomodoros completados, minutos de enfoque acumulados, tareas finalizadas, barra de progreso respecto a la meta diaria y listado de sesiones registradas.
- **Preferencias persistentes**: duraciones por modo, intervalo de descanso largo, meta diaria, sonido al finalizar, notificaciones del navegador y tema visual (`dark` / `light` sincronizado con `data-theme` en `<html>`).

---

## Stack tecnológico

| Tecnología                                                    | Versión (`package.json`) | Rol en el proyecto                                                                                    |
| ------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------- |
| **React** / **ReactDOM**                                      | `^19.0.0`                | Composición declarativa de la interfaz y sincronización con el store mediante `useSyncExternalStore`. |
| **TypeScript**                                                | `^5.9.3`                 | Tipado estático en modo estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitAny`).             |
| **Vite** + `@vitejs/plugin-react`                             | `^8.0.0` / `^6.3.1`      | Servidor de desarrollo rápido y empaquetado estático reproducible en `dist/`.                         |
| **Vitest**                                                    | `^5.1.2`                 | Pruebas unitarias en entorno `node` para `src/core/state.ts` y `src/core/pomodoro.ts`.                |
| **ESLint** (`typescript-eslint`, `eslint-plugin-react-hooks`) | `^9.39.5`                | Análisis estático estricto (`@typescript-eslint/no-explicit-any: "error"`, `no-console: "error"`).    |
| **Prettier**                                                  | `^3.10.3`                | Formato consistente en código fuente y documentación.                                                 |

---

## Justificación de dependencias (`RNF-07`)

En cumplimiento de `RNF-07` (_sin dependencias innecesarias_), la aplicación **solo declara dos dependencias de producción** en `package.json`:

- **`react` (`^19.0.0`) y `react-dom` (`^19.0.0`)**: requeridas para construir la interfaz modular en 7 componentes desacoplados (`KanbanBoard`, `TaskCard`, `TaskModal`, `PomodoroSidebar`, `SettingsModal`, `SessionHistory`, `ToastContainer`), enlazar el store externo sin _tearing_ mediante `useSyncExternalStore` (`src/hooks/useStore.ts`) y gestionar de forma predecible el ciclo de vida de los modales accesibles (`TaskModal` y `SettingsModal`).

**Qué se evitó deliberadamente**:

- **Sin librerías externas de estado** (Redux, Zustand, MobX): el dominio ya se resuelve en `src/core/state.ts` con un store observable compatible con `useSyncExternalStore`.
- **Sin frameworks CSS** (Tailwind, Bootstrap, UI kits): los estilos viven en CSS modular puro (`src/styles/tokens.css`, `src/styles/global.css`, `src/styles/components.css`).
- **Sin librerías de iconos ni archivos de audio externos**: la iconografía usa SVG en línea con `aria-hidden="true"` y la señal sonora se sintetiza localmente con **Web Audio API** (`src/core/audio.ts`).

---

## Instalación y ejecución local

### Requisitos previos

- **Node.js** (entorno con soporte ESM moderno y `npm`).

### Pasos

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (Vite)
npm run dev
```

Vite mostrará la URL local (habitualmente `http://localhost:5173`) para abrir la aplicación en el navegador.

---

## Pruebas, tipos, lint y formato

Scripts disponibles en `package.json` y verificación de TypeScript:

```bash
# Ejecutar suite unitaria con Vitest (entorno node, tests/unit/**/*.test.ts)
npm run test

# Verificar tipado estricto de TypeScript sin emitir archivos
npx tsc --noEmit

# Ejecutar ESLint (prohíbe `any` explícito y `console.*`)
npm run lint

# Comprobar formato con Prettier
npm run format:check

# Aplicar formato automático con Prettier
npm run format
```

---

## Compilación y despliegue por HTTPS

### Compilación de producción

```bash
# Genera el artefacto estático en dist/
npm run build

# Previsualizar localmente el build de producción
npm run preview
```

### Opciones de despliegue estático por HTTPS (`RNF-08`)

La carpeta `dist/` generada por `npm run build` contiene archivos estáticos listos para servirse por HTTPS en cualquiera de las plataformas recomendadas:

1. **GitHub Pages (activo en este repositorio)**:
   - El workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) compila automáticamente con `--base="/${{ github.event.repository.name }}/"`, ejecuta pruebas, lint y formato, y publica `dist/` mediante `actions/upload-pages-artifact` + `actions/deploy-pages` con HTTPS habilitado en **https://emmanuelsegurou.github.io/pomodoro-kanban/**.
2. **Vercel**:
   - Conecta el repositorio en Vercel; detectará Vite automáticamente (`Build Command: npm run build`, `Output Directory: dist`) y asignará un dominio `https://*.vercel.app`.
3. **Cloudflare Pages**:
   - Conecta el repositorio en Cloudflare Pages con comando de compilación `npm run build` y directorio de salida `dist`; el despliegue entrega certificado TLS/HTTPS automático en `*.pages.dev`.

---

## Atajos de teclado

Los atajos globales están gestionados por `src/hooks/useKeyboardShortcuts.ts` y documentados en la barra lateral (`PomodoroSidebar.tsx`):

| Tecla     | Acción                                      | Condición de seguridad                                                                                                                                   |
| --------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Espacio` | Iniciar o pausar el temporizador            | Desactivado si hay un modal abierto (`[role="dialog"]`) o si el foco está en `INPUT`, `TEXTAREA`, `SELECT`, `BUTTON`, `A` o elementos `contenteditable`. |
| `R`       | Reiniciar el temporizador en el modo actual | Ignora pulsaciones con modificadores (`Ctrl`, `Meta`, `Alt`) y no se dispara dentro de campos editables o modales abiertos.                              |

Además, las pestañas de modo (_Enfoque_, _Descanso corto_, _Descanso largo_) soportan navegación con `ArrowLeft`, `ArrowRight`, `Home` y `End`, y los modales soportan cierre con `Escape` y contención de foco con `Tab` / `Shift+Tab`.

---

## Contrato de persistencia `kanban_pomodoro_v1`

La aplicación persiste su estado completo en `localStorage` bajo la clave **`kanban_pomodoro_v1`** (`SCHEMA_VERSION = 1` en `src/core/state.ts`):

```json
{
  "version": 1,
  "tasks": [],
  "pomodoroHistory": [],
  "settings": {
    "workMinutes": 25,
    "shortBreakMinutes": 5,
    "longBreakMinutes": 15,
    "longBreakInterval": 4,
    "dailyGoal": 8,
    "soundEnabled": true,
    "notificationsEnabled": false,
    "theme": "dark"
  },
  "activeTaskId": null
}
```

Garantías implementadas en `createStore`:

- **Primera visita**: si no existe la clave `kanban_pomodoro_v1`, se siembran 3 tareas de ejemplo en español distribuidas en las 3 columnas (`task_seed_1`, `task_seed_2` vinculada inicialmente, `task_seed_3`).
- **Tablero vacío intencional**: si el usuario elimina todas las tareas (`tasks: []`), el estado vacío se conserva tras recargar y no vuelve a sembrar ejemplos.
- **Recuperación ante datos corruptos**: si el JSON almacenado es inválido o contiene campos corruptos, el store normaliza o restablece un estado limpio sin bloquear la interfaz.
- **Entornos sin `localStorage`**: si el almacenamiento web no está disponible (por ejemplo, ejecución en Node.js con Vitest o restricciones de navegador), cae automáticamente a un almacenamiento en memoria.

---

## Decisiones técnicas

- **Núcleo puro desacoplado de React**: `src/core/state.ts` y `src/core/pomodoro.ts` no importan `react` ni dependen del DOM, permitiendo pruebas unitarias deterministas en Node.js.
- **`useSyncExternalStore` con snapshot cacheado**: `src/hooks/useStore.ts` mantiene la copia segura de `store.getState()` y actualiza la referencia únicamente dentro de `store.subscribe()`, evitando re-renders infinitos.
- **Temporizador resistente a pestañas en segundo plano**: `createPomodoroEngine` usa marca de tiempo real (`nowFn = () => Date.now()` y `sync()`), y `usePomodoro.ts` sincroniza al dispararse `visibilitychange` y `focus`.
- **Audio responsable y sin activos externos**: `src/core/audio.ts` desbloquea el `AudioContext` únicamente tras un gesto del usuario (`unlockAudio()` al iniciar), suena solo al concluir una sesión (nunca al pausar o reiniciar) y aplica respaldo por vibración (`navigator.vibrate`) y aviso visual.
- **Notificaciones con fallback garantizado**: `src/core/notifications.ts` solicita permiso de `Notification` solo de forma explícita desde ajustes; si no hay permiso o soporte, los avisos se muestran siempre en `#toast-container` (`ToastContainer.tsx`).

---

## Limitaciones conocidas

- **Almacenamiento exclusivamente local**: los datos residen en `localStorage` del navegador actual; no existe backend, autenticación ni sincronización entre dispositivos o navegadores.
- **Audio sujeto a políticas del navegador**: en navegadores con políticas estrictas de reproducción automática, el sonido requiere al menos una interacción previa en la sesión (por ejemplo, pulsar _Iniciar_) para desbloquear `AudioContext`.
- **Notificaciones del sistema dependientes del entorno**: la `Notification API` requiere permiso explícito del usuario y contexto seguro (`https://` o `localhost`); cuando está denegada o no soportada, la aplicación depende del banner/toast visual in-app.
- **Límite de historial en UI**: la persistencia conserva el historial completo en `pomodoroHistory`, mientras que la vista de detalle muestra las sesiones filtradas por _Hoy_ o _Todas_ en la barra lateral sin exportación CSV/JSON integrada.

---

## Checklist de accesibilidad y audio (§5.3 y §5.4)

### Accesibilidad WCAG 2.1 AA (§5.3)

- [x] Todos los controles son alcanzables y operables con teclado (`Tab`, `Shift+Tab`, `Enter`, `Space` y flechas en pestañas de modo).
- [x] El foco es visible (`:focus-visible` con contorno de `2px solid var(--accent)`) y se conserva en la pestaña activa al cambiar de modo; los modales contienen el foco y lo devuelven al disparador al cerrarse.
- [x] El temporizador expone sus transiciones relevantes en una región `aria-live="polite"` dedicada, sin anunciar cada segundo transcurrido.
- [x] Los controles de icono y progreso incluyen `aria-label` descriptivos y los SVG decorativos llevan `aria-hidden="true"`.
- [x] El sonido tiene interruptor persistente en ajustes y no se reproduce automáticamente sin gesto previo del usuario.
- [x] Las paletas claro y oscuro en `src/styles/tokens.css` están diseñadas para cumplir contraste ≥ 4.5:1 en texto normal y ≥ 3:1 en texto grande y componentes UI.
- [x] `@media (prefers-reduced-motion: reduce)` reduce animaciones y transiciones intensas en `src/styles/global.css` y `src/styles/components.css`.
- [x] Los formularios (`TaskModal`, `SettingsModal`) usan `<label htmlFor>` asociados y mensajes de error accesibles vinculados con `aria-invalid` / `aria-describedby` y `role="alert"`.

### Sonido y notificaciones (§5.4)

- [x] El sonido se dispara únicamente al finalizar una sesión de forma natural (nunca al pausar ni al reiniciar).
- [x] Existe un gesto previo del usuario (`unlockAudio()` al iniciar el temporizador) para desbloquear `AudioContext`.
- [x] Si el audio falla o no está disponible, se aplica respaldo mediante vibración (`navigator.vibrate([180, 80, 180])`) y notificación visual in-app.
- [x] La preferencia de silencio (`soundEnabled`) persiste en `kanban_pomodoro_v1`.
- [x] La `Notification API` se habilita solo tras permiso explícito desde configuración, con respaldo permanente mediante `ToastContainer` (`aria-live="polite"`).

---

## Licencia y créditos

- **Código**: distribuido bajo licencia educativa/abierta del taller (sin dependencias propietarias externas).
- **Audio**: tono armónico sintetizado localmente mediante **Web Audio API** (`src/core/audio.ts`), sin archivos de sonido externos de terceros.
- **Inspiración UI/UX**: agradecimientos y créditos a **[time.fyi](https://time.fyi)** (minimalismo enfocado en el tiempo y tipografía tabular legible) y **[Pomofocus](https://pomofocus.io)** (claridad en modos de ciclo, configuración accesible e historial de sesiones), según los lineamientos de §16 de `taller-pomodoro-agentico.md`.
