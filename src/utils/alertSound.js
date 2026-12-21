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

