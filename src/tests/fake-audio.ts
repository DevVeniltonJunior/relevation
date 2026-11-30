import { GESTURE_EVENTS } from '@/features/music/MusicProvider';

/**
 * How the fake browser treats `AudioContext.resume()` outside a user gesture:
 * - `allowed`: autoplay is permitted (e.g. desktop Chrome after earlier visits).
 * - `pending`: Chrome-like, the promise waits until a gesture resumes the context.
 * - `rejected`: the promise rejects with NotAllowedError.
 */
export type AutoplayPolicy = 'allowed' | 'pending' | 'rejected';

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
  cancelScheduledValues: vi.fn(),
});
const node = () => ({ connect: vi.fn((target: unknown) => target), gain: param() });

export interface FakeAudio {
  contexts: FakeAudioContext[];
  oscillators: () => number;
  setPolicy: (policy: AutoplayPolicy) => void;
  /** Whether gestures unlock audio; some browsers refuse a gesture (e.g. a scroll-like touch). */
  honorGestures: (honor: boolean) => void;
  /** The single context, failing if more than one was ever created. */
  context: () => FakeAudioContext;
  restore: () => void;
}

export class FakeAudioContext {
  static env: {
    policy: AutoplayPolicy;
    gesture: boolean;
    honorGestures: boolean;
    oscillators: number;
  } | null = null;
  static created: FakeAudioContext[] = [];

  state: AudioContextState = 'suspended';
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  onstatechange: (() => void) | null = null;
  private waiting: (() => void)[] = [];

  constructor() {
    FakeAudioContext.created.push(this);
    if (FakeAudioContext.env?.policy === 'allowed') this.state = 'running';
  }

  createGain = () => node();
  createDelay = () => ({ ...node(), delayTime: param() });
  createBiquadFilter = () => ({ ...node(), type: '', frequency: param() });
  createOscillator = () => {
    FakeAudioContext.env!.oscillators++;
    return { ...node(), frequency: param(), start: vi.fn(), stop: vi.fn() };
  };
  createBuffer = vi.fn(() => ({}));
  createBufferSource = vi.fn(() => ({ ...node(), buffer: null, start: vi.fn() }));

  resume = vi.fn((): Promise<void> => {
    if (this.state === 'closed') return Promise.reject(new DOMException('closed'));
    const env = FakeAudioContext.env!;
    if ((env.gesture && env.honorGestures) || env.policy === 'allowed') {
      this.setState('running');
      return Promise.resolve();
    }
    if (env.policy === 'rejected') return Promise.reject(new DOMException('', 'NotAllowedError'));
    return new Promise((resolve) => this.waiting.push(resolve));
  });

  suspend = vi.fn(() => {
    this.setState('suspended');
    return Promise.resolve();
  });

  close = vi.fn(() => {
    this.setState('closed');
    return Promise.resolve();
  });

  /** Simulates the browser interrupting audio, e.g. an incoming call on iOS. */
  interrupt() {
    this.setState('suspended');
  }

  private setState(state: AudioContextState) {
    if (this.state === state) return;
    this.state = state;
    if (state === 'running') this.waiting.splice(0).forEach((resolve) => resolve());
    this.onstatechange?.();
  }
}

/**
 * Installs a fake Web Audio API. Gestures are tracked like a browser's
 * transient user activation: true while a tap, click or key press is being
 * dispatched.
 */
export function installFakeAudio(policy: AutoplayPolicy = 'allowed'): FakeAudio {
  FakeAudioContext.created = [];
  FakeAudioContext.env = { policy, gesture: false, honorGestures: true, oscillators: 0 };
  const start = () => {
    FakeAudioContext.env!.gesture = true;
  };
  const end = () => {
    FakeAudioContext.env!.gesture = false;
  };
  // Registered before the app renders, so they run first while capturing and last while bubbling.
  for (const type of GESTURE_EVENTS) {
    window.addEventListener(type, start, true);
    window.addEventListener(type, end);
  }
  vi.stubGlobal('AudioContext', FakeAudioContext);
  return {
    contexts: FakeAudioContext.created,
    oscillators: () => FakeAudioContext.env!.oscillators,
    setPolicy: (next) => {
      FakeAudioContext.env!.policy = next;
    },
    honorGestures: (honor) => {
      FakeAudioContext.env!.honorGestures = honor;
    },
    context: () => {
      expect(FakeAudioContext.created).toHaveLength(1);
      return FakeAudioContext.created[0]!;
    },
    restore: () => {
      for (const type of GESTURE_EVENTS) {
        window.removeEventListener(type, start, true);
        window.removeEventListener(type, end);
      }
      vi.unstubAllGlobals();
      FakeAudioContext.env = null;
    },
  };
}
