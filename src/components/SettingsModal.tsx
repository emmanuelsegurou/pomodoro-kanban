import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { Settings, ThemeMode } from '../core/state';

/**
 * Estado del permiso de notificaciones del navegador.
 */
export type NotificationPermissionStatus = NotificationPermission | 'unsupported';

/**
 * Propiedades del modal de configuración del temporizador y preferencias.
 */
export interface SettingsModalProps {
  isOpen: boolean;
  settings: Settings;
  notificationPermission: NotificationPermissionStatus;
  onSave: (nextSettings: Partial<Settings>) => void;
  onClose: () => void;
  onRequestNotificationPermission: () => void | Promise<NotificationPermissionStatus | void>;
}

type NumericSettingKey =
  'workMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'longBreakInterval' | 'dailyGoal';

type NumericFormDraft = Record<NumericSettingKey, string>;
type NumericFormErrors = Partial<Record<NumericSettingKey, string>>;

interface NumericFieldMeta {
  key: NumericSettingKey;
  label: string;
}

const NUMERIC_FIELDS: readonly NumericFieldMeta[] = [
  { key: 'workMinutes', label: 'Duración de enfoque (min)' },
  { key: 'shortBreakMinutes', label: 'Descanso corto (min)' },
  { key: 'longBreakMinutes', label: 'Descanso largo (min)' },
  { key: 'longBreakInterval', label: 'Intervalo de descanso largo (ciclos)' },
  { key: 'dailyGoal', label: 'Meta diaria (pomodoros)' }
];

const PERMISSION_STATUS_TEXT: Record<NotificationPermissionStatus, string> = {
  granted: 'Permiso del navegador: concedido.',
  denied: 'Permiso del navegador: denegado desde la configuración del sitio.',
  default: 'Permiso del navegador: pendiente de autorización.',
  unsupported: 'Tu navegador no es compatible con notificaciones del sistema.'
};

function buildNumericDraft(settings: Settings): NumericFormDraft {
  return {
    workMinutes: String(settings.workMinutes),
    shortBreakMinutes: String(settings.shortBreakMinutes),
    longBreakMinutes: String(settings.longBreakMinutes),
    longBreakInterval: String(settings.longBreakInterval),
    dailyGoal: String(settings.dailyGoal)
  };
}

function validateNumericValue(rawValue: string): string | undefined {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return 'Ingresa un valor mayor o igual a 1.';
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || Math.floor(parsed) < 1) {
    return 'El valor debe ser un número entero mayor o igual a 1.';
  }
  return undefined;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'a[href]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('hidden') && el.offsetParent !== null
  );
}

/**
 * Modal accesible para editar las preferencias del temporizador Pomodoro y la interfaz.
 */
