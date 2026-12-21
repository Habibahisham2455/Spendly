import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// A fake AudioContext so the tests can run without a real browser.
function makeFakeAudioContext(initialState) {
  const created = { oscillators: 0 };
  class FakeAudioContext {
    constructor() {
      this.state = initialState;
      this.currentTime = 0;
      this.destination = {};
    }
    async resume() {
      this.state = 'running';
    }
    createOscillator() {
      created.oscillators += 1;
      return {
        frequency: { value: 0 },
        connect() {},
        start() {},
        stop() {},
      };
    }
    createGain() {
      const param = {
        setValueAtTime() {},
        exponentialRampToValueAtTime() {},
      };
      return { gain: param, connect() {} };
    }
  }
  return { FakeAudioContext, created };
}

// Reload the module each time, because it remembers its AudioContext.
async function loadModule() {
  vi.resetModules();
  return import('../src/utils/alertSound');
}

describe('alertSound', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false when the browser has no audio support', async () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', undefined);
    const { playAlertSound, unlockAudio } = await loadModule();
    expect(await unlockAudio()).toBe(false);
    expect(playAlertSound('overdue')).toBe(false);
  });

  it('does not play while the browser is still blocking sound', async () => {
    const { FakeAudioContext, created } = makeFakeAudioContext('suspended');
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const { playAlertSound } = await loadModule();
    expect(playAlertSound('upcoming')).toBe(false);
    expect(created.oscillators).toBe(0);
  });

  it('plays after unlockAudio, with more beeps for more urgent alerts', async () => {
    const { FakeAudioContext, created } = makeFakeAudioContext('suspended');
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const { playAlertSound, unlockAudio } = await loadModule();

    expect(await unlockAudio()).toBe(true);

    expect(playAlertSound('upcoming')).toBe(true);
    expect(created.oscillators).toBe(2);

    expect(playAlertSound('overdue')).toBe(true);
    expect(created.oscillators).toBe(2 + 4);
  });

  it('falls back to the upcoming sound for an unknown type', async () => {
    const { FakeAudioContext, created } = makeFakeAudioContext('running');
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const { playAlertSound } = await loadModule();
    expect(playAlertSound('something-else')).toBe(true);
    expect(created.oscillators).toBe(2);
  });
});
