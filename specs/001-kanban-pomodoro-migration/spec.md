# Especificación de Funcionalidad: Migración Tablero Kanban + Pomodoro

**Feature Branch**: `001-kanban-pomodoro-migration`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "Migrar la aplicación Tablero Kanban + Pomodoro existente en C:\Proyectos_software\Prueba Swarm (solo lectura, no modificar ningún archivo allí) tomando como referencia CONTRACT.md y los módulos actuales, cumpliendo con los requisitos funcionales, de accesibilidad, diseño responsive, sonido/notificaciones, atajos de teclado y entregables en español de taller-pomodoro-agentico.md, sin incluir detalles de framework en esta especificación."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gestión del tablero Kanban con persistencia segura (Priority: P1)

Como usuario que organiza su trabajo diario, quiero gestionar tareas en un tablero Kanban de tres columnas (*Por hacer*, *En progreso*, *Hecho*) con persistencia local confiable, para visualizar mi flujo de trabajo y conservar mis tareas entre sesiones sin perder información ni recibir tareas de ejemplo no deseadas cuando vacíe el tablero.

**Why this priority**: El tablero Kanban y su persistencia confiable son la base organizativa de la aplicación; sin gestión de tareas ni almacenamiento consistente el flujo principal carece de valor.

**Independent Test**: Puede probarse de forma aislada creando, editando, reordenando, moviendo entre columnas y eliminando tareas, recargando la página en distintos estados (primera visita, tablero vacío y datos corruptos) para verificar persistencia y recuperación.

**Acceptance Scenarios**:

1. **Given** un navegador donde nunca se ha guardado información previa bajo la clave `kanban_pomodoro_v1`, **When** el usuario abre la aplicación por primera vez, **Then** el tablero muestra 3 tareas de ejemplo en español distribuidas en las columnas *Por hacer*, *En progreso* y *Hecho*.
2. **Given** el tablero visible en pantalla, **When** el usuario crea una tarea indicando título obligatorio, descripción opcional, prioridad (*baja*, *media* o *alta*) y Pomodoros estimados (mínimo 1), **Then** la tarea aparece al final de la columna destino con 0 Pomodoros completados y persiste tras recargar.
3. **Given** tareas existentes en el tablero, **When** el usuario edita sus atributos, las mueve entre *Por hacer*, *En progreso* y *Hecho*, o cambia su orden dentro de una columna, **Then** la posición y los datos actualizados se reflejan inmediatamente y mantienen índices de orden consistentes al recargar.
4. **Given** un usuario que elimina todas las tareas existentes del tablero, **When** recarga la aplicación con el estado vacío guardado, **Then** el tablero permanece vacío y no vuelve a sembrar las 3 tareas de ejemplo iniciales.
5. **Given** datos corruptos o inválidos almacenados localmente bajo `kanban_pomodoro_v1`, **When** la aplicación inicia, **Then** se recupera de forma segura a un estado limpio y operativo sin bloquear la interfaz.

---

### User Story 2 - Temporizador Pomodoro preciso vinculado a tareas (Priority: P1)

Como usuario que trabaja por bloques de concentración, quiero utilizar un temporizador Pomodoro con modos *Enfoque*, *Descanso corto* y *Descanso largo* vinculado opcionalmente a una tarea del tablero, para controlar mis ciclos de trabajo y registrar automáticamente el progreso sobre la tarea activa incluso si cambio de pestaña.

**Why this priority**: El temporizador y su vínculo con las tareas constituyen el propósito central de la aplicación combinada Kanban + Pomodoro.

**Independent Test**: Puede verificarse iniciando, pausando, reiniciando y saltando modos con una tarea activa vinculada, comprobando la transición automática a descanso largo según el intervalo configurado, la actualización del contador de la tarea y la precisión tras mantener la pestaña en segundo plano.

**Acceptance Scenarios**:

