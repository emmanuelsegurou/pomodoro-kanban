# Taller: Pomodoro Timer con Agente de Código (OpenCode)

> **Archivo sugerido:** `taller-pomodoro-agentico.md`  
> **Duración estimada:** 6–10 horas (puede dividirse en 2–3 sesiones)  
> **Modalidad:** Individual o en parejas  
> **Nivel:** Intermedio (HTML/CSS/JS + fundamentos de React/Vue/Angular)

---

## 1. Descripción general

En este taller vas a construir una **aplicación de Pomodoro Timer** funcional, accesible, responsive y desplegada en producción. El diferencial es que trabajarás **en colaboración con un agente de código (OpenCode)**: tú defines requisitos, estilo y criterios de aceptación; el agente implementa, refactoriza y sugiere mejoras. Tu rol es de **arquitecto/a y director/a de producto**, no solo de programador/a.

El objetivo es doble:

1. **Producto:** una app Pomodoro completa, usable en desktop y mobile, con notificación sonora al finalizar sesiones.
2. **Proceso:** aprender a especificar, iterar y revisar código generado por un agente, manteniendo calidad, accesibilidad y mantenibilidad.

---

## 2. Objetivos de aprendizaje

Al finalizar el taller, deberías poder:

- [ ] Traducir una idea en **requisitos funcionales y no funcionales** verificables.
- [ ] Diseñar una **arquitectura modular** y reutilizable para una SPA pequeña.
- [ ] Implementar **gestión de estado** para temporizador, sesiones y preferencias.
- [ ] Aplicar **estándares de accesibilidad** (WCAG 2.1 AA): teclado, ARIA, foco, contraste.
- [ ] Usar **sonido y notificaciones** de forma responsable (permisos, fallbacks).
- [ ] Trabajar con un agente de código mediante **prompts estructurados**, iteración y revisión crítica.
- [ ] **Desplegar** la app en GitHub Pages, Vercel o Cloudflare Pages.

---

## 3. Prerrequisitos

- Conocimientos básicos de HTML, CSS y JavaScript moderno (ES6+).
- Nociones de un framework (React, Vue o Angular) **o** disposición a aprender lo mínimo.
- Cuenta en GitHub.
- Cuenta en Vercel / Cloudflare Pages / GitHub Pages.
- OpenCode instalado y configurado con el modelo que prefieras.
- Editor de código (VS Code recomendado) y navegador con DevTools.

---

## 4. Fases del taller

| Fase | Nombre | Duración sugerida | Entregable |
|------|--------|-------------------|------------|
| 0 | Kickoff y definición | 30 min | `README.md` inicial con visión y alcance |
| 1 | Requisitos y criterios de aceptación | 45 min | `requirements.md` |
| 2 | Diseño y propuesta de estilo | 45 min | `design.md` + moodboard/referencias |
| 3 | Arquitectura y plan técnico | 45 min | `architecture.md` + plan de tareas |
| 4 | Implementación asistida por agente | 3–5 h | Código funcional en rama `feat/mvp` |
| 5 | Accesibilidad, sonido y pulido | 1–2 h | Checklist AA + audio funcionando |
| 6 | Despliegue | 30 min | URL pública |
| 7 | Revisión final y retrospectiva | 30 min | `retro.md` + demo |

---

## 5. Requisitos

### 5.1 Requisitos funcionales (RF)

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| RF-01 | Iniciar, pausar y reiniciar el temporizador | Must | Botones accesibles por teclado; estado visible |
| RF-02 | Alternar entre modos: Enfoque, Descanso corto, Descanso largo | Must | Cambio de modo sin recargar; duración configurable |
| RF-03 | Configurar duraciones (enfoque, descanso corto, largo, intervalo de descanso largo) | Must | Persistencia en `localStorage` |
| RF-04 | Reproducir un sonido al finalizar una sesión | Must | Sonido audible; respeta preferencia de silencio; fallback si el navegador bloquea autoplay |
| RF-05 | Registrar sesiones completadas (contador y/o historial) | Should | Persistencia en `localStorage`; visible en UI |
| RF-06 | Notificación visual y/o del sistema al finalizar | Should | Si hay permiso de Notification API, muestra notificación; si no, banner in-app |
| RF-07 | Cambiar tema (claro/oscuro) o color de acento | Could | Persistencia; respeta `prefers-color-scheme` |
| RF-08 | Atajos de teclado (espacio = play/pausa, R = reiniciar) | Could | Documentados en la UI |
| RF-09 | Historial de sesiones con fecha y duración | Could | Lista paginada o últimos N |

