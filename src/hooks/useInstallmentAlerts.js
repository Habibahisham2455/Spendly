import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FinanceContext } from '../context/FinanceContext';
import { getDueInstallmentAlerts } from '../utils/installmentAlerts';
import { playAlertSound, unlockAudio } from '../utils/alertSound';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showInstallmentNotification,
  showNotification,
} from '../utils/browserNotifications';

const ENABLED_KEY = 'smartspend:alerts-enabled';
const SEEN_KEY = 'smartspend:alerted-keys';
const CHECK_EVERY_MS = 60 * 1000;
const FIRST_CHECK_DELAY_MS = 800; // lets the "test beep" finish first
const MAX_SAVED_KEYS = 300;

// Small localStorage helpers that never crash the app if storage is blocked.
function readEnabled() {
  try {
    return localStorage.getItem(ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveEnabled(value) {
  try {
    localStorage.setItem(ENABLED_KEY, String(value));
  } catch {
    /* ignore */
  }
}

function readSeenKeys() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSeenKeys(keys) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(keys.slice(-MAX_SAVED_KEYS)));
  } catch {
    /* ignore */
  }
}

/**
 * Checks installments every minute while the app is open. When an alert is due
 * it plays a sound, shows a browser notification (if allowed) and calls onAlert.
 * Each alert fires once (see installmentAlerts.js).
 *
 * @param {Object}   [options]
 * @param {Function} [options.onAlert]  called with the list of new alerts
 * @returns {{ enabled, permission, enable, disable, requestPermission }}
 */
export default function useInstallmentAlerts({ onAlert } = {}) {
  const { installments, profile } = useContext(FinanceContext);
  const [enabled, setEnabled] = useState(readEnabled);
  const [permission, setPermission] = useState(getNotificationPermission);

  // Keep the latest onAlert without restarting the timer every render.
  const onAlertRef = useRef(onAlert);
  useEffect(() => {
    onAlertRef.current = onAlert;
  }, [onAlert]);

  const currency = profile?.currency;

  const runCheck = useCallback(() => {
    const seen = readSeenKeys();
    const alerts = getDueInstallmentAlerts(installments, {
      alreadyAlerted: seen,
      currency,
    });
    if (alerts.length === 0) return;

    // Alerts are sorted most urgent first, so the first one sets the sound.
    const soundPlayed = playAlertSound(alerts[0].type);
    const canNotify = getNotificationPermission() === 'granted';

    // If neither the sound nor a notification can reach the user yet (browser
    // still blocking sound, no permission), wait and retry after the next click.
    if (!soundPlayed && !canNotify) return;

    saveSeenKeys([...seen, ...alerts.map((a) => a.key)]);
    if (canNotify) alerts.forEach((a) => showInstallmentNotification(a));
    onAlertRef.current?.(alerts);
  }, [installments, currency]);

  useEffect(() => {
    if (!enabled) return undefined;

    const firstCheck = setTimeout(runCheck, FIRST_CHECK_DELAY_MS);
    const timer = setInterval(runCheck, CHECK_EVERY_MS);

    // After a page reload the browser blocks sound again until the first
    // click or keypress, so unlock it then and check right away.
    const onFirstInteraction = async () => {
      await unlockAudio();
      runCheck();
    };
    window.addEventListener('pointerdown', onFirstInteraction, { once: true });
    window.addEventListener('keydown', onFirstInteraction, { once: true });

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      // The user may have changed the permission in the browser settings.
      setPermission(getNotificationPermission());
      runCheck();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearTimeout(firstCheck);
      clearInterval(timer);
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('keydown', onFirstInteraction);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, runCheck]);

  // Must be called from a click: that is what lets the browser play sound
  // and show the notification permission prompt.
  const enable = useCallback(async () => {
    // Start both right away, inside the click, before any await.
    const permissionPromise = requestNotificationPermission();
    const audioPromise = unlockAudio();

    await audioPromise;
    playAlertSound('test'); // short beep so the user knows sound works

    const result = await permissionPromise;
    setPermission(result);
    if (result === 'granted') {
      showNotification('Installment alerts are on', {
        body: "We'll notify you when an installment is due.",
        tag: 'alerts-enabled',
      });
    }

    saveEnabled(true);
    setEnabled(true);
  }, []);

  const disable = useCallback(() => {
    saveEnabled(false);
    setEnabled(false);
  }, []);

  // For the "Allow notifications" button, if the user dismissed the prompt before.
  const requestPermission = useCallback(async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    return result;
  }, []);

  return { enabled, permission, enable, disable, requestPermission };
}
