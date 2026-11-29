/**
 * An original music-box lullaby: a 16-bar waltz in F major, synthesized with
 * the Web Audio API so no audio files (or licenses) are needed.
 */

export const BEATS_PER_BAR = 3;
export const TEMPO_BPM = 88;
export const BEAT_SECONDS = 60 / TEMPO_BPM;

type Note = [pitch: string | null, beats: number];

/** One bar per line; `null` is a rest. */
// prettier-ignore
export const MELODY: readonly (readonly Note[])[] = [
  [['C5', 1], ['F5', 1], ['A5', 1]],
  [['G5', 1], ['F5', 1], ['D5', 1]],
  [['F5', 2], ['D5', 1]],
  [['E5', 2], ['C5', 1]],
  [['C5', 1], ['F5', 1], ['A5', 1]],
  [['C6', 1], ['A5', 1], ['F5', 1]],
  [['G5', 1], ['A5', 0.5], ['G5', 0.5], ['E5', 1]],
  [['F5', 3]],
  [['D5', 1], ['F5', 1], ['Bb5', 1]],
  [['A5', 2], ['F5', 1]],
  [['G5', 1], ['Bb5', 1], ['D6', 1]],
  [['C6', 2], ['G5', 1]],
  [['Bb5', 1], ['A5', 1], ['G5', 1]],
  [['A5', 1], ['F5', 1], ['C5', 1]],
  [['G5', 1.5], ['A5', 0.5], ['E5', 1]],
  [['F5', 2], [null, 1]],
];

const CHORDS: Record<string, readonly [string, string, string]> = {
  F: ['F3', 'A3', 'C4'],
  Dm: ['D3', 'F3', 'A3'],
  Bb: ['Bb2', 'D3', 'F3'],
  C: ['C3', 'E3', 'G3'],
  Gm: ['G2', 'Bb2', 'D3'],
};

// prettier-ignore
export const HARMONY: readonly string[] = [
  'F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'C', 'F',
  'Bb', 'F', 'Gm', 'C', 'Bb', 'F', 'C', 'F',
];

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteFrequency(pitch: string): number {
  const match = /^([A-G])(b|#)?(\d)$/.exec(pitch);
  if (!match) throw new Error(`Invalid pitch "${pitch}"`);
  const [, letter, accidental, octave] = match;
  const offset = accidental === 'b' ? -1 : accidental === '#' ? 1 : 0;
  const midi = 12 * (Number(octave) + 1) + SEMITONES[letter!]! + offset;
  return 440 * 2 ** ((midi - 69) / 12);
}

export interface SongEvent {
  /** Beats from the start of the loop. */
  beat: number;
  frequency: number;
  voice: 'melody' | 'bass' | 'chord';
}

/** Flattens melody and an oom-pah-pah accompaniment into timed events. */
export function songEvents(): SongEvent[] {
  const events: SongEvent[] = [];
  MELODY.forEach((bar, barIndex) => {
    let beat = barIndex * BEATS_PER_BAR;
    for (const [pitch, length] of bar) {
      if (pitch) events.push({ beat, frequency: noteFrequency(pitch), voice: 'melody' });
      beat += length;
    }
    const [root, third, fifth] = CHORDS[HARMONY[barIndex]!]!;
    const start = barIndex * BEATS_PER_BAR;
    events.push({ beat: start, frequency: noteFrequency(root), voice: 'bass' });
    events.push({ beat: start + 1, frequency: noteFrequency(third) * 2, voice: 'chord' });
    events.push({ beat: start + 2, frequency: noteFrequency(fifth) * 2, voice: 'chord' });
  });
  return events.sort((a, b) => a.beat - b.beat);
}

export const LOOP_BEATS = MELODY.length * BEATS_PER_BAR;