1. **Given** el temporizador en modo *Enfoque* vinculado a una tarea activa, **When** el usuario inicia, pausa y reanuda la cuenta regresiva, **Then** el tiempo restante se conserva con exactitud y los controles reflejan claramente el estado actual.
2. **Given** una sesión de *Enfoque* en curso que llega a cero con una tarea vinculada, **When** finaliza la sesión, **Then** el contador de Pomodoros completados de la tarea vinculada se incrementa en 1, se registra la sesión y el ciclo avanza al descanso correspondiente (*Descanso corto* o *Descanso largo* al completar el intervalo configurado).
3. **Given** una sesión iniciada mientras el usuario cambia a otra pestaña del navegador o minimiza la ventana durante varios minutos, **When** el usuario regresa a la aplicación, **Then** el tiempo restante mostrado coincide con el tiempo real transcurrido (desviación máxima de ±1 segundo).
4. **Given** una sesión en curso o pausada, **When** el usuario pulsa reiniciar o cambia manualmente de modo (*Enfoque*, *Descanso corto*, *Descanso largo*) o salta el modo actual, **Then** el temporizador restablece la duración correspondiente al modo sin contabilizar una sesión completada.
5. **Given** una tarea vinculada actualmente como tarea activa, **When** el usuario elimina esa tarea del tablero, **Then** la vinculación activa se limpia automáticamente sin generar errores ni referencias huérfanas.

---

### User Story 3 - Alertas sonoras, notificaciones y accesibilidad WCAG 2.1 AA (Priority: P1)

Como usuario que depende de avisos oportunos y/o utiliza navegación por teclado y lectores de pantalla, quiero recibir alertas auditivas y visuales fiables al concluir cada sesión y operar toda la aplicación mediante teclado cumpliendo criterios WCAG 2.1 AA, para trabajar con autonomía, comodidad y sin perder avisos ni foco.

**Why this priority**: El taller exige accesibilidad WCAG 2.1 AA como criterio no negociable y un comportamiento responsable de audio y notificaciones sin bloqueos de reproducción automática.

**Independent Test**: Puede validarse recorriendo toda la interfaz exclusivamente con teclado (`Tab`, `Shift+Tab`, `Enter`, `Space` y atajos `Espacio`/`R`), simulando bloqueo de audio y denegación de permisos de notificación, y comprobando anuncios accesibles y contraste.

**Acceptance Scenarios**:

1. **Given** el sonido habilitado y un gesto previo del usuario en la sesión (como iniciar el temporizador), **When** finaliza una sesión, **Then** suena la alerta auditiva y aparece un aviso visual integrado en pantalla; si el sonido falla o está bloqueado, se ofrece respaldo visual y/o vibración cuando el dispositivo lo soporte.
2. **Given** un usuario que pausa o reinicia manualmente el temporizador, **When** ejecuta cualquiera de esas dos acciones, **Then** no se reproduce ningún sonido de finalización ni se dispara notificación de sesión completada.
3. **Given** el permiso de notificaciones del sistema concedido y la opción activada, **When** finaliza una sesión, **Then** se muestra una notificación del sistema además del aviso integrado en pantalla; si el permiso fue denegado o no está disponible, la aplicación muestra únicamente el aviso visual integrado sin fallos.
4. **Given** un usuario navegando exclusivamente con teclado, **When** recorre tablero, controles del temporizador, formularios y ajustes con `Tab`, `Shift+Tab`, `Enter` y `Space`, **Then** todos los controles muestran foco visible, no existen trampas de foco, el foco se mantiene al cambiar de modo y los botones de icono poseen etiquetas descriptivas accesibles.
5. **Given** un lector de pantalla activo mientras corre el temporizador, **When** transcurre la cuenta regresiva y ocurren eventos de inicio, pausa o fin, **Then** los anuncios accesibles comunican únicamente los cambios de estado relevantes sin anunciar cada segundo transcurrido.
6. **Given** el foco fuera de cualquier campo de texto editable, **When** el usuario pulsa `Espacio` o `R`, **Then** `Espacio` alterna iniciar/pausar y `R` reinicia el temporizador, con ambos atajos documentados en la interfaz; si el foco está dentro de un campo de texto o área de edición, esas teclas escriben caracteres normalmente sin activar atajos.

