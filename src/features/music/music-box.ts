import { BEAT_SECONDS, LOOP_BEATS, songEvents, type SongEvent } from './lullaby';

export interface MusicPlayer {
  /**
   * Starts or resumes the lullaby. Browsers only allow sound after a user
   * gesture, so outside one this may leave the audio suspended. Resolves to
   * whether the music is actually playing. Never rejects.
   */
  play(): Promise<boolean>;
  /** Fades out and suspends; `play` continues from the same point. */
  stop(): void;
  /** Suspends immediately, e.g. while the page is hidden. */
  pause(): void;
  isPlaying(): boolean;
  /** Called whenever the browser starts or stops the audio. Returns an unsubscribe function. */
  subscribe(listener: (playing: boolean) => void): () => void;
  /** Releases the audio hardware for good. */
  dispose(): void;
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

function audioContextClass(): typeof AudioContext | undefined {
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

export function hasWebAudio(): boolean {
  return audioContextClass() !== undefined;
}

/**
 * Returns null when the browser has no Web Audio support.
 *
 * One AudioContext is created per player and kept for its whole life, so the
 * lullaby can never play twice at once: muting and unmuting suspend and
 * resume the same context, and the song continues where it paused.
 */
export function createMusicBox(): MusicPlayer | null {
  const AudioContextClass = audioContextClass();
  if (!AudioContextClass) return null;

  const events = songEvents();
  const listeners = new Set<(playing: boolean) => void>();
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let nextLoopAt = 0;
  let timer = 0;
  let fadeTimer = 0;
  let wanted = false;
  let disposed = false;

  const playing = () => wanted && context?.state === 'running';
  const notify = () => listeners.forEach((listener) => listener(playing()));

  const scheduleLoops = () => {
    window.clearTimeout(timer);
    if (!context || !master || !wanted) return;
    // Queue whole loops until one is safely ahead of the playhead.
    while (nextLoopAt < context.currentTime + SCHEDULE_AHEAD) {
      for (const event of events)
        playNote(context, master, event, nextLoopAt + event.beat * BEAT_SECONDS);
      nextLoopAt += LOOP_SECONDS;
    }
    const wait = (nextLoopAt - SCHEDULE_AHEAD - context.currentTime) * 1000;
    timer = window.setTimeout(scheduleLoops, Math.max(250, wait));
  };

  const create = (audio: AudioContext) => {
    master = audio.createGain();
    master.gain.setValueAtTime(0, audio.currentTime);

    // A soft echo makes the box sound like it is playing in a small room.
    const echo = audio.createDelay();
    const feedback = audio.createGain();
    const tone = audio.createBiquadFilter();
    const wet = audio.createGain();
    echo.delayTime.value = 0.34;
    feedback.gain.value = 0.28;
    tone.type = 'lowpass';
    tone.frequency.value = 2600;
    wet.gain.value = 0.22;
    master.connect(audio.destination);
    master.connect(echo).connect(tone).connect(feedback).connect(echo);
    tone.connect(wet).connect(audio.destination);

    audio.onstatechange = notify;
    nextLoopAt = audio.currentTime + 0.1;
  };

  /** Ramps the volume from where it is now, so fades never click. */
  const fadeTo = (value: number, seconds: number) => {
    if (!context || !master) return;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(value, now + seconds);
  };

  /**
   * iOS only unlocks audio for a sound started inside the gesture, so a
   * one-sample silent buffer is played alongside the resume.
   */
  const unlock = (audio: AudioContext) => {
    try {
      const source = audio.createBufferSource();
      source.buffer = audio.createBuffer(1, 1, audio.sampleRate);
      source.connect(audio.destination);
      source.start(0);
    } catch {
      // Not needed outside iOS.
    }
  };

  return {
    async play() {
      if (disposed) return false;
      wanted = true;
      window.clearTimeout(fadeTimer);
      if (!context) {
        context = new AudioContextClass();
        create(context);
      }
      const audio = context;
      unlock(audio);
      fadeTo(VOLUME, 2);
      scheduleLoops();
      try {
        // Rejected or left pending by autoplay policies; a later gesture retries.
        await audio.resume();
      } catch {
        // Treated as blocked below.
      }
      if (audio.state === 'running') scheduleLoops();
      notify();
      return playing();
    },
    stop() {
      wanted = false;
      window.clearTimeout(timer);
      notify();
      if (!context) return;
      fadeTo(0, 0.4);
      const audio = context;
      fadeTimer = window.setTimeout(() => {
        if (!wanted) void audio.suspend().catch(() => undefined);
      }, 450);
    },
    pause() {
      window.clearTimeout(timer);
      void context?.suspend().catch(() => undefined);
    },
    isPlaying: playing,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      disposed = true;
      wanted = false;
      window.clearTimeout(timer);
      window.clearTimeout(fadeTimer);
      listeners.clear();
      if (context) context.onstatechange = null;
      void context?.close().catch(() => undefined);
      context = null;
      master = null;
    },
  };
}
