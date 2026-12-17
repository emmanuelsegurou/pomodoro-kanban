# Guía Rápida de Validación (Quickstart): Tablero Kanban + Pomodoro

**Feature**: `001-kanban-pomodoro-migration`  
**Referencias**: [data-model.md](./data-model.md) · [core-contracts.md](./contracts/core-contracts.md)

---

## 1. Prerrequisitos

- Node.js `>= 20` y `npm` instalados.
- Navegador moderno (últimas 2 versiones de Chrome, Firefox, Safari o Edge) con DevTools / Lighthouse.
- `C:\Proyectos_software\Prueba Swarm` permanece intacto como referencia de solo lectura.

---

## 2. Comandos de ejecución y verificación

Una vez implementados los archivos en `c:\Proyectos_software\PomodoroKanban`:

```powershell
# 1. Instalar dependencias
npm install

# 2. Ejecutar pruebas unitarias puras (store + motor Pomodoro)
npm run test

# 3. Verificar lint y formato
npm run lint
npm run format:check

# 4. Levantar servidor local de desarrollo
npm run dev

# 5. Generar build de producción y previsualizarlo
npm run build
npm run preview
```

---

## 3. Escenarios de validación funcional end-to-end

1. **Semilla inicial, estado vacío y recuperación (`kanban_pomodoro_v1`)**:
   - Con `localStorage` limpio, abrir la app → verifica 3 tareas de ejemplo en español en *Por hacer*, *En progreso* y *Hecho*.
   - Eliminar las 3 tareas y recargar → el tablero sigue vacío (no vuelve a sembrar).
   - Escribir `localStorage.setItem('kanban_pomodoro_v1', '{corrupto')` y recargar → la app arranca limpia con `tasks: []` sin errores bloqueantes.
2. **Flujo Kanban + Pomodoro vinculado**:
   - Crear una tarea en *Por hacer*, moverla a *En progreso* (arrastrando o mediante controles de teclado), vincularla como tarea activa e iniciar un ciclo *Enfoque*.
   - Completar la sesión → verifica incremento de `completedPomodoros` en la tarjeta, entrada nueva en `SessionHistory`, actualización de estadísticas del día y transición automática a *Descanso corto* (o *Descanso largo* al completar el intervalo).
3. **Compensación ante throttling en segundo plano**:
   - Iniciar un temporizador de enfoque, cambiar a otra pestaña durante al menos 2–5 minutos y regresar → el contador muestra el tiempo restante exacto según tiempo real transcurrido (desviación máxima ±1s).
4. **Audio, notificaciones y fallbacks**:
   - Pausar o reiniciar manualmente → nunca dispara sonido ni notificación de fin.
   - Completar sesión con sonido activado tras gesto previo → suena tono Web Audio API y aparece toast en pantalla.
   - Completar sesión con sonido desactivado o permiso de notificaciones denegado → no falla y muestra el toast visual accesible (`aria-live="polite"`).
5. **Accesibilidad WCAG 2.1 AA y atajos de teclado**:
   - Recorrer toda la app usando solo `Tab`, `Shift+Tab`, `Enter` y `Space` sin trampas de foco.
   - Probar `Espacio` (iniciar/pausar) y `R` (reiniciar) fuera de inputs, y comprobar que dentro de los campos de `TaskModal` o `SettingsModal` escriben normalmente sin disparar atajos.
   - Activar `prefers-reduced-motion` en DevTools y verificar la reducción de animaciones.
6. **Responsive y Lighthouse**:
   - Inspeccionar a `320px`, `375px`, `768px`, `1024px` y `1440px` verificando `0px` de scroll horizontal.
   - Ejecutar Lighthouse móvil sobre `npm run preview` (o build desplegado) verificando puntuaciones `>= 90` en Performance, Accessibility, Best Practices y SEO, y 0 errores críticos en axe DevTools.