export function SettingsModal({
  isOpen,
  settings,
  notificationPermission,
  onSave,
  onClose,
  onRequestNotificationPermission
}: SettingsModalProps) {
  const titleId = useId();
  const baseFieldId = useId();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef<boolean>(false);

  const [numericDraft, setNumericDraft] = useState<NumericFormDraft>(() =>
    buildNumericDraft(settings)
  );
  const [errors, setErrors] = useState<NumericFormErrors>({});
  const [soundEnabled, setSoundEnabled] = useState<boolean>(settings.soundEnabled);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    settings.notificationsEnabled
  );
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);

  // Sincronizar borrador al abrir el modal y restaurar foco al disparador al cerrarlo
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setNumericDraft(buildNumericDraft(settings));
      setErrors({});
      setSoundEnabled(settings.soundEnabled);
      setNotificationsEnabled(settings.notificationsEnabled);
      setTheme(settings.theme);
      wasOpenRef.current = true;

      globalThis.requestAnimationFrame(() => {
        firstInputRef.current?.focus();
      });
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const trigger = previousFocusRef.current;
      previousFocusRef.current = null;
      if (trigger && trigger.isConnected) {
        trigger.focus();
      }
    }
  }, [isOpen, settings]);

  // Restaurar foco si el componente se desmonta estando abierto
  useEffect(() => {
    return () => {
      if (wasOpenRef.current && previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  // Manejar cierre con Escape y trampa de tabulación dentro del diálogo
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = getFocusableElements(dialogRef.current);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleNumericChange(key: NumericSettingKey, value: string): void {
    setNumericDraft((prev) => ({ ...prev, [key]: value }));
    const fieldError = validateNumericValue(value);
    setErrors((prev) => {
      if (!fieldError) {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: fieldError };
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const nextErrors: NumericFormErrors = {};
    for (const field of NUMERIC_FIELDS) {
      const error = validateNumericValue(numericDraft[field.key]);
      if (error) {
        nextErrors[field.key] = error;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalidField = NUMERIC_FIELDS.find((field) => nextErrors[field.key]);
      if (firstInvalidField) {
        const invalidEl = document.getElementById(`${baseFieldId}-${firstInvalidField.key}`);
        invalidEl?.focus();
      }
      return;
    }

    onSave({
      workMinutes: Math.floor(Number(numericDraft.workMinutes)),
      shortBreakMinutes: Math.floor(Number(numericDraft.shortBreakMinutes)),
      longBreakMinutes: Math.floor(Number(numericDraft.longBreakMinutes)),
      longBreakInterval: Math.floor(Number(numericDraft.longBreakInterval)),
      dailyGoal: Math.floor(Number(numericDraft.dailyGoal)),
      soundEnabled,
      notificationsEnabled,
      theme
    });
    onClose();
  }

  const soundId = `${baseFieldId}-soundEnabled`;
  const notificationsId = `${baseFieldId}-notificationsEnabled`;
  const themeId = `${baseFieldId}-theme`;

  return (
    <div
      className="modal-backdrop is-open"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">
            Configuración de Pomodoro
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Cerrar configuración"
          >
            <svg
              className="icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <form className="settings-form" onSubmit={handleSubmit} noValidate>
          <div className="settings-grid">
            {NUMERIC_FIELDS.map((field, index) => {
              const inputId = `${baseFieldId}-${field.key}`;
              const errorId = `${inputId}-error`;
              const errorMessage = errors[field.key];
              return (
                <div key={field.key} className="form-field">
                  <label className="form-label" htmlFor={inputId}>
                    {field.label}
                  </label>
                  <input
                    ref={index === 0 ? firstInputRef : undefined}
                    id={inputId}
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    className="form-control tabular-nums"
                    value={numericDraft[field.key]}
                    aria-invalid={Boolean(errorMessage)}
                    aria-describedby={errorMessage ? errorId : undefined}
                    onChange={(event) => handleNumericChange(field.key, event.target.value)}
                  />
                  {errorMessage ? (
                    <p id={errorId} className="form-error" role="alert">
                      {errorMessage}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor={themeId}>
              Tema de la interfaz
            </label>
            <select
              id={themeId}
              className="form-control"
              value={theme}
              onChange={(event) => setTheme(event.target.value === 'light' ? 'light' : 'dark')}
            >
              <option value="dark">Oscuro</option>
              <option value="light">Claro</option>
            </select>
          </div>

          <div className="settings-toggles">
            <div className="form-checkbox">
              <input
                id={soundId}
                type="checkbox"
                checked={soundEnabled}
                onChange={(event) => setSoundEnabled(event.target.checked)}
              />
              <label htmlFor={soundId}>Sonido al finalizar sesión</label>
            </div>

            <div className="settings-notification-group">
              <div className="form-checkbox">
                <input
                  id={notificationsId}
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(event) => setNotificationsEnabled(event.target.checked)}
                />
                <label htmlFor={notificationsId}>Notificaciones del navegador</label>
              </div>
              <p className="form-hint">{PERMISSION_STATUS_TEXT[notificationPermission]}</p>
              <button
                type="button"
                className="btn btn-secondary settings-permission-btn"
                disabled={
                  notificationPermission === 'granted' || notificationPermission === 'unsupported'
                }
                onClick={() => {
                  void onRequestNotificationPermission();
                }}
              >
                {notificationPermission === 'granted'
                  ? 'Permiso concedido'
                  : 'Solicitar permiso del navegador'}
              </button>
            </div>
          </div>

          <div className="modal-footer">
            <div className="modal-footer-right">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Guardar cambios
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SettingsModal;
