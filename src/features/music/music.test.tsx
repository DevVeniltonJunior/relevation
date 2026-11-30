import { act, fireEvent, screen } from '@testing-library/react';
import { installFakeAudio, type FakeAudio } from '@/tests/fake-audio';
import { progressWithSolved } from '@/tests/fixtures';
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
  let audio: FakeAudio | undefined;
  afterEach(() => audio?.restore());

  it('is unavailable without Web Audio', () => {
    expect(createMusicBox()).toBeNull();
  });

  it('schedules the loop once and keeps one context through mute and unmute', async () => {
    vi.useFakeTimers();
    try {
      audio = installFakeAudio('allowed');
      const player = createMusicBox()!;
      await expect(player.play()).resolves.toBe(true);
      expect(player.isPlaying()).toBe(true);
      const scheduled = audio.oscillators();
      expect(scheduled).toBeGreaterThan(100);

      await player.play();
      expect(audio.oscillators()).toBe(scheduled);

      player.stop();
      expect(player.isPlaying()).toBe(false);
      vi.advanceTimersByTime(1000);
      expect(audio.context().state).toBe('suspended');

      await expect(player.play()).resolves.toBe(true);
      expect(audio.contexts).toHaveLength(1);

      player.dispose();
      expect(audio.context().close).toHaveBeenCalled();
      await expect(player.play()).resolves.toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('resolves to false instead of rejecting when the browser blocks playback', async () => {
    audio = installFakeAudio('rejected');
    const player = createMusicBox()!;
    const listener = vi.fn();
    player.subscribe(listener);
    await expect(player.play()).resolves.toBe(false);
    expect(listener).toHaveBeenLastCalledWith(false);

    audio.setPolicy('allowed');
    await expect(player.play()).resolves.toBe(true);
    expect(listener).toHaveBeenLastCalledWith(true);
    expect(audio.contexts).toHaveLength(1);
  });
});

const toggle = () => screen.getByRole('button', { name: /música/ });

describe('background music', () => {
  let audio: FakeAudio;
  afterEach(() => audio.restore());

  it('starts on its own when the browser allows autoplay', async () => {
    audio = installFakeAudio('allowed');
    renderApp();
    expect(await screen.findByRole('button', { name: 'Desligar música' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(audio.context().state).toBe('running');
  });

  it.each(['pending', 'rejected'] as const)(
    'waits for the first tap when autoplay is %s',
    async (policy) => {
      audio = installFakeAudio(policy);
      const { user } = renderApp();
      await act(async () => {});
      expect(toggle()).toHaveAccessibleName('Tocar música');
      expect(toggle()).toHaveAttribute('aria-pressed', 'false');
      expect(toggle()).toHaveAttribute('data-state', 'waiting');

      await user.click(screen.getByText('Nossa Aventura'));
      expect(await screen.findByRole('button', { name: 'Desligar música' })).toBeInTheDocument();
      expect(audio.context().state).toBe('running');
    },
  );

  it('retries on later gestures if the first attempt is refused', async () => {
    audio = installFakeAudio('rejected');
    renderApp();
    await act(async () => {});
    audio.honorGestures(false);
    await act(async () => {
      fireEvent.keyDown(document.body, { key: 'a' });
    });
    expect(toggle()).toHaveAccessibleName('Tocar música');

    audio.honorGestures(true);
    await act(async () => {
      fireEvent.keyDown(document.body, { key: 'a' });
    });
    expect(toggle()).toHaveAccessibleName('Desligar música');
  });

  it.each([
    ['Começar nossa aventura', undefined],
    ['Continuar nossa aventura', progressWithSolved([1])],
  ] as const)('starts with the "%s" button', async (name, progress) => {
    audio = installFakeAudio('pending');
    const { user } = renderApp({ progress });
    await act(async () => {});
    await user.click(screen.getByRole('button', { name }));
    expect(await screen.findByRole('button', { name: 'Desligar música' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Voltar para o início' })).toBeInTheDocument();
  });

  it('keeps one uninterrupted player across screens and levels', async () => {
    audio = installFakeAudio('allowed');
    const { user } = renderApp({ progress: progressWithSolved([1]) });
    await act(async () => {});
    const context = audio.context();
    const scheduled = audio.oscillators();

    await user.click(screen.getByRole('button', { name: 'Continuar nossa aventura' }));
    await user.click(await screen.findByRole('button', { name: /Nível 2/ }));
    await user.click(await screen.findByRole('button', { name: 'Voltar para os níveis' }));
    await user.click(await screen.findByRole('button', { name: /Nível 1/ }));

    expect(audio.contexts).toEqual([context]);
    expect(context.state).toBe('running');
    expect(context.suspend).not.toHaveBeenCalled();
    expect(context.close).not.toHaveBeenCalled();
    // Gestures on the way never queued the song a second time.
    expect(audio.oscillators()).toBe(scheduled);
  });

  it('mutes and unmutes without creating another player', async () => {
    audio = installFakeAudio('allowed');
    const { user } = renderApp();
    await act(async () => {});
    for (let round = 0; round < 3; round++) {
      await user.click(screen.getByRole('button', { name: 'Desligar música' }));
      expect(toggle()).toHaveAccessibleName('Ligar música');
      expect(toggle()).toHaveAttribute('data-state', 'off');
      await user.click(screen.getByRole('button', { name: 'Ligar música' }));
      expect(toggle()).toHaveAccessibleName('Desligar música');
    }
    expect(audio.contexts).toHaveLength(1);
  });

  it('plays instead of muting when tapped while the browser holds it back', async () => {
    audio = installFakeAudio('pending');
    const { user } = renderApp();
    await act(async () => {});
    await user.click(screen.getByRole('button', { name: 'Tocar música' }));
    expect(toggle()).toHaveAccessibleName('Desligar música');
    expect(window.localStorage.getItem(MUSIC_PREFERENCE_KEY)).toBe('on');
  });

  it('remembers a mute across visits and never starts on its own while muted', async () => {
    audio = installFakeAudio('allowed');
    const first = renderApp();
    await act(async () => {});
    await first.user.click(screen.getByRole('button', { name: 'Desligar música' }));
    expect(window.localStorage.getItem(MUSIC_PREFERENCE_KEY)).toBe('off');
    first.unmount();
    audio.restore();

    // Reload: autoplay is allowed and the player taps around, but stays muted.
    audio = installFakeAudio('allowed');
    const second = renderApp({ storage: window.localStorage });
    await act(async () => {});
    expect(toggle()).toHaveAccessibleName('Ligar música');
    await second.user.click(screen.getByRole('button', { name: 'Começar nossa aventura' }));
    await act(async () => {
      fireEvent.keyDown(document.body, { key: 'a' });
    });
    expect(audio.contexts).toHaveLength(0);
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');
  });

  it('pauses while the page is hidden and resumes when it returns', async () => {
    audio = installFakeAudio('allowed');
    renderApp();
    await act(async () => {});
    const visibility = vi.spyOn(document, 'hidden', 'get');
    try {
      visibility.mockReturnValue(true);
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(audio.context().state).toBe('suspended');
      expect(toggle()).toHaveAccessibleName('Tocar música');

      visibility.mockReturnValue(false);
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(audio.context().state).toBe('running');
    } finally {
      visibility.mockRestore();
    }
  });

  it('picks up again on the next tap after the system interrupts the audio', async () => {
    audio = installFakeAudio('pending');
    const { user } = renderApp();
    await act(async () => {});
    await user.click(screen.getByText('Nossa Aventura'));
    act(() => audio.context().interrupt());
    expect(toggle()).toHaveAccessibleName('Tocar música');
    await user.click(screen.getByText('Nossa Aventura'));
    expect(toggle()).toHaveAccessibleName('Desligar música');
    expect(audio.contexts).toHaveLength(1);
  });

  it('hides the button when the browser has no Web Audio', () => {
    audio.restore();
    renderApp();
    expect(screen.queryByRole('button', { name: /música/ })).not.toBeInTheDocument();
    audio = installFakeAudio('allowed');
  });

  it('does not start in a tab opened in the background', async () => {
    audio = installFakeAudio('allowed');
    const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    try {
      renderApp();
      await act(async () => {});
      expect(audio.contexts).toHaveLength(0);

      visibility.mockReturnValue(false);
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(toggle()).toHaveAccessibleName('Desligar música');
    } finally {
      visibility.mockRestore();
    }
  });

  it('sits in the header on the crossword screen', async () => {
    audio = installFakeAudio('allowed');
    renderApp({ hash: '#/nivel/1' });
    await act(async () => {});
    expect(screen.getAllByRole('button', { name: /música/ })).toHaveLength(1);
    expect(screen.getByRole('banner')).toContainElement(
      screen.getByRole('button', { name: 'Desligar música' }),
    );
  });
});