### 5.2 Requisitos no funcionales (RNF)

| ID | Requisito | Criterio |
|----|-----------|----------|
| RNF-01 | Responsive | Usable de 320px a 1440px+ sin scroll horizontal |
| RNF-02 | Accesibilidad WCAG 2.1 AA | Contraste ≥ 4.5:1, foco visible, navegación completa por teclado, ARIA correcto |
| RNF-03 | Rendimiento | Lighthouse Performance ≥ 90 en mobile |
| RNF-04 | Modularidad | Componentes/hooks/servicios separados; sin lógica de negocio en la vista |
| RNF-05 | Mantenibilidad | ESLint + Prettier; nombres claros; sin código muerto |
| RNF-06 | Compatibilidad | Últimas 2 versiones de Chrome, Firefox, Safari y Edge |
| RNF-07 | Sin dependencias innecesarias | Justificar cada librería añadida en el README |
| RNF-08 | Despliegue | URL pública con HTTPS y build reproducible |

### 5.3 Requisitos de accesibilidad (checklist)

- [ ] Todos los controles son alcanzables y operables con teclado (`Tab`, `Shift+Tab`, `Enter`, `Space`).
- [ ] El foco es visible y no se pierde al cambiar de modo.
- [ ] El temporizador expone su estado con `aria-live="polite"` (sin spamear cada segundo; anunciar cambios relevantes: inicio, pausa, fin).
- [ ] Los botones tienen `aria-label` descriptivo cuando el icono no es suficiente.
- [ ] El sonido tiene control de volumen/mute y no se reproduce automáticamente sin interacción previa.
- [ ] Contraste de texto y componentes ≥ 4.5:1 (texto normal) y ≥ 3:1 (texto grande/UI).
- [ ] Respeta `prefers-reduced-motion` (sin animaciones agresivas).
- [ ] Formularios de configuración con `label` asociado y mensajes de error accesibles.

### 5.4 Requisitos de sonido y notificaciones

- [ ] El sonido se dispara **solo** al finalizar una sesión (no al pausar).
- [ ] Debe existir un **gesto de usuario** previo para desbloquear audio (política de autoplay).
- [ ] Fallback si `Audio` falla: vibración (si disponible) o notificación visual.
- [ ] Preferencia de mute persistente.
- [ ] (Opcional) Notification API con permiso explícito y fallback in-app.

---

## 6. Recursos

### 6.1 Inspiración de UI/UX

