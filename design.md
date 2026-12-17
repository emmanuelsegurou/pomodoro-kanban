# Diseño – Tablero Kanban + Pomodoro

## Propuesta elegida

Se adopta un diseño **técnico, cálido y de bajo ruido visual** inspirado en la combinación de **Propuesta A — "Minimal Focus" (`time.fyi`)** y **Propuesta B — "Pomodoro Clásico" (`Pomofocus`)** del taller:

- De **Propuesta A** toma la prioridad absoluta del reloj numérico con cifras tabulares (`tabular-nums`), superficies sobrias y foco nítido (`2px solid var(--accent)`), eliminando ruido decorativo para que el usuario lea el estado y el tiempo restante de un vistazo.
- De **Propuesta B** toma la diferenciación semántica de modos (_Enfoque_, _Descanso corto_, _Descanso largo_), pestañas claras de selección, barra/anillo de progreso visual y tarjeta integrada de historial y meta diaria, adaptado al flujo Kanban en una vista unificada con tema oscuro por defecto y tema claro alternativo (`[data-theme='dark' | 'light']`).

---

## Paleta

Tokens definidos en `src/styles/tokens.css` para ambos temas:

### Tema oscuro (`:root`, `[data-theme='dark']`)

- **Fondos**: app `--bg-app: #0c1312`, superficie `--bg-surface: #131e1c`, elevado `--bg-elevated: #1a2926`, sutil `--bg-subtle: #101918`
- **Texto**: primario `--text-primary: #f1f5f2`, secundario `--text-secondary: #9bb0aa`
- **Bordes**: base `--border-color: #253834`, fuerte `--border-strong: #4f7067`
- **Acento**: `--accent: #e2b463`, contraste sobre acento `--accent-contrast: #0c1312`
- **Semánticos**: éxito / descanso corto `--success: #5fd3a0`, advertencia / descanso largo `--warning: #f0a85b`, peligro `--danger: #f58b84`
- **Estados**:
  - `hover`: `--accent-hover: #efc87d` en botones primarios; `--border-strong` + `--bg-elevated` / `--bg-subtle` en secundarios y fantasma
  - `focus`: `outline: 2px solid var(--accent); outline-offset: 2px` mediante `:focus-visible`
  - `disabled`: `opacity: 0.45` (`.btn`, `.pomodoro-btn`) / `opacity: 0.35` (`.btn-icon`), `cursor: not-allowed`
- **Sombras**: `--shadow-sm: 0 2px 6px rgba(3, 8, 7, 0.34), 0 1px 2px rgba(3, 8, 7, 0.24)`, `--shadow-md: 0 16px 36px rgba(2, 7, 6, 0.52), 0 4px 12px rgba(2, 7, 6, 0.32)`

### Tema claro (`[data-theme='light']`)

- **Fondos**: app `--bg-app: #edf1ef`, superficie `--bg-surface: #f7faf8`, elevado `--bg-elevated: #ffffff`, sutil `--bg-subtle: #e4ebe7`
- **Texto**: primario `--text-primary: #0f1d1b`, secundario `--text-secondary: #435b55`
- **Bordes**: base `--border-color: #cbd7d1`, fuerte `--border-strong: #677f77`
- **Acento**: `--accent: #8a5a10`, contraste sobre acento `--accent-contrast: #ffffff`
- **Semánticos**: éxito `--success: #186a4a`, advertencia `--warning: #964b0b`, peligro `--danger: #b02e2a`
- **Estados**:
  - `hover`: `--accent-hover: #6e4609` en botones primarios; `--border-strong` + `--bg-elevated` / `--bg-subtle` en secundarios
  - `focus`: `outline: 2px solid var(--accent); outline-offset: 2px` mediante `:focus-visible`
  - `disabled`: `opacity: 0.45` / `0.35`, `cursor: not-allowed`
- **Sombras**: `--shadow-sm: 0 2px 6px rgba(15, 29, 27, 0.06), 0 1px 2px rgba(15, 29, 27, 0.04)`, `--shadow-md: 0 14px 30px rgba(15, 29, 27, 0.1), 0 3px 10px rgba(15, 29, 27, 0.05)`

### Radios y curvas compartidas

- **Radios**: `--radius-sm: 6px`, `--radius-md: 10px`, `--radius-lg: 14px`
- **Curvas**: `--ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`

---

## Tipografía

Definida en `index.html`, `src/styles/tokens.css`, `src/styles/global.css` y `src/styles/components.css` con jerarquía de 3 niveles:

- **UI / Cuerpo (`--font-body`)**: `'Plus Jakarta Sans', 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif`, pesos `400, 500, 600, 700` (cuerpo base `0.9375rem`, `line-height: 1.5`).
- **Títulos y Display (`--font-display`)**: `'Bricolage Grotesque', 'Segoe UI Variable Display', 'Trebuchet MS', sans-serif`, pesos `500, 600, 700` (`h1`–`h3` con `line-height: 1.2` y `letter-spacing: -0.02em`).
- **Timer (`.pomodoro-time` / `.typo-display`)**: `'Bricolage Grotesque'`, `font-variant-numeric: tabular-nums`, tamaño fluido `clamp(2.4rem, 9vw, 3.15rem)` (peso `600`, `line-height: 1`, `letter-spacing: -0.04em`) para evitar saltos horizontales al cambiar los dígitos cada segundo.

---

## Layout

Arquitectura _mobile-first_ sobre `.app-shell` (`max-width: 1520px`, `overflow-x: clip` en `html`/`body`), sin desplazamiento horizontal entre `320px` y `1440px+`:

