import { BEAT_SECONDS, LOOP_BEATS, songEvents, type SongEvent } from './lullaby';

export interface MusicPlayer {
  start(): void;
  stop(): void;
  pause(): void;
  resume(): void;
}

const VOLUME = 0.32;
const LOOP_SECONDS = LOOP_BEATS * BEAT_SECONDS;
/** How early the next loop is scheduled, in seconds, so playback never gaps. */
const SCHEDULE_AHEAD = 1.5;

// Slightly inharmonic overtones give the tine-like shimmer of a music box.
const VOICES: Record<
  SongEvent['voice'],
  { gain: number; decay: number; partials: [number, number][] }
> = {
  melody: {
    gain: 0.24,
    decay: 1.7,
    partials: [
      [1, 1],
      [2, 0.32],
      [3.02, 0.12],
      [4.17, 0.05],
    ],
  },
  chord: {
    gain: 0.07,
    decay: 1.3,
    partials: [
      [1, 1],
      [2.01, 0.2],
    ],
  },
  bass: {
    gain: 0.11,
    decay: 2.2,
    partials: [
      [1, 1],
      [2, 0.15],
    ],
  },
};

function playNote(context: AudioContext, output: AudioNode, event: SongEvent, when: number) {
  const voice = VOICES[event.voice];
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(voice.gain, when + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, when + voice.decay);
  envelope.connect(output);
  for (const [ratio, level] of voice.partials) {
    const oscillator = context.createOscillator();
    const partialGain = context.createGain();
    oscillator.frequency.value = event.frequency * ratio;
    partialGain.gain.value = level;
    oscillator.connect(partialGain).connect(envelope);
    oscillator.start(when);
    oscillator.stop(when + voice.decay + 0.05);
  }
}

/** Returns null when the browser has no Web Audio support. */
export function createMusicBox(): MusicPlayer | null {
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  const events = songEvents();
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let nextLoopAt = 0;
  let timer = 0;

  const scheduleLoops = () => {
    if (!context || !master) return;
    // Queue whole loops until one is safely ahead of the playhead.
    while (nextLoopAt < context.currentTime + SCHEDULE_AHEAD) {
      for (const event of events)
        playNote(context, master, event, nextLoopAt + event.beat * BEAT_SECONDS);
      nextLoopAt += LOOP_SECONDS;
    }
    const wait = (nextLoopAt - SCHEDULE_AHEAD - context.currentTime) * 1000;
    timer = window.setTimeout(scheduleLoops, Math.max(250, wait));
  };

  return {
    start() {
      if (context) return;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.setValueAtTime(0, context.currentTime);
      master.gain.linearRampToValueAtTime(VOLUME, context.currentTime + 2);

      // A soft echo makes the box sound like it is playing in a small room.
      const echo = context.createDelay();
      const feedback = context.createGain();
      const tone = context.createBiquadFilter();
      const wet = context.createGain();
      echo.delayTime.value = 0.34;
      feedback.gain.value = 0.28;
      tone.type = 'lowpass';
      tone.frequency.value = 2600;
      wet.gain.value = 0.22;
      master.connect(context.destination);
      master.connect(echo).connect(tone).connect(feedback).connect(echo);
      tone.connect(wet).connect(context.destination);

      void context.resume();
      nextLoopAt = context.currentTime + 0.1;
      scheduleLoops();
    },
    stop() {
      if (!context || !master) return;
      window.clearTimeout(timer);
      const closing = context;
      master.gain.cancelScheduledValues(closing.currentTime);
      master.gain.setValueAtTime(master.gain.value, closing.currentTime);
      master.gain.linearRampToValueAtTime(0, closing.currentTime + 0.4);
      context = null;
      master = null;
      window.setTimeout(() => void closing.close(), 600);
    },
    pause() {
      window.clearTimeout(timer);
      void context?.suspend();
    },
    resume() {
      if (!context) return;
      void context.resume().then(scheduleLoops);
    },
  };
}
