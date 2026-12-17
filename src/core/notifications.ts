/**
 * Servicio seguro de notificaciones del navegador con respaldo ante ausencia de soporte o permiso.
 */

export interface SessionNotificationPayload {
  title: string;
  body: string;
  enabled: boolean;
}

function isNotificationSupported(): boolean {
  try {
    return (
      typeof globalThis !== 'undefined' &&
      typeof globalThis.Notification === 'function' &&
      typeof globalThis.Notification.permission === 'string'
    );
  } catch {
    return false;
  }
}

/**
 * Obtiene el estado actual del permiso de notificaciones o `'unsupported'` si no está disponible.
 */
export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }
  try {
    return globalThis.Notification.permission;
  } catch {
    return 'unsupported';
  }
}

/**
 * Solicita permiso de notificaciones del sistema de forma segura sin propagar excepciones.
 */
export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  try {
    const currentPermission = globalThis.Notification.permission;
    if (currentPermission !== 'default') {
      return currentPermission;
    }
    if (typeof globalThis.Notification.requestPermission !== 'function') {
      return 'unsupported';
    }
    return await Promise.resolve(globalThis.Notification.requestPermission());
  } catch {
    return getNotificationPermission();
  }
}

/**
 * Envía una notificación del sistema solo si está habilitada y el permiso fue concedido.
 * Retorna `false` en caso contrario para que la interfaz utilice su aviso visual integrado.
 */
export function notifySessionComplete(payload: SessionNotificationPayload): boolean {
  if (!payload.enabled || getNotificationPermission() !== 'granted') {
    return false;
  }

  try {
    new globalThis.Notification(payload.title, {
      body: payload.body
    });
    return true;
  } catch {
    return false;
  }
}