### Móvil y tablet estrecha (`320px` – `719px` / `960px`)

```text
+------------------------------------------+
| Cabecera Kanban + Métricas + Acciones    |
| [Tema] [Ajustes] [+ Nueva tarea]         |
+------------------------------------------+
| Buscar tareas...        | Prioridad [v]  |
+------------------------------------------+
| [Por hacer (n)]                          |
|   - Tarjeta de tarea                     |
| [En progreso (n)]                        |
|   - Tarjeta de tarea (En foco)           |
| [Hecho (n)]                              |
|   - Tarjeta de tarea                     |
+------------------------------------------+
| Cronógrafo Pomodoro (Sidebar apilado)    |
| [Enfoque] [Desc. corto] [Desc. largo]    |
|          ( 25:00 )                       |
|   [Iniciar] [Reiniciar] [Saltar]         |
|   Atajos: Espacio / R                    |
|   Tarea activa vinculada                 |
|   Métricas de hoy + Historial            |
+------------------------------------------+
```

_(Entre `720px` y `960px`, las 3 columnas Kanban pasan a `repeat(3, minmax(0, 1fr))` mientras la barra Pomodoro permanece debajo a ancho completo)._

### Escritorio (`961px` – `1440px+`)

```text
+---------------------------------------------------+--------------------------+
| main#kanban-app (minmax(0, 1fr))                  | aside.pomodoro-sidebar   |
| +-----------------------------------------------+ | (380px, position:sticky) |
| | Cabecera | Métricas | [Tema][Ajustes][+Tarea] | | +----------------------+ |
| +-----------------------------------------------+ | | Cronógrafo Pomodoro  | |
| | Barra de búsqueda       | Filtro prioridad    | | | [Enfoque|Corto|Largo]| |
| +-----------------------------------------------+ | |       ( 25:00 )      | |
| | Por hacer     | En progreso   | Hecho         | | | [Iniciar][Rein.][Sal]| |
| | (1080px: 2 cols; >=1240px: 3 cols iguales)    | | | Espacio / R          | |
| | - Tarjeta     | - Tarjeta     | - Tarjeta     | | | Tarea activa         | |
| |   [Mover/Ed.] |   [En foco]   |   [Mover/Ed.] | | | Métricas + Historial | |
| +-----------------------------------------------+ | +----------------------+ |
+---------------------------------------------------+--------------------------+
```

---

## Componentes

Los 7 componentes desacoplados en `src/components/`:

- **`KanbanBoard`** (`src/components/KanbanBoard.tsx`): cabecera con métricas del día, conmutador de tema, acceso a ajustes y creación de tarea, barra de búsqueda/filtro por prioridad y las 3 columnas Kanban con _drag & drop_ e indicadores visuales de inserción.
- **`TaskCard`** (`src/components/TaskCard.tsx`): tarjeta de tarea con insignia de prioridad, indicador _En foco_, contador `completedPomodoros/estimatedPomodoros`, botón de vincular/desvincular al temporizador y controles por teclado para mover entre columnas, reordenar, editar y eliminar.
- **`TaskModal`** (`src/components/TaskModal.tsx`): diálogo modal accesible (`role="dialog"`, `aria-modal="true"`) para crear y editar tareas con validación accesible y eliminación opcional.
- **`PomodoroSidebar`** (`src/components/PomodoroSidebar.tsx`): pestañas de modo con navegación por flechas, reloj tabular con anillo SVG e indicador de progreso, región `aria-live="polite"`, controles `Iniciar`/`Pausar`/`Reiniciar`/`Saltar`, leyenda de atajos (`Espacio`, `R`) y tarjeta de tarea activa.
- **`SettingsModal`** (`src/components/SettingsModal.tsx`): diálogo modal para configurar duraciones, intervalo de descanso largo, meta diaria, tema (`Oscuro`/`Claro`), sonido y permisos de notificaciones del navegador.
- **`SessionHistory`** (`src/components/SessionHistory.tsx`): tarjetas de métricas del día (_Pomodoros_, _Min. enfoque_, _Tareas hechas_), barra de progreso hacia la meta diaria y lista filtrable (_Hoy_ / _Todas_) de sesiones completadas.
- **`ToastContainer`** (`src/components/ToastContainer.tsx`): contenedor flotante de notificaciones visuales in-app (`info`, `success`, `warning`, `error`) con `aria-live="polite"`, `aria-atomic="true"` y cierre accesible por teclado.

---

## Accesibilidad

- **Contraste verificado**: diseño de tokens en `src/styles/tokens.css` calibrado para cumplir ≥ `4.5:1` en texto normal y ≥ `3:1` en texto grande y controles UI en temas oscuro y claro (verificable con axe DevTools y Lighthouse).
- **Foco**: `:focus-visible` explícito de `2px solid var(--accent)` y `outline-offset: 2px` en todos los controles interactivos; preservación del foco al cambiar pestañas de modo y retorno de foco al elemento disparador al cerrar `TaskModal` y `SettingsModal` (con cierre por `Escape` y contención de `Tab` / `Shift+Tab`).
- **Regiones vivas**: los anuncios de estado del temporizador (`usePomodoro.ts` → `PomodoroSidebar.tsx`) y los toasts (`ToastContainer.tsx`) usan `aria-live="polite"` sin anunciar cada segundo del reloj.
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` implementado en `src/styles/global.css` y `src/styles/components.css` reduciendo duraciones de animación y transición a `0.01ms`.
- **Preferencia de color del sistema**: `src/core/state.ts` evalúa `prefers-color-scheme: light` como tema inicial cuando no existe estado previo guardado en `localStorage`.