---

### User Story 4 - Configuración persistente y tema claro/oscuro (Priority: P2)

Como usuario con rutinas y preferencias visuales propias, quiero personalizar las duraciones de los modos, el intervalo de descanso largo, la meta diaria, el sonido, las notificaciones del sistema y el tema claro/oscuro, para adaptar la herramienta a mi ritmo de trabajo y entorno visual.

**Why this priority**: Permite ajustar los ciclos y preferencias de confort por encima de los valores estándar predeterminados, manteniendo continuidad entre sesiones.

**Independent Test**: Puede probarse abriendo el panel de configuración, modificando cada parámetro, cambiando el tema y recargando el navegador para confirmar la persistencia y el respeto inicial a la preferencia de color del sistema.

**Acceptance Scenarios**:

1. **Given** un usuario que abre la configuración por primera vez sin haber elegido un tema manualmente, **When** su sistema operativo tiene preferencia clara u oscura, **Then** la interfaz adopta un tema coherente y permite alternar manualmente entre tema claro y oscuro con reflejo en el atributo de tema del documento.
2. **Given** cambios realizados en duraciones (enfoque, descanso corto, descanso largo), intervalo de descanso largo, meta diaria, sonido, notificaciones y tema, **When** el usuario guarda o aplica los cambios y recarga la página, **Then** toda la configuración modificada se conserva exactamente.
3. **Given** valores inválidos ingresados en la configuración (por ejemplo duraciones cero o negativas), **When** el usuario intenta aplicarlos, **Then** el sistema muestra mensajes de validación accesibles vinculados al campo correspondiente e impide guardar valores inconsistentes.

---

### User Story 5 - Historial de sesiones y estadísticas diarias (Priority: P2)

Como usuario orientado a resultados, quiero consultar mi historial de sesiones completadas y el resumen de métricas del día actual frente a mi meta diaria, para evaluar mi constancia y el tiempo efectivo dedicado cada jornada.

**Why this priority**: Aporta visibilidad del progreso diario y consolida el valor analítico de combinar tareas Kanban con sesiones Pomodoro sin bloquear el flujo básico de P1.

**Independent Test**: Puede verificarse completando varias sesiones de enfoque y descanso (con y sin tarea vinculada) y marcando tareas en *Hecho*, comprobando que el historial y los contadores del día muestran los totales exactos y sobreviven a una recarga.

**Acceptance Scenarios**:

1. **Given** sesiones completadas durante el día actual, **When** el usuario consulta el resumen diario, **Then** visualiza la cantidad de Pomodoros completados hoy, los minutos de enfoque acumulados, el número de tareas en estado *Hecho* y el avance hacia la meta diaria configurada.
2. **Given** múltiples sesiones completadas en distintas horas o días, **When** el usuario abre o consulta el historial de sesiones, **Then** ve el detalle de cada sesión con fecha/hora, modo y duración (y referencia a la tarea asociada cuando exista), persistido tras recargar.

---

### User Story 6 - Experiencia responsive mobile-first y documentación del taller (Priority: P3)

Como usuario en dispositivos móviles o de escritorio y revisor del taller, quiero que la aplicación sea completamente usable entre `320px` y `1440px+` sin desbordamientos y cuente con todos los documentos y entregables en español, para garantizar calidad de producto y cumplimiento íntegro del taller.

**Why this priority**: Asegura la entrega final multi-dispositivo y documental exigida por `taller-pomodoro-agentico.md` una vez cubierto el comportamiento funcional y accesible principal.

**Independent Test**: Puede probarse inspeccionando la interfaz en los anchos `320px`, `375px`, `768px`, `1024px` y `1440px` y verificando la presencia y completitud de los entregables documentales en español.

**Acceptance Scenarios**:

