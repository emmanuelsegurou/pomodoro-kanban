# Requisitos – Tablero Kanban + Pomodoro

## Visión

Aplicación web SPA accesible y responsive que combina un tablero Kanban de tres columnas con un temporizador Pomodoro vinculado a tareas, pensada para personas que organizan su trabajo diario por bloques de concentración con persistencia local confiable sin depender de cuentas ni servicios externos.

---

## RF

| ID    | Requisito                                                                        | Prioridad | Criterio de aceptación                                                                                                                                                                                                                                                                       |
| ----- | -------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-01 | Iniciar, pausar y reiniciar el temporizador                                      | Must      | Controles accesibles por teclado (`Iniciar`/`Pausar`, `Reiniciar`) con estado visible (_Listo_, _En curso_, _En pausa_) y preservación del tiempo restante al pausar.                                                                                                                        |
| RF-02 | Alternar entre modos: _Enfoque_, _Descanso corto_ y _Descanso largo_             | Must      | Cambio inmediato entre modos sin recargar la página mediante pestañas accesibles (`role="tablist"`), restableciendo la duración configurada sin contabilizar sesión al cambiar manualmente.                                                                                                  |
| RF-03 | Configurar duraciones, intervalo de descanso largo, meta diaria y preferencias   | Must      | Formulario accesible para `workMinutes`, `shortBreakMinutes`, `longBreakMinutes`, `longBreakInterval`, `dailyGoal`, sonido y notificaciones, persistido bajo `kanban_pomodoro_v1` en `localStorage` con validación de enteros ≥ 1.                                                           |
| RF-04 | Reproducir señal sonora al finalizar una sesión                                  | Must      | Tono sintetizado con Web Audio API ejecutado solo al concluir una sesión (nunca al pausar ni reiniciar), desbloqueado por gesto previo del usuario, respetando `soundEnabled` y con fallback de vibración y aviso visual si el audio falla.                                                  |
| RF-05 | Registrar sesiones completadas e incrementar progreso en tarea activa            | Should    | Cada sesión completada se guarda en `pomodoroHistory` con ID, modo, duración, `completedAt` y `dateKey`; si es de modo _Enfoque_ con tarea vinculada, incrementa `completedPomodoros` en `1` y actualiza métricas diarias.                                                                   |
| RF-06 | Notificación visual in-app y del sistema al finalizar                            | Should    | Muestra siempre un toast accesible (`aria-live="polite"`) en pantalla; si `notificationsEnabled` está activo y `Notification.permission === 'granted'`, dispara además notificación del sistema.                                                                                             |
| RF-07 | Cambiar entre tema oscuro y claro                                                | Could     | Alternancia manual persistente en `settings.theme` reflejada en `<html data-theme="dark \| light">`, tomando `prefers-color-scheme` como valor inicial cuando no existe estado guardado en el navegador.                                                                                     |
| RF-08 | Atajos de teclado (`Espacio` y `R`)                                              | Could     | `Espacio` alterna iniciar/pausar y `R` reinicia el temporizador; ambos atajos están documentados en la UI y se ignoran dentro de campos editables, controles interactivos y modales abiertos.                                                                                                |
| RF-09 | Historial de sesiones con fecha, hora, modo, duración y filtro                   | Could     | Muestra resumen del día (_Pomodoros_, _Min. enfoque_, _Tareas hechas_, avance frente a `dailyGoal`) y lista de sesiones con filtro _Hoy_ / _Todas_, persistida tras recargar.                                                                                                                |
| RF-10 | Gestión de tablero Kanban de tres columnas (_Por hacer_, _En progreso_, _Hecho_) | Must      | Permite crear tareas (título obligatorio, descripción opcional, prioridad `low`\|`medium`\|`high`, estado inicial y Pomodoros estimados ≥ 1), editarlas, eliminarlas, filtrarlas por texto/prioridad, moverlas entre columnas y reordenarlas con índices `0..n-1` por drag & drop y teclado. |
| RF-11 | Persistencia segura y recuperación ante datos corruptos (`kanban_pomodoro_v1`)   | Must      | Siembra 3 tareas de ejemplo en español solo en primera visita (sin clave previa), respeta un tablero vaciado (`tasks: []`) tras recargar y se recupera de JSON malformado o inválido sin bloquear la interfaz.                                                                               |
| RF-12 | Precisión del temporizador en pestañas en segundo plano                          | Must      | Calcula el tiempo restante a partir de marcas de tiempo reales (`nowFn`) y sincroniza al volver a primer plano (`visibilitychange` / `focus`) con desviación máxima de ±1 segundo y sin registros duplicados.                                                                                |

---

## RNF

| ID     | Requisito                     | Criterio                                                                                                                                                                                                                                                                                     |
| ------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RNF-01 | Responsive                    | Diseño _mobile-first_ usable de `320px` a `1440px+` sin desplazamiento horizontal (`overflow-x: clip`), pasando de 1 columna a 2 columnas principales en escritorio (`>= 961px`).                                                                                                            |
| RNF-02 | Accesibilidad WCAG 2.1 AA     | Contraste ≥ 4.5:1 en texto normal y ≥ 3:1 en texto grande/UI en ambos temas, foco visible `:focus-visible`, navegación completa por teclado sin trampas de foco, `aria-live="polite"` solo en transiciones clave, etiquetas `aria-label` y `<label>`, y soporte de `prefers-reduced-motion`. |
| RNF-03 | Rendimiento                   | Puntuación Lighthouse ≥ 90 en móvil (Performance, Accessibility, Best Practices, SEO) con bundle ligero y sin re-renders innecesarios.                                                                                                                                                       |
| RNF-04 | Modularidad                   | Separación estricta entre lógica pura (`src/core/`), hooks React (`src/hooks/`), componentes de presentación (`src/components/`) y estilos (`src/styles/`), sin lógica de negocio acoplada a la vista.                                                                                       |
| RNF-05 | Mantenibilidad                | TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitAny`), ESLint sin `any` ni `console.*`, Prettier y pruebas unitarias con Vitest sobre `state.ts` y `pomodoro.ts`.                                                                                                      |
| RNF-06 | Compatibilidad                | Funcionamiento verificado en las dos versiones más recientes de Chrome, Firefox, Safari y Edge, con fallback seguro en entornos sin `localStorage`, Web Audio API o `Notification API`.                                                                                                      |
| RNF-07 | Sin dependencias innecesarias | Solo `react` y `react-dom` en producción, justificadas explícitamente en `README.md`; cero librerías externas de estado, routing o frameworks CSS.                                                                                                                                           |
| RNF-08 | Despliegue                    | Build estático reproducible mediante `npm run build` (`dist/`), listo para publicarse con HTTPS en GitHub Pages, Vercel o Cloudflare Pages.                                                                                                                                                  |

---

## Fuera de alcance

- Cuentas de usuario, autenticación o gestión de sesiones en servidor.
- Sincronización en la nube, base de datos remota o colaboración multiusuario en tiempo real.
- Integraciones externas con calendarios, gestores de proyectos de terceros (Jira, Trello, Notion) o notificaciones push en segundo plano mediante Service Worker cuando la pestaña está cerrada.
- Subida o reproducción de archivos de audio externos personalizados por el usuario.
- Modificación de la carpeta de referencia `C:\Proyectos_software\Prueba Swarm` (estrictamente solo lectura).
