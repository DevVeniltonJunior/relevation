import { screen, waitFor, within } from '@testing-library/react';
import { GAME } from '@/config/game';
import { getLevel } from '@/domain/game/definition';
import { emptyProgress } from '@/domain/game/progress';
import { STORAGE_KEY } from '@/lib/storage/persistence';
import { progressWithSolved, solveWord } from '@/tests/fixtures';
import { renderApp, wordOnBoard } from '@/tests/render-app';
import { guardRoute } from './guards';
import { parseRoute, routeToHash, type Route } from './routes';

describe('routes', () => {
  it.each<[string, Route]>([
    ['#/', { name: 'welcome' }],
    ['#/niveis', { name: 'levels' }],
    ['#/niveis?desbloqueado=2&aviso=locked', { name: 'levels', unlocked: 2, notice: 'locked' }],
    ['#/nivel/3', { name: 'level', levelId: 3 }],
    ['#/nivel/4/concluido', { name: 'levelComplete', levelId: 4 }],
    ['#/jornada', { name: 'journey' }],
    ['#/segredo', { name: 'finale' }],
  ])('round-trips %s', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
    expect(routeToHash(route)).toBe(hash);
  });

  it('falls back safely for unknown paths and levels', () => {
    expect(parseRoute('#/qualquer')).toEqual({ name: 'welcome' });
    expect(parseRoute('#/nivel/5')).toEqual({ name: 'levels' });
    expect(parseRoute('#/niveis?desbloqueado=9&aviso=x')).toEqual({ name: 'levels' });
  });

  it('guards locked levels, unfinished completions and the finale', () => {
    const fresh = emptyProgress();
    expect(guardRoute({ name: 'level', levelId: 2 }, GAME, fresh)).toEqual({
      name: 'levels',
      notice: 'locked',
    });
    expect(guardRoute({ name: 'levelComplete', levelId: 1 }, GAME, fresh)).toEqual({
      name: 'level',
      levelId: 1,
    });
    expect(guardRoute({ name: 'finale' }, GAME, progressWithSolved([1, 2, 3]))).toEqual({
      name: 'levels',
      notice: 'finale-locked',
    });
    const done = progressWithSolved([1, 2, 3, 4]);
    expect(guardRoute({ name: 'finale' }, GAME, done)).toEqual({ name: 'finale' });
  });
});

describe('app flow', () => {
  it('welcomes new players and starts the adventure', async () => {
    const { user } = renderApp();
    expect(screen.getByRole('heading', { name: 'Nossa Aventura' })).toBeInTheDocument();
    expect(screen.getByText('O Grande Segredo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Começar nossa aventura' }));
    expect(
      await screen.findByRole('button', { name: /Nível 1: Conhecendo o papai. Disponível/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Nível 2: Conhecendo a mamãe. Bloqueado/ }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('restores saved progress and offers to continue', async () => {
    const progress = emptyProgress();
    progress.levels[1] = solveWord(1, 'papai-1', progress.levels[1]);
    const { user, container } = renderApp({ progress });
    await user.click(screen.getByRole('button', { name: 'Continuar nossa aventura' }));
    await user.click(
      await screen.findByRole('button', {
        name: /Nível 1: Conhecendo o papai. Em andamento. 1 de 10/,
      }),
    );
    await screen.findByTestId('question-text');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
  });

  it('keeps locked levels closed with a friendly message', async () => {
    const { user } = renderApp({ hash: '#/niveis' });
    await user.click(screen.getByRole('button', { name: /Nível 3/ }));
    expect(screen.getByText(/Complete o nível anterior/)).toBeInTheDocument();
    expect(screen.queryByTestId('question-text')).not.toBeInTheDocument();
  });

  it('redirects direct access to a locked level', async () => {
    renderApp({ hash: '#/nivel/4' });
    expect(await screen.findByText(/Complete o nível anterior/)).toBeInTheDocument();
    expect(window.location.hash).toBe('#/niveis?aviso=locked');
  });

  it('redirects direct access to the finale before all words are found', async () => {
    renderApp({ hash: '#/segredo', progress: progressWithSolved([1, 2, 3]) });
    expect(await screen.findByText(/depois que as 40 palavras/)).toBeInTheDocument();
    expect(screen.queryByText(/Parabéns/)).not.toBeInTheDocument();
  });

  it('shows the overall journey from solved words', async () => {
    renderApp({ hash: '#/jornada', progress: progressWithSolved([1, 2, 3]) });
    expect(screen.getByTestId('overall-percent')).toHaveTextContent('75%');
    expect(screen.getByText('30 de 40 palavras descobertas')).toBeInTheDocument();
    expect(screen.getAllByText('10/10')).toHaveLength(3);
    expect(screen.getByText('0/10')).toBeInTheDocument();
  });

  it('asks for confirmation before restarting', async () => {
    const { user, storage } = renderApp({ progress: progressWithSolved([1]) });
    await user.click(screen.getByRole('button', { name: 'Recomeçar a aventura' }));
    const dialog = await screen.findByRole('dialog', { name: 'Recomeçar a aventura?' });

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Continuar nossa aventura' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Recomeçar a aventura' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sim, recomeçar' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Começar nossa aventura' }),
    ).toBeInTheDocument();
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
    expect(saved === null || Object.keys(saved.levels['1'].entries).length === 0).toBe(true);
  });
});

describe('finale', () => {
  it('keeps the secret when the gender is unknown', async () => {
    renderApp({ hash: '#/segredo', progress: progressWithSolved([1, 2, 3, 4]), gender: 'unknown' });
    expect(await screen.findByText('O grande segredo ainda está guardado!')).toBeInTheDocument();
    expect(screen.getByText('Em breve, vamos descobrir juntos!')).toBeInTheDocument();
    expect(screen.queryByText(/A revelação será em/)).not.toBeInTheDocument();
  });

  it.each([
    ['boy', 'É um menino!'],
    ['girl', 'É uma menina!'],
  ] as const)(
    'runs the countdown before revealing (%s) and never leaks it early',
    async (gender, message) => {
      renderApp({ hash: '#/segredo', progress: progressWithSolved([1, 2, 3, 4]), gender });
      expect(await screen.findByText('Parabéns!')).toBeInTheDocument();
      expect(screen.getByText('A revelação será em:')).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/menin/i);

      expect(await screen.findByText(message, {}, { timeout: 10000 })).toBeInTheDocument();
    },
    15000,
  );

  it('shows the reveal directly to players who already watched it', async () => {
    const progress = { ...progressWithSolved([1, 2, 3, 4]), finalRevealViewed: true };
    renderApp({ hash: '#/segredo', progress, gender: 'girl' });
    expect(await screen.findByText('É uma menina!')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Assistir à revelação de novo' }),
    ).toBeInTheDocument();
  });

  it('offers the finale from the level list once every level is complete', async () => {
    const { user } = renderApp({ hash: '#/niveis', progress: progressWithSolved([1, 2, 3, 4]) });
    await user.click(screen.getByRole('button', { name: 'Descobrir o grande segredo' }));
    expect(await screen.findByText('O grande segredo ainda está guardado!')).toBeInTheDocument();
  });
});

describe('level 4 completion', () => {
  it('replaces the next-level action with the secret', async () => {
    renderApp({ hash: '#/nivel/4/concluido', progress: progressWithSolved([1, 2, 3, 4]) });
    expect(
      await screen.findByRole('button', { name: 'Descobrir o grande segredo' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ir para o próximo nível' }),
    ).not.toBeInTheDocument();
    expect(getLevel(GAME, 4).title).toBe('Nosso bebê');
  });
});
