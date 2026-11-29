import { screen } from '@testing-library/react';
import { renderApp } from '@/tests/render-app';
import { BEATS_PER_BAR, HARMONY, LOOP_BEATS, MELODY, noteFrequency, songEvents } from './lullaby';
import { createMusicBox } from './music-box';
import { MUSIC_PREFERENCE_KEY } from './MusicProvider';

describe('lullaby score', () => {
  it('fills every waltz bar and has a chord for each bar', () => {
    for (const bar of MELODY) {
      expect(bar.reduce((sum, [, beats]) => sum + beats, 0)).toBe(BEATS_PER_BAR);
    }
    expect(HARMONY).toHaveLength(MELODY.length);
    expect(LOOP_BEATS).toBe(48);
  });

  it('converts pitches to frequencies', () => {
    expect(noteFrequency('A4')).toBeCloseTo(440);
    expect(noteFrequency('C5')).toBeCloseTo(523.25, 1);
    expect(noteFrequency('Bb2')).toBeCloseTo(116.54, 1);
    expect(() => noteFrequency('H9')).toThrow(/Invalid pitch/);
  });

  it('produces time-ordered events inside one loop', () => {
    const events = songEvents();
    expect(events.length).toBeGreaterThan(MELODY.length * 3);
    expect(events.every((e, i) => i === 0 || events[i - 1]!.beat <= e.beat)).toBe(true);
    expect(events.at(-1)!.beat).toBeLessThan(LOOP_BEATS);
  });
});

describe('music box player', () => {
  it('is unavailable without Web Audio', () => {
    expect(createMusicBox()).toBeNull();
  });

  it('schedules a full loop on start and closes the context on stop', () => {
    const created: { oscillators: number; closed: boolean; state: string } = {
      oscillators: 0,
      closed: false,
      state: 'running',
    };
    const param = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
    });
    const node = () => ({ connect: vi.fn((target: unknown) => target), gain: param() });
    class FakeAudioContext {
      currentTime = 0;
      destination = {};
      createGain = () => node();
      createDelay = () => ({ ...node(), delayTime: param() });
      createBiquadFilter = () => ({ ...node(), type: '', frequency: param() });
      createOscillator = () => {
        created.oscillators++;
        return { ...node(), frequency: param(), start: vi.fn(), stop: vi.fn() };
      };
      resume = vi.fn(() => Promise.resolve());
      suspend = vi.fn(() => Promise.resolve());
      close = vi.fn(() => {
        created.closed = true;
        return Promise.resolve();
      });
    }
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    try {
      const player = createMusicBox()!;
      player.start();
      expect(created.oscillators).toBeGreaterThan(100);
      player.start();
      const afterSecondStart = created.oscillators;
      player.pause();
      player.stop();
      vi.advanceTimersByTime(1000);
      expect(created.closed).toBe(true);
      expect(created.oscillators).toBe(afterSecondStart);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
});

describe('music toggle', () => {
  it('is on by default and remembers when it is turned off', async () => {
    const { user } = renderApp();
    const toggle = screen.getByRole('button', { name: 'Desligar música' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Ligar música' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(window.localStorage.getItem(MUSIC_PREFERENCE_KEY)).toBe('off');
  });

  it('starts off when the player turned it off before', () => {
    window.localStorage.setItem(MUSIC_PREFERENCE_KEY, 'off');
    renderApp();
    expect(screen.getByRole('button', { name: 'Ligar música' })).toBeInTheDocument();
  });

  it('sits in the header on the crossword screen', () => {
    renderApp({ hash: '#/nivel/1' });
    expect(screen.getAllByRole('button', { name: /música/ })).toHaveLength(1);
    expect(screen.getByRole('banner')).toContainElement(
      screen.getByRole('button', { name: 'Desligar música' }),
    );
  });
});