1. **Given** cualquier pantalla con ancho entre `320px` y `1440px+`, **When** el usuario navega por el tablero Kanban, el temporizador, la configuración y el historial, **Then** todos los controles permanecen accesibles, legibles y sin desplazamiento horizontal.
2. **Given** una preferencia de movimiento reducido activada en el dispositivo del usuario, **When** interactúa con transiciones, avisos o cambios de tema, **Then** la interfaz reduce o elimina las animaciones intensas.
3. **Given** el repositorio del proyecto finalizado, **When** se revisan sus archivos y documentación, **Then** todos los entregables requeridos por el taller están redactados en español y la carpeta de referencia `C:\Proyectos_software\Prueba Swarm` permanece completamente intacta.

---

### Edge Cases

- **Pestaña en segundo plano o suspensión del equipo**: si el temporizador estaba corriendo mientras la pestaña quedó inactiva, al reanudarse o volver a primer plano debe descontar todo el tiempo real transcurrido (y completar la sesión si el tiempo llegó a cero, sin registrar múltiples sesiones duplicadas por un mismo ciclo).
- **Primera visita vs. tablero vaciado manualmente vs. JSON corrupto**: sin clave en almacenamiento local se siembran exactamente 3 tareas de ejemplo en español; si existe la clave con lista de tareas vacía (`tasks: []`), se respeta el tablero vacío; si los datos guardados están malformados o con estructura inválida, se restablece un estado limpio y seguro sin lanzar errores no capturados.
- **Audio bloqueado o sin soporte**: si el navegador bloquea la reproducción o el dispositivo carece de salida de audio, la finalización de sesión nunca falla silenciosamente; muestra el aviso visual en pantalla y usa vibración si está disponible.
- **Permiso de notificaciones denegado o revocado**: si el usuario rechaza o revoca permisos del sistema, la preferencia no bloquea la sesión y el aviso visual integrado en pantalla sigue informando la finalización.
- **Eliminación de tarea activa**: eliminar la tarea vinculada al temporizador mientras corre o está pausado limpia la referencia activa sin detener erróneamente la cuenta regresiva ni fallar al completar la sesión (registrando la sesión con tarea `null`).
- **Atajos de teclado dentro de formularios**: pulsar `Espacio` o `R` mientras el foco se encuentra en campos de entrada, áreas de texto, selectores o diálogos de edición de texto no debe iniciar, pausar ni reiniciar el temporizador.
- **Edición de duraciones en caliente**: cambiar la duración de un modo actualiza el tiempo restante inmediatamente solo cuando el temporizador está en reposo (`idle`); si la sesión está en curso o pausada, conserva el tiempo de la sesión activa y aplica la nueva duración al reiniciar o iniciar el siguiente ciclo.
- **Entradas inválidas en tareas o configuración**: títulos vacíos o compuestos solo por espacios, estimaciones menores a 1 o parámetros numéricos fuera de límites válidos deben rechazarse con retroalimentación accesible clara.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema MUST presentar un tablero Kanban con tres columnas fijas en español: *Por hacer*, *En progreso* y *Hecho*, con sus respectivos contadores de tareas.
- **FR-002**: Los usuarios MUST poder crear tareas especificando un título no vacío (obligatorio), descripción opcional, prioridad (*baja*, *media* o *alta*), estado inicial y cantidad estimada de Pomodoros (entero mayor o igual a 1).
- **FR-003**: Los usuarios MUST poder editar tareas existentes, eliminarlas, moverlas entre columnas y reordenarlas dentro de una misma columna manteniendo índices de orden consecutivos (`0..n-1`).
- **FR-004**: El sistema MUST persistir el estado completo localmente bajo la clave `kanban_pomodoro_v1` (esquema versión `1`) preservando compatibilidad con los campos de tareas, historial, configuración y tarea activa de la aplicación de referencia; MUST sembrar 3 tareas de ejemplo en español únicamente cuando no exista dicha clave, preservar `tasks: []` si el usuario vacía el tablero, y recuperarse de forma segura ante JSON corrupto o inválido.
- **FR-005**: El sistema MUST ofrecer un temporizador Pomodoro con tres modos configurables (*Enfoque*, *Descanso corto*, *Descanso largo*) y controles para iniciar, pausar, reiniciar y saltar al siguiente modo.
- **FR-006**: El temporizador MUST alternar automáticamente tras completar una sesión de *Enfoque* hacia *Descanso corto*, o hacia *Descanso largo* al alcanzar el intervalo configurado de sesiones de enfoque completadas.
- **FR-007**: El temporizador MUST calcular el tiempo restante a partir de tiempo real transcurrido para compensar con precisión la limitación de frecuencia de temporizadores en pestañas en segundo plano.
- **FR-008**: Los usuarios MUST poder vincular y desvincular una tarea del tablero como tarea activa del temporizador; al completarse una sesión de *Enfoque* con una tarea activa existente, el sistema MUST incrementar en `1` el contador de Pomodoros completados de esa tarea y limpiar la vinculación si la tarea es eliminada.
- **FR-009**: El sistema MUST registrar cada sesión completada en el historial persistente (`pomodoroHistory`) incluyendo identificador, tarea asociada (o `null`), modo, duración en minutos, fecha/hora ISO-8601 y clave de fecha local (`YYYY-MM-DD`).
- **FR-010**: El sistema MUST calcular y mostrar estadísticas del día actual: Pomodoros completados en el día, minutos de enfoque acumulados, cantidad de tareas en estado *Hecho* y progreso respecto a la meta diaria.
- **FR-011**: Los usuarios MUST poder configurar y persistir las duraciones de *Enfoque*, *Descanso corto* y *Descanso largo*, el intervalo de descanso largo, la meta diaria, la activación de sonido, las notificaciones del sistema y el tema (*oscuro* o *claro* reflejado en `data-theme` sobre `<html>`).
- **FR-012**: El sistema MUST reproducir una señal sonora exclusivamente al finalizar una sesión (nunca al pausar ni al reiniciar), únicamente tras haberse producido un gesto previo del usuario, respetando la preferencia de silencio y aplicando respaldo visual (y vibración si el dispositivo la soporta) cuando el audio no pueda reproducirse.
- **FR-013**: El sistema MUST mostrar notificaciones del sistema al finalizar una sesión cuando exista permiso explícito del usuario y la opción esté activada, y MUST mostrar siempre un aviso visual in-app accesible (`aria-live="polite"`) como notificación principal o de respaldo.
- **FR-014**: El sistema MUST habilitar los atajos de teclado `Espacio` (iniciar/pausar) y `R` (reiniciar), documentarlos visiblemente en la interfaz y desactivarlos cuando el foco se encuentre dentro de campos de edición de texto.
- **FR-015**: La interfaz MUST cumplir con WCAG 2.1 AA: operación completa por teclado (`Tab`, `Shift+Tab`, `Enter`, `Space`), foco visible preservado al cambiar de modo y libre de trampas, contraste mínimo `4.5:1` en texto normal y `3:1` en texto grande y componentes UI, etiquetas descriptivas en controles de icono y campos de formulario, anuncios `aria-live="polite"` solo en cambios de estado relevantes del temporizador (sin anunciar cada segundo), y respeto a `prefers-reduced-motion`.
- **FR-016**: La aplicación MUST ofrecer un diseño responsive mobile-first usable entre `320px` y `1440px+` sin desplazamiento horizontal, respetar `prefers-color-scheme` como tema inicial cuando no haya preferencia guardada y funcionar en las dos versiones más recientes de Chrome, Firefox, Safari y Edge.
- **FR-017**: La carpeta de referencia `C:\Proyectos_software\Prueba Swarm` MUST permanecer estrictamente en modo solo lectura; ninguna modificación podrá realizarse sobre sus archivos.
- **FR-018**: Toda la interfaz de usuario, mensajes, datos semilla y entregables documentales exigidos por `taller-pomodoro-agentico.md` (`README.md`, `requirements.md`, `design.md`, `architecture.md`, `retro.md` y lista de verificación de accesibilidad) MUST redactarse en español.

