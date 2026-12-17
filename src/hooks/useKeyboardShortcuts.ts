import { useEffect, useRef } from 'react';

export interface UseKeyboardShortcutsOptions {
  enabled?: boolean;
  onToggleRun: () => void;
  onReset: () => void;
}

const IGNORED_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A']);

function isIgnoredElement(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) {
    return false;
  }

  if (IGNORED_TAG_NAMES.has(target.tagName.toUpperCase())) {
    return true;
  }

  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }

  return (
    target.closest('[contenteditable]:not([contenteditable="false"]), [role="dialog"]') !== null
  );
}

function hasOpenDialog(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  return document.querySelector('[role="dialog"]:not([hidden]):not([aria-hidden="true"])') !== null;
}

/**
 * Registra atajos globales de teclado para el temporizador:
 * `Space` (iniciar/pausar) y `R` (reiniciar sin modificadores Ctrl/Meta/Alt).
 */
export function useKeyboardShortcuts({
  enabled = true,
  onToggleRun,
  onReset
}: UseKeyboardShortcutsOptions): void {
  const enabledRef = useRef<boolean>(enabled);
  const onToggleRunRef = useRef<() => void>(onToggleRun);
  const onResetRef = useRef<() => void>(onReset);

  useEffect(() => {
    enabledRef.current = enabled;
    onToggleRunRef.current = onToggleRun;
    onResetRef.current = onReset;
  }, [enabled, onToggleRun, onReset]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!enabledRef.current || event.defaultPrevented || event.repeat) {
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const activeElement = typeof document !== 'undefined' ? document.activeElement : null;
      if (isIgnoredElement(event.target) || isIgnoredElement(activeElement) || hasOpenDialog()) {
        return;
      }

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        onToggleRunRef.current();
        return;
      }

      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        onResetRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}

export default useKeyboardShortcuts;
