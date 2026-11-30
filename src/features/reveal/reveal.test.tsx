import { act, screen } from '@testing-library/react';
import { BABY_NAMES, parseBabyGender, type BabyGender } from '@/config/environment';
import { progressWithSolved } from '@/tests/fixtures';
import { renderApp } from '@/tests/render-app';
import { REVEAL_MESSAGE } from './RevealCelebration';

const NAMES = /Eduardo|Isabela/;
const ANNOUNCEMENTS = /menin/i;
const finished = progressWithSolved([1, 2, 3, 4]);

/** Everything a curious guest could read without opening developer tools. */
function exposedText(storage: Storage): string {
  const saved = readAll(storage);
  const meta = [...document.head.querySelectorAll('meta')].map((tag) => tag.content);
  return [document.body.innerHTML, document.title, ...meta, ...saved].join('\n');
}

function renderFinale(gender: BabyGender, progress = finished) {
  return renderApp({ hash: '#/segredo', progress, gender });
}

describe('baby name reveal', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const advance = (ms: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });

  it.each([
    ['boy', 'É um menino!', 'Eduardo', 'Isabela'],
    ['girl', 'É uma menina!', 'Isabela', 'Eduardo'],
  ] as const)(
    'reveals %s with its name only after the countdown',
    async (gender, announcement, name, otherName) => {
      const { storage } = renderFinale(gender);
      await advance(0);
      expect(screen.getByText('Parabéns!')).toBeInTheDocument();

      // Intro, every second of the countdown and the golden burst stay neutral.
      await advance(2000);
      for (const count of [5, 4, 3, 2, 1]) {
        expect(screen.getByRole('timer')).toHaveTextContent(String(count));
        expect(exposedText(storage)).not.toMatch(NAMES);
        expect(exposedText(storage)).not.toMatch(ANNOUNCEMENTS);
        await advance(1000);
      }
      expect(screen.getByRole('timer')).toHaveTextContent('');
      expect(exposedText(storage)).not.toMatch(NAMES);

      await advance(700);
      expect(screen.getByRole('heading', { name: announcement })).toBeInTheDocument();
      expect(screen.getByTestId('baby-name')).toHaveTextContent(name);
      expect(screen.getByText(REVEAL_MESSAGE)).toBeInTheDocument();
      expect(document.body.textContent).not.toContain(otherName);
      // Nothing about the reveal is written down or put in the title.
      expect(document.title).not.toMatch(NAMES);
      expect(readAll(storage).join()).not.toMatch(NAMES);
    },
  );

  it('shows the name directly to players who already watched the reveal', async () => {
    renderFinale('boy', { ...finished, finalRevealViewed: true });
    await advance(0);
    expect(screen.getByTestId('baby-name')).toHaveTextContent(BABY_NAMES.boy);
  });

  it('keeps the neutral ending without any name while the gender is unknown', async () => {
    const { storage } = renderFinale('unknown');
    await advance(10000);
    expect(screen.getByText('O grande segredo ainda está guardado!')).toBeInTheDocument();
    expect(screen.queryByTestId('baby-name')).not.toBeInTheDocument();
    expect(exposedText(storage)).not.toMatch(NAMES);
    expect(screen.queryByText(REVEAL_MESSAGE)).not.toBeInTheDocument();
  });

  it.each(['menino', 'Eduardo', 'isabela', 'girls', '', undefined])(
    'shows no name for the invalid configuration %p',
    async (raw) => {
      const { storage } = renderFinale(parseBabyGender(raw));
      await advance(10000);
      expect(screen.getByText('O grande segredo ainda está guardado!')).toBeInTheDocument();
      expect(exposedText(storage)).not.toMatch(NAMES);
    },
  );

  it('never shows a name on the screens before the finale', async () => {
    const almost = progressWithSolved([1, 2, 3]);
    for (const hash of ['#/', '#/niveis', '#/nivel/4', '#/jornada', '#/segredo']) {
      const { storage, unmount } = renderApp({ hash, progress: almost, gender: 'girl' });
      await advance(10000);
      expect(exposedText(storage)).not.toMatch(NAMES);
      unmount();
    }
  });

  it('still requires every word before the finale opens', async () => {
    renderApp({ hash: '#/segredo', progress: progressWithSolved([1, 2, 3]), gender: 'boy' });
    await advance(0);
    expect(window.location.hash).toBe('#/niveis?aviso=finale-locked');
    expect(screen.queryByText('Parabéns!')).not.toBeInTheDocument();
  });
});

function readAll(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, index) =>
    storage.getItem(storage.key(index)!)!,
  );
}
