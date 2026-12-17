<!--
Sync Impact Report
- Version change: template (unversioned) -> 1.0.0
- Modified principles:
  - Template Principle 1 -> I. Read-Only Legacy Reference & Contract Preservation
  - Template Principle 2 -> II. Modular Architecture & Strict Separation of Concerns
  - Template Principle 3 -> III. Accessibility-First (WCAG 2.1 AA — NON-NEGOTIABLE)
  - Template Principle 4 -> IV. Resilient Timer, Audio & Notification Behavior
  - Template Principle 5 -> V. Zero-Bloat Dependencies & Performance Discipline
  - (Added) -> VI. Test-Driven Verification & Workshop Deliverable Compliance
- Added sections:
  - Technical & Migration Constraints
  - Development Workflow & Quality Gates
- Removed sections: None
- Follow-up TODOs: None (all template placeholders resolved; remove this temporary Sync Impact Report comment before committing if desired)
-->

# PomodoroKanban Constitution

## Core Principles

### I. Read-Only Legacy Reference & Contract Preservation

`C:\Proyectos_software\Prueba Swarm` MUST be treated strictly as a read-only reference; no files in that directory may be created, modified, or deleted under any circumstance. All migration, refactoring, documentation, and new development MUST happen exclusively inside `c:\Proyectos_software\PomodoroKanban`. Existing functional capabilities from the reference application—Kanban task board (`todo`, `in-progress`, `done`), Pomodoro timer integration, Spanish-language UI, and the `kanban_pomodoro_v1` `localStorage` contract (`version: 1`, `tasks`, `pomodoroHistory`, `settings`, `activeTaskId`)—MUST be leveraged and preserved (or evolved only with explicit, backward-compatible schema versioning) rather than discarded without justification.

**Rationale:** Reusing the verified data model and working core modules from the reference implementation reduces regression risk while keeping the source repository untouched.

### II. Modular Architecture & Strict Separation of Concerns

Domain logic—including state store, persistence, pure Pomodoro timer engine, audio playback, and notification services—MUST remain strictly decoupled from DOM/UI rendering and presentation. Pure timer and state logic (such as `nextMode`, `formatTime`, `shouldLongBreak`, `createStore`, and `createPomodoroEngine`) MUST execute without requiring browser DOM globals so they remain independently testable in Node.js. Code quality standards MUST be enforced across the codebase: ESLint and Prettier formatting, clear self-explanatory naming, zero dead code, no `any` types, no leftover `console.log` statements, and no unnecessary `!important` CSS overrides.

**Rationale:** Separating business rules from the view layer prevents UI coupling, simplifies debugging, and guarantees deterministic unit testing as mandated by `taller-pomodoro-agentico.md` (`RNF-04`, `RNF-05`).

### III. Accessibility-First (WCAG 2.1 AA — NON-NEGOTIABLE)

