// Browser (system) notifications for installment alerts.
//
// Permission can only be requested from a click, so call
// requestNotificationPermission() from a button handler.
// If a service worker is registered (the PWA task), notifications go through it,
// which is the only way they work on phones. Otherwise we fall back to
// new Notification(), which works on desktop browsers.

const TITLES = {
  upcoming: 'Installment due soon',
  'due-today': 'Installment due today',
  overdue: 'Installment overdue',
};

/** 'granted' | 'denied' | 'default' (not asked yet) | 'unsupported' */
export function getNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

/** Asks the user for permission (only asks if they haven't decided yet). */
export async function requestNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    // Older Safari uses a callback and returns nothing, so fall back to .permission.
    const result = await Notification.requestPermission();
    return result ?? Notification.permission;
  } catch {
    return Notification.permission;
  }
}

async function getServiceWorkerRegistration() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  } catch {
    return null;
  }
}

/** Shows one notification. Returns true if it was shown, false if not. */
export async function showNotification(title, options = {}) {
  if (getNotificationPermission() !== 'granted') return false;

  const registration = await getServiceWorkerRegistration();
  if (registration) {
    try {
      await registration.showNotification(title, options);
      return true;
    } catch {
      // service worker not active yet: try the normal way below
    }
  }

  try {
    const notification = new Notification(title, options);
    return Boolean(notification);
  } catch {
    return false;
  }
}

/** Shows the notification for one alert from getDueInstallmentAlerts(). */
export function showInstallmentNotification(alert) {
  return showNotification(TITLES[alert.type] ?? 'Installment reminder', {
    body: alert.message,
    // Same tag = the browser replaces an old notification instead of stacking copies.
    tag: alert.key,
    // Overdue notifications stay on screen until the user dismisses them.
    requireInteraction: alert.type === 'overdue',
    data: { installmentId: alert.installmentId },
  });
}