### Key Entities

- **Tarea**: Elemento de trabajo en el tablero Kanban con identificador único, título obligatorio, descripción opcional, estado de columna (*Por hacer*, *En progreso*, *Hecho*), prioridad (*baja*, *media*, *alta*), Pomodoros estimados (entero ≥ 1), Pomodoros completados (entero ≥ 0), índice de orden dentro de su columna y marcas temporales de creación y actualización.
- **Sesión Pomodoro**: Registro histórico de un bloque completado con identificador único, referencia opcional a la tarea asociada, modo (*Enfoque*, *Descanso corto*, *Descanso largo*), duración en minutos, instante de finalización y fecha local de registro.
- **Configuración de Usuario**: Conjunto persistente de preferencias: duraciones por modo (por defecto 25, 5 y 15 minutos), intervalo de descanso largo (por defecto 4), meta diaria (por defecto 8), preferencia de sonido (activado por defecto), notificaciones del sistema (desactivadas por defecto) y tema visual (*oscuro* o *claro*).
- **Estadísticas Diarias**: Resumen calculado para una fecha local con total de Pomodoros de enfoque completados, minutos de enfoque acumulados, tareas finalizadas, meta diaria vigente y sesiones del día.
- **Estado Persistido**: Documento raíz guardado bajo `kanban_pomodoro_v1` con versión de esquema (`1`), colección de tareas, historial de sesiones, configuración y referencia opcional a la tarea activa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un usuario puede crear una tarea, moverla a *En progreso*, vincularla al temporizador y completar un ciclo de enfoque en menos de 2 minutos de configuración inicial sin asistencia externa.
- **SC-002**: El 100% de las tareas, historial de sesiones y ajustes persisten íntegros tras recargar el navegador, y el 100% de las pruebas de almacenamiento corrupto recuperan una aplicación utilizable sin errores visibles ni bloqueos.
- **SC-003**: Tras dejar correr el temporizador durante 5 minutos con la pestaña en segundo plano, el tiempo mostrado al regresar presenta una desviación máxima de ±1 segundo respecto al tiempo real transcurrido.
- **SC-004**: El 100% de los flujos principales (crear/editar/mover/eliminar tarea, vincular tarea activa, operar temporizador, modificar configuración y cambiar tema) pueden completarse únicamente con teclado, con 0 errores críticos en auditoría automatizada de accesibilidad y puntuación de accesibilidad ≥ 90.
- **SC-005**: La interfaz mantiene legibilidad completa y 0 píxeles de desplazamiento horizontal en los anchos de referencia `320px`, `375px`, `768px`, `1024px` y `1440px`.
- **SC-006**: Al concluir cada sesión, el 100% de los usuarios reciben retroalimentación efectiva (sonora cuando está permitida y habilitada, y aviso visual integrado en todos los casos) sin fallos ni disparos falsos al pausar o reiniciar.
- **SC-007**: La versión desplegada alcanza puntuaciones ≥ 90 en móvil para Rendimiento, Accesibilidad, Buenas Prácticas y SEO, y el repositorio incluye completos en español todos los entregables definidos en `taller-pomodoro-agentico.md`.

## Assumptions

- Se mantienen como valores iniciales predeterminados los del contrato de referencia (`25` min enfoque, `5` min descanso corto, `15` min descanso largo, intervalo `4`, meta diaria `8`, sonido activado, notificaciones desactivadas).
- La aplicación opera de forma local para un único usuario en el navegador, sin cuentas, autenticación ni sincronización remota en servidor.
- La carpeta `C:\Proyectos_software\Prueba Swarm` contiene código y contrato de referencia en modo solo lectura; cualquier refactorización o evolución se realiza exclusivamente en `c:\Proyectos_software\PomodoroKanban`.
- La selección de arquitectura técnica, herramientas de compilación o ausencia de framework, diseño visual detallado y plan de implementación quedan diferidos a la fase `/speckit-plan` y sus artefactos correspondientes.