- [time.fyi – Pomodoro Timer](https://time.fyi) — minimalismo, tipografía grande, foco en el tiempo.
- [Pomofocus – Pomodoro Tracker](https://pomofocus.io) — claridad de modos, configuración accesible, historial.
- [Pomodoro Technique – Cirillo](https://www.pomodorotechnique.com) — base conceptual.
- Dribbble / Behance: búsqueda `pomodoro timer ui`.
- Mobbin: patrones de temporizadores y timers en apps móviles.

### 6.2 Documentación técnica

- [MDN – Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
- [MDN – Notification API](https://developer.mozilla.org/docs/Web/API/Notifications_API)
- [MDN – ARIA live regions](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/ARIA_Live_Regions)
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [WCAG 2.1 Quick Ref](https://www.w3.org/WAI/WCAG21/quickref/)
- [web.dev – Accessibility](https://web.dev/accessibility/)
- [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview)

### 6.3 Herramientas

- **OpenCode** (agente de código) — [documentación oficial](https://opencode.ai)
- **Vite** (si usas framework) — [vitejs.dev](https://vitejs.dev)
- **ESLint + Prettier**
- **axe DevTools** (extensión) y **Lighthouse** (DevTools)
- **GitHub Pages / Vercel / Cloudflare Pages** para despliegue
- **Figma / Excalidraw** para wireframes rápidos

### 6.4 Assets de sonido

- [Freesound](https://freesound.org) (buscar "bell", "chime", "notification" con licencia CC0)
- [Mixkit – Free Sound Effects](https://mixkit.co/free-sound-effects/)
- Alternativa: generar un tono con Web Audio API (sin assets externos).

---

## 7. Propuestas de estilo

Elige **una** propuesta como base y adáptala. Documenta tu elección en `design.md`.

### Propuesta A — "Minimal Focus" (inspirada en time.fyi)

- **Concepto:** el tiempo es el protagonista. Cero ruido visual.
- **Paleta:** fondo `#0F172A` (dark) / `#F8FAFC` (light); texto `#E2E8F0` / `#0F172A`; acento `#38BDF8`.
- **Tipografía:** `Inter` o `Manrope` para UI; número del timer en `tabular-nums`, tamaño `clamp(4rem, 15vw, 10rem)`.
- **Layout:** timer centrado, controles debajo, configuración en un drawer lateral.
- **Microinteracciones:** transición suave de opacidad al cambiar de modo; sin animaciones de rebote.
- **Accesibilidad:** alto contraste, foco con `outline` de 2px en acento.

### Propuesta B — "Pomodoro Clásico" (inspirada en Pomofocus)

- **Concepto:** familiar, cálido, con personalidad.
- **Paleta:** rojo tomate `#BA4949` (enfoque), verde `#38858A` (descanso corto), azul `#397097` (descanso largo); fondo claro `#FAF8F5`.
- **Tipografía:** `Poppins` o `Nunito`; títulos semibold, timer bold.
- **Layout:** tarjeta central con sombra suave, tabs de modo arriba, botón principal grande.
- **Microinteracciones:** cambio de color de fondo por modo con transición de 300ms.
- **Accesibilidad:** verificar contraste de rojo/verde sobre blanco (ajustar a tonos más oscuros si es necesario).

### Propuesta C — "Neo Brutalist"

- **Concepto:** bordes gruesos, sombras duras, tipografía mono.
- **Paleta:** fondo `#FFFDF5`; tinta `#111`; acento `#FF5C00`; secundario `#00E0FF`.
- **Tipografía:** `Space Grotesk` + `JetBrains Mono` para el timer.
- **Layout:** bloques con `border: 3px solid`, `box-shadow: 6px 6px 0 #111`.
- **Microinteracciones:** botones que "presionan" con translate.
- **Accesibilidad:** el alto contraste es natural; cuidar el foco (usar `outline` de 3px).

### Propuesta D — "Glassmorphism Soft"

- **Concepto:** tarjetas translúcidas sobre fondo con gradiente.
- **Paleta:** gradiente `#667EEA → #764BA2`; tarjeta `rgba(255,255,255,0.15)` con `backdrop-filter: blur(12px)`.
- **Tipografía:** `SF Pro` / `Inter`.
- **Layout:** timer en tarjeta central, controles flotantes.
- **Microinteracciones:** hover con elevación sutil.
- **Accesibilidad:** **cuidado** con contraste sobre fondos translúcidos; probar con axe.

### Reglas transversales de estilo

- **Mobile-first:** diseña primero a 375px, luego escala.
- **Un solo acento cromático** para acciones primarias.
- **Jerarquía tipográfica:** 3 tamaños máximo (timer, títulos, cuerpo).
- **Espaciado:** escala de 4/8px (`4, 8, 12, 16, 24, 32, 48`).
- **Estados:** hover, focus, active, disabled, loading definidos para todo control interactivo.
- **Tema oscuro:** usar `prefers-color-scheme` y toggle manual persistente.

---

## 8. Cómo trabajar con OpenCode

### 8.1 Principios

1. **Especifica antes de pedir.** El agente rinde mejor con requisitos claros y criterios de aceptación.
2. **Itera en pasos pequeños.** Una tarea por prompt; revisa antes de avanzar.
3. **Revisa críticamente.** No aceptes código que no entiendas; pide explicaciones.
4. **Mantén el control de la arquitectura.** Tú decides estructura; el agente implementa.
5. **Documenta decisiones.** Cada cambio relevante se refleja en `README.md` o `architecture.md`.

### 8.2 Flujo recomendado

```
1. Definir requisitos (tú)
2. Pedir al agente que proponga arquitectura y plan de tareas
3. Revisar y ajustar el plan
4. Implementar tarea por tarea con prompts específicos
5. Revisar código + correr tests/lint
6. Pedir revisión de accesibilidad y rendimiento
7. Desplegar
```

### 8.3 Plantilla de prompt inicial (kickoff)

```text
Actúa como desarrollador/a frontend senior. Vamos a construir una app Pomodoro Timer.

Contexto:
- Stack: [React + Vite / Vue + Vite / Angular / Vanilla JS]
- Estilo: [Propuesta A/B/C/D]
- Requisitos: ver requirements.md adjunto
- Criterios de accesibilidad: WCAG 2.1 AA

Tarea:
1. Propón una arquitectura de carpetas modular y reutilizable.
2. Lista los componentes/hooks/servicios necesarios.
3. Descompón el trabajo en tareas pequeñas y ordenadas (checklist).
4. No escribas código todavía; espera mi confirmación.

Restricciones:
- Sin dependencias innecesarias; justifica cada una.
- Lógica de negocio separada de la UI.
- Todo control debe ser accesible por teclado.
```

### 8.4 Plantilla de prompt por tarea

```text
Tarea: [nombre de la tarea]
Contexto: [archivo(s) relevantes y su propósito]
Criterios de aceptación:
- [ ] ...
- [ ] ...

Restricciones:
- Mantén el estilo del código existente.
- No rompas la accesibilidad (foco, ARIA, teclado).
- Añade tests si aplica.

Entrega:
- Diff o archivos completos.
- Explicación breve de decisiones.
- Riesgos o trade-offs.
```

### 8.5 Plantilla de prompt de revisión

```text
Revisa el código de [archivo/componente] con foco en:
1. Accesibilidad (WCAG 2.1 AA): teclado, ARIA, contraste, foco.
2. Rendimiento: re-renders innecesarios, listeners, timers.
3. Mantenibilidad: acoplamiento, nombres, duplicación.
4. Casos borde: pestaña en background, cambio de modo a mitad de sesión, recarga.

Devuelve:
- Lista priorizada de hallazgos (Alto/Medio/Bajo).
- Parches sugeridos.
- Qué NO cambiar y por qué.
```

### 8.6 Buenas prácticas con el agente

- **Pide planes antes de código** en tareas grandes.
- **Usa checklists** en los prompts para que el agente se autoevalúe.
- **Exige explicaciones** de decisiones no obvias.
- **Prohíbe** `any`, `console.log` olvidados, `!important` innecesarios, y dependencias no justificadas.
- **Revisa diffs** línea por línea en cambios críticos (timer, audio, accesibilidad).
- **Pide tests** para la lógica del temporizador (funciones puras: `nextMode`, `formatTime`, `shouldLongBreak`).
- **Cierra el bucle:** después de cada iteración, actualiza `README.md`.

### 8.7 Errores comunes a evitar

- Aceptar código sin entenderlo.
- Pedir "haz toda la app" en un solo prompt.
- Ignorar el estado del timer cuando la pestaña está en background (`setInterval` se throttlea).
- Reproducir audio sin gesto de usuario (bloqueo de autoplay).
- Olvidar `aria-live` o spamear el lector de pantalla cada segundo.
- No persistir configuración y perderla al recargar.
- No probar en mobile real o con teclado.

---

## 9. Entregables

1. **Repositorio público** en GitHub con:
   - Código fuente.
   - `README.md` con descripción, stack, cómo correr, cómo desplegar, decisiones y limitaciones.
   - `requirements.md`, `design.md`, `architecture.md`.
   - `retro.md` con retrospectiva del taller.
2. **URL pública** desplegada (GitHub Pages, Vercel o Cloudflare Pages).
3. **Demo en video** (2–3 min) mostrando:
   - Flujo completo: iniciar → pausar → completar sesión → sonido → cambio de modo.
   - Navegación por teclado.
   - Vista mobile.
   - Configuración persistente tras recarga.
4. **Checklist de accesibilidad** completada (en `README.md` o `a11y.md`).
5. **Capturas de Lighthouse** (Performance, Accessibility, Best Practices, SEO) ≥ 90 en mobile.

---

## 10. Rúbrica de evaluación (100 pts)

| Criterio | Peso | Excelente (100%) | Aceptable (60%) | Insuficiente (0–30%) |
|----------|------|------------------|-----------------|----------------------|
| Funcionalidad RF | 25 | Todos los "Must" + la mayoría "Should" | "Must" completos | Faltan "Must" |
| Accesibilidad | 20 | WCAG AA verificado con axe + teclado + lector | Algunos issues menores | Sin teclado o ARIA |
| Responsive y UI | 15 | Perfecto 320–1440px, estilo coherente | Funciona en mobile y desktop | Se rompe en mobile |
| Arquitectura y modularidad | 15 | Componentes/hooks claros, lógica separada | Algo acoplado pero funcional | Todo en un archivo |
| Uso del agente | 10 | Prompts estructurados, revisión crítica, iteración | Uso básico | Copia/pega sin revisar |
| Despliegue y documentación | 10 | URL pública + README completo | URL o README parcial | Sin despliegue |
| Sonido y notificaciones | 5 | Funciona con fallbacks y permisos | Funciona con issues | No funciona |

---

## 11. Cronograma sugerido (2 sesiones)

**Sesión 1 (4 h)**
- 0:00–0:30 Kickoff y visión
- 0:30–1:15 Requisitos y criterios de aceptación
- 1:15–2:00 Diseño y propuesta de estilo
- 2:00–2:45 Arquitectura y plan con el agente
- 2:45–4:00 Implementación del MVP (timer + modos + controles)

**Sesión 2 (4 h)**
- 0:00–1:00 Sonido, notificaciones y persistencia
- 1:00–2:00 Accesibilidad y pulido visual
- 2:00–2:45 Tests, lint y revisión con el agente
- 2:45–3:30 Despliegue y Lighthouse
- 3:30–4:00 Demo, retrospectiva y entrega

---

## 12. Definición de "Done"

- [ ] Todos los requisitos "Must" implementados y verificados.
- [ ] Navegación completa por teclado sin trampas de foco.
- [ ] axe DevTools sin errores críticos; Lighthouse Accessibility ≥ 90.
- [ ] Sonido funciona tras gesto de usuario y respeta mute.
- [ ] Configuración y sesiones persisten tras recarga.
- [ ] Responsive verificado en 320, 375, 768, 1024, 1440px.
- [ ] URL pública funcionando.
- [ ] README con instrucciones y decisiones.
- [ ] Retrospectiva escrita.

---

## 13. Plantilla de `requirements.md`

```markdown
# Requisitos – Pomodoro Timer

## Visión
[Una frase: qué es y para quién]

## RF
| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| RF-01 | ... | Must | ... |

## RNF
| ID | Requisito | Criterio |
|----|-----------|----------|
| RNF-01 | ... | ... |

## Fuera de alcance
- ...
```

---

## 14. Plantilla de `design.md`

```markdown
# Diseño – Pomodoro Timer

## Propuesta elegida
[ A / B / C / D ] + justificación breve.

## Paleta
- Fondo: `#...`
- Texto: `#...`
- Acento: `#...`
- Estados: hover `#...`, focus `#...`, disabled `#...`

## Tipografía
- UI: [fuente], pesos [400, 600]
- Timer: [fuente], `tabular-nums`

## Layout
[Wireframe ASCII o enlace a Figma/Excalidraw]

## Componentes
- TimerDisplay
- ModeTabs
- ControlButtons
- SettingsDrawer
- SessionHistory

## Accesibilidad
- Contraste verificado: [sí/no, herramienta]
- Foco: [estilo]
- Reduced motion: [sí/no]
```

---

## 15. Plantilla de `retro.md`

```markdown
# Retrospectiva

## Qué funcionó
- ...

## Qué no funcionó
- ...

## Qué haría distinto
- ...

## Aprendizajes sobre trabajar con el agente
- ...

## Próximos pasos (si continuara)
- ...
```

---

## 16. Licencia y créditos

- Código: [MIT / Apache 2.0 / tu elección].
- Sonidos: indicar fuente y licencia (CC0 recomendado).
- Inspiración UI: acreditar time.fyi y Pomofocus en el README.

---

**Fin del taller.** Guarda este archivo como `taller-pomodoro-agentico.md` y compártelo con tu equipo o comunidad.