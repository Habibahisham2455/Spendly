import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showNotification,
  showInstallmentNotification,
} from '../src/utils/browserNotifications';

// A fake Notification class that records what was created.
function makeFakeNotification(permission, requestResult = permission) {
  const shown = [];
  class FakeNotification {
    constructor(title, options) {
      shown.push({ title, options });
    }
  }
  FakeNotification.permission = permission;
  FakeNotification.requestPermission = vi.fn(async () => {
    FakeNotification.permission = requestResult;
    return requestResult;
  });
  return { FakeNotification, shown };
}

const sampleAlert = {
  type: 'overdue',
  key: 'overdue:a1:2026-12-20',
  message: '"Rent" is 3 days overdue (2,000 EGP)',
  installmentId: 'a1',
};

describe('browserNotifications', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unsupported when the browser has no Notification API', async () => {
    vi.stubGlobal('Notification', undefined);
    expect(getNotificationPermission()).toBe('unsupported');
    expect(await requestNotificationPermission()).toBe('unsupported');
    expect(await showNotification('Hi')).toBe(false);
  });

  it('reads the current permission', () => {
    const { FakeNotification } = makeFakeNotification('denied');
    vi.stubGlobal('Notification', FakeNotification);
    expect(getNotificationPermission()).toBe('denied');
  });

  it('asks only when the user has not decided yet', async () => {
    const asked = makeFakeNotification('default', 'granted');
    vi.stubGlobal('Notification', asked.FakeNotification);
    expect(await requestNotificationPermission()).toBe('granted');
    expect(asked.FakeNotification.requestPermission).toHaveBeenCalledTimes(1);

    const decided = makeFakeNotification('denied');
    vi.stubGlobal('Notification', decided.FakeNotification);
    expect(await requestNotificationPermission()).toBe('denied');
    expect(decided.FakeNotification.requestPermission).not.toHaveBeenCalled();
  });

  it('does not show anything without permission', async () => {
    const { FakeNotification, shown } = makeFakeNotification('default');
    vi.stubGlobal('Notification', FakeNotification);
    expect(await showNotification('Hi')).toBe(false);
    expect(shown).toHaveLength(0);
  });

  it('shows a notification with new Notification() when there is no service worker', async () => {
    const { FakeNotification, shown } = makeFakeNotification('granted');
    vi.stubGlobal('Notification', FakeNotification);
    vi.stubGlobal('navigator', {});
    expect(await showNotification('Hi', { body: 'Body' })).toBe(true);
    expect(shown).toEqual([{ title: 'Hi', options: { body: 'Body' } }]);
  });

  it('uses the service worker when one is registered', async () => {
    const { FakeNotification, shown } = makeFakeNotification('granted');
    const swShow = vi.fn(async () => {});
    vi.stubGlobal('Notification', FakeNotification);
    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistration: async () => ({ showNotification: swShow }) },
    });
    expect(await showNotification('Hi', { body: 'Body' })).toBe(true);
    expect(swShow).toHaveBeenCalledWith('Hi', { body: 'Body' });
    expect(shown).toHaveLength(0);
  });

  it('falls back to new Notification() if the service worker fails', async () => {
    const { FakeNotification, shown } = makeFakeNotification('granted');
    vi.stubGlobal('Notification', FakeNotification);
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration: async () => ({
          showNotification: async () => {
            throw new Error('no active worker');
          },
        }),
      },
    });
    expect(await showNotification('Hi')).toBe(true);
    expect(shown).toHaveLength(1);
  });

  it('builds the title, body and tag from an alert', async () => {
    const { FakeNotification, shown } = makeFakeNotification('granted');
    vi.stubGlobal('Notification', FakeNotification);
    vi.stubGlobal('navigator', {});
    await showInstallmentNotification(sampleAlert);
    expect(shown[0].title).toBe('Installment overdue');
    expect(shown[0].options.body).toBe(sampleAlert.message);
    expect(shown[0].options.tag).toBe(sampleAlert.key);
    expect(shown[0].options.requireInteraction).toBe(true);
  });

  it('uses a different title and no sticky flag for upcoming alerts', async () => {
    const { FakeNotification, shown } = makeFakeNotification('granted');
    vi.stubGlobal('Notification', FakeNotification);
    vi.stubGlobal('navigator', {});
    await showInstallmentNotification({ ...sampleAlert, type: 'upcoming' });
    expect(shown[0].title).toBe('Installment due soon');
    expect(shown[0].options.requireInteraction).toBe(false);
  });
});