All interactive controls MUST be reachable and operable via keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`) with visible focus indicators, zero focus traps, and preserved focus when switching timer modes. Color contrast MUST meet WCAG 2.1 AA thresholds (at least `4.5:1` for normal text and `3:1` for large text and UI components). The timer MUST announce meaningful state transitions (start, pause, session completion) via `aria-live="polite"` without spamming screen readers every second. Icon-only buttons MUST include descriptive `aria-label` attributes, configuration and task forms MUST pair inputs with explicit `<label>` elements and accessible validation messages, and animations MUST respect `prefers-reduced-motion`. Keyboard shortcuts (`Space` for play/pause, `R` for reset) SHOULD be supported and documented in the UI without interfering with active text inputs.

**Rationale:** Accessibility is a core non-negotiable requirement (`RNF-02`, section 5.3, and 20% of the workshop rubric), ensuring the application is usable by everyone regardless of input method or assistive technology.

### IV. Resilient Timer, Audio & Notification Behavior

Timer progression MUST compensate for browser background tab throttling by calculating elapsed time against wall-clock timestamps rather than relying solely on raw `setInterval` ticks. Completion audio MUST play only when a session naturally finishes (never on manual pause or reset), MUST unlock playback only after an explicit user gesture to comply with browser autoplay policies, MUST honor a persistent mute/volume preference, and MUST fall back gracefully (in-app visual banner/toast and/or device vibration when available) if `Audio` or the `Notification` API is blocked, denied, or unsupported. Persistence in `localStorage` MUST preserve intentionally empty user states (`tasks: []`), seed initial Spanish sample tasks only on first run when the storage key is absent, and recover safely to a valid default state if stored JSON is corrupted.

**Rationale:** Browser timers, autoplay restrictions, and storage edge cases are the primary failure points for web Pomodoro apps and must be handled defensively.

### V. Zero-Bloat Dependencies & Performance Discipline

Runtime dependencies MUST remain minimal (zero external runtime dependencies preferred, matching the reference application); any introduced library MUST be explicitly justified in `README.md` (`RNF-07`). The interface MUST follow a mobile-first layout that scales cleanly from `320px` to `1440px+` without horizontal scrolling, support light and dark themes that respect `prefers-color-scheme` alongside a persistent manual toggle, and operate across the latest two versions of Chrome, Firefox, Safari, and Edge. Production builds MUST achieve Lighthouse mobile scores of at least `90` across Performance, Accessibility, Best Practices, and SEO.

**Rationale:** Keeping the bundle lean and layout mobile-first guarantees fast load times, broad browser compatibility, and high Lighthouse scores without framework bloat.

### VI. Test-Driven Verification & Workshop Deliverable Compliance

Automated unit tests MUST cover pure Pomodoro engine calculations, state store mutations, `localStorage` persistence, and corrupted-storage recovery, and MUST pass before any implementation task is marked complete. Both code and documentation MUST satisfy the functional requirements (`RF-01`–`RF-09`), non-functional requirements (`RNF-01`–`RNF-08`), accessibility checklist, and Definition of Done in `taller-pomodoro-agentico.md`, including all required deliverables (`README.md`, `requirements.md`, `design.md`, `architecture.md`, `retro.md`, accessibility checklist, and a public reproducible HTTPS deployment).

**Rationale:** Enforcing automated tests and explicit deliverable checks ensures the migrated application fulfills every workshop evaluation criterion objectively.

## Technical & Migration Constraints

- **Reference Baseline (`CONTRACT.md`):** Migration builds upon the shared contract in `C:\Proyectos_software\Prueba Swarm\CONTRACT.md`: `kanban_pomodoro_v1` storage schema, DOM mount points (`#kanban-app`, `#pomodoro-sidebar-root`, `#toast-container`), root theme attribute (`document.documentElement.dataset.theme`), and semantic CSS custom properties (`--bg-*`, `--text-*`, `--border-*`, `--radius-*`, `--accent*`, `--font-*`, `--shadow-*`, `--ease-*`).
- **Design System Rules (`taller-pomodoro-agentico.md`):** Choose and document one visual style proposal in `design.md`, enforce a single primary chromatic accent for primary actions, limit typographic hierarchy to three scales (with `tabular-nums` on the timer display), use a `4px`/`8px` spacing scale, and define explicit `hover`, `focus`, `active`, `disabled`, and `loading` states for all interactive controls.
- **Deployment Target:** The application MUST be deployable as a reproducible static/SPA build hosted over HTTPS on GitHub Pages, Vercel, or Cloudflare Pages (`RNF-08`).

## Development Workflow & Quality Gates

- **Spec-Driven Incremental Workflow:** Specify requirements before writing code, decompose work into small reviewable tasks, keep architectural decisions documented (`README.md`, `architecture.md`), and verify changes critically after each iteration.
- **Mandatory Quality Gates:** Before considering any milestone complete, verify that:
  1. Unit tests pass for the store and Pomodoro timer engine.
  2. Lint and formatting checks pass (`ESLint` + `Prettier`) with zero warnings or dead code.
  3. Accessibility checks pass (full keyboard traversal, zero critical `axe` issues, Lighthouse Accessibility `>= 90`).
  4. Responsive layout is verified at `320px`, `375px`, `768px`, `1024px`, and `1440px` without horizontal overflow.
  5. Workshop documentation (`README.md` and relevant deliverable docs) reflects the current implementation.

## Governance

This constitution supersedes all ad-hoc development practices and governs every Spec Kit artifact (`spec.md`, `plan.md`, `tasks.md`) in `c:\Proyectos_software\PomodoroKanban`. Amendments to this document MUST include a written rationale, an impact assessment across existing specifications and code, and explicit user approval. Versioning follows semantic versioning: `MAJOR` for backward-incompatible principle removals or redefinitions, `MINOR` for new principles or materially expanded guidance, and `PATCH` for clarifications and wording refinements. Every specification, implementation plan, and code review MUST verify compliance with these principles, and any intentional deviation MUST be explicitly documented and approved.

**Version**: 1.0.0 | **Ratified**: 2026-12-17 | **Last Amended**: 2026-12-17
