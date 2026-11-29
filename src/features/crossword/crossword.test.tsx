import { act, screen, waitFor, within } from '@testing-library/react';
import { GAME } from '@/config/game';
import { normalizeAnswer } from '@/domain/crossword/normalize';
import { getLevel } from '@/domain/game/definition';
import { emptyProgress } from '@/domain/game/progress';
import { STORAGE_KEY } from '@/lib/storage/persistence';
import { solveWord } from '@/tests/fixtures';
import { cellElement, crosswordInput, renderApp, wordOnBoard } from '@/tests/render-app';

const level1 = getLevel(GAME, 1);
const level3 = getLevel(GAME, 3);

function answerOf(levelId: 1 | 2 | 3 | 4, wordId: string) {
  return normalizeAnswer(getLevel(GAME, levelId).words.get(wordId)!.question.answer);
}

describe('crossword screen', () => {
  it('starts on the first question with the input ready', () => {
    renderApp({ hash: '#/nivel/1' });
    expect(screen.getByTestId('question-text')).toHaveTextContent('Em qual mês o papai nasceu?');
    expect(screen.getByText('0 de 10')).toBeInTheDocument();
    expect(crosswordInput()).toHaveAccessibleName(/Em qual mês o papai nasceu\?/);
  });

  it('selects the word under a clicked cell and toggles direction at intersections', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    const crossing = [...level1.board.cells.values()].find((c) => c.words.across && c.words.down)!;
    const across = level1.words.get(crossing.words.across!)!.question.question;
    const down = level1.words.get(crossing.words.down!)!.question.question;

    await user.click(cellElement(container, crossing.key));
    const first = screen.getByTestId('question-text').textContent;
    expect([across, down]).toContain(first);

    await user.click(cellElement(container, crossing.key));
    expect(screen.getByTestId('question-text')).toHaveTextContent(first === across ? down : across);
  });

  it('accepts a complete correct answer, celebrates and moves to the next question', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.type(crosswordInput(), 'outubro');

    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(/Muito bem!/);
    expect(
      cellElement(container, level1.board.wordsById.get('papai-1')!.cells[0]!),
    ).toHaveAttribute('data-state', 'solved');
    expect(screen.getByTestId('question-text')).toHaveTextContent(
      level1.words.get('papai-2')!.question.question,
    );
  });

  it('updates intersecting words through shared cells', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    const word = level1.board.wordsById.get('papai-1')!;
    const crossing = word.cells.map((k) => level1.board.cells.get(k)!).find((c) => c.words.down)!;
    await user.type(crosswordInput(), 'OUTUBRO');

    const downWord = level1.board.wordsById.get(crossing.words.down!)!;
    const index = downWord.cells.indexOf(crossing.key);
    expect(wordOnBoard(container, 1, downWord.id)[index]).toBe(crossing.solution);
  });

  it('gives gentle feedback for a wrong answer and allows correcting it', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.type(crosswordInput(), 'NOVEMBR');

    expect(screen.getByText(/ainda não é essa palavra/i)).toBeInTheDocument();
    expect(
      cellElement(container, level1.board.wordsById.get('papai-1')!.cells[0]!),
    ).toHaveAttribute('data-state', 'incorrect');
    expect(screen.getByText('0 de 10')).toBeInTheDocument();

    await user.keyboard('{Backspace}'.repeat(7));
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('_______');
    await user.keyboard('OUTUBRO');
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
  });

  it('navigates with arrow keys and the question controls', async () => {
    const { user } = renderApp({ hash: '#/nivel/1' });
    await user.click(screen.getByRole('button', { name: 'Próxima pergunta' }));
    expect(screen.getByTestId('question-text')).toHaveTextContent(
      level1.words.get('papai-2')!.question.question,
    );
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    expect(screen.getByTestId('question-text')).toHaveTextContent(
      level1.words.get('papai-10')!.question.question,
    );

    crosswordInput().focus();
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('question-text')).toHaveTextContent(
      level1.words.get('papai-1')!.question.question,
    );
  });

  it('keeps answers when switching questions', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.type(crosswordInput(), 'OUT');
    await user.click(screen.getByRole('button', { name: 'Próxima pergunta' }));
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUT____');
  });

  it('protects solved words from edits', async () => {
    const progress = emptyProgress();
    progress.levels[1] = {
      ...solveWord(1, 'papai-1', progress.levels[1]),
      selectedWordId: 'papai-1',
    };
    const { user, container } = renderApp({ hash: '#/nivel/1', progress });
    await user.click(cellElement(container, level1.board.wordsById.get('papai-1')!.cells[2]!));
    await user.keyboard('{Backspace}X');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
  });

  it('accepts AMOR for the trick question', async () => {
    const { user } = renderApp({ hash: '#/nivel/3', progress: unlockedThrough(3) });
    while (!screen.getByTestId('question-text').textContent?.includes('não poderia faltar')) {
      await user.click(screen.getByRole('button', { name: 'Próxima pergunta' }));
    }
    crosswordInput().focus();
    await user.keyboard(answerOf(3, 'gravidez-7'));
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
    expect(level3.words.get('gravidez-7')!.question.answer).toBe('AMOR');
  });
});

describe('hints', () => {
  async function revealOneLetter(user: ReturnType<typeof renderApp>['user']) {
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    const dialog = await screen.findByRole('dialog', { name: 'Dica' });
    await user.click(within(dialog).getByRole('button', { name: 'Revelar uma letra' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  }

  it('shows the hint first and reveals exactly one letter per request', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.click(screen.getByRole('button', { name: 'Dica' }));

    const dialog = await screen.findByRole('dialog', { name: 'Dica' });
    expect(within(dialog).getByText('É o décimo mês do ano.')).toBeInTheDocument();
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('_______');
    // "Fechar" gets focus so a stray Enter or Space never spends a letter.
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Revelar uma letra' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('O______');
    expect(
      cellElement(container, level1.board.wordsById.get('papai-1')!.cells[0]!),
    ).toHaveAttribute('data-revealed', 'true');

    await revealOneLetter(user);
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OU_____');
  });

  it('closes the hint with Escape without revealing anything', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    await screen.findByRole('dialog', { name: 'Dica' });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('_______');
  });

  it('completes a word entirely through hints', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    for (let i = 0; i < 7; i++) await revealOneLetter(user);
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
    expect(screen.getByText('1 de 10')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    const dialog = await screen.findByRole('dialog', { name: 'Dica' });
    expect(within(dialog).getByText(/Palavra descoberta: OUTUBRO/)).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('button', { name: 'Revelar uma letra' }),
    ).not.toBeInTheDocument();
  });

  it('reveals the 1998 segment together with the first hint', async () => {
    const { user, container } = renderApp({ hash: '#/nivel/1' });
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    await user.click(screen.getByRole('button', { name: 'Dica' }));
    expect(await screen.findByText(/Um esportivo japonês da Honda/)).toBeInTheDocument();
    expect(wordOnBoard(container, 1, 'papai-10')).toBe('__________1998');
  });
});

describe('level progression', () => {
  it('shows the completion screen after the last word and opens the next level', async () => {
    const progress = emptyProgress();
    for (const id of level1.wordIds.slice(0, 9))
      progress.levels[1] = solveWord(1, id, progress.levels[1]);
    progress.levels[1].selectedWordId = 'papai-10';
    const { user, container } = renderApp({ hash: '#/nivel/1', progress });
    const last = level1.board.wordsById.get('papai-10')!;
    const missing = last.cells
      .filter((key) => !progress.levels[1].entries[key])
      .map((key) => level1.board.cells.get(key)!.solution)
      .join('');
    crosswordInput().focus();
    await user.keyboard(missing);
    expect(wordOnBoard(container, 1, 'papai-10')).toBe('CIVICTYPER1998');

    expect(
      await screen.findByText('Nível concluído!', { selector: 'h1' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Conhecendo o papai')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ir para o próximo nível' }));
    expect(await screen.findByText('Conhecendo a mamãe')).toBeInTheDocument();
    expect(screen.getByTestId('question-text')).toHaveTextContent('Em qual mês a mamãe nasceu?');
  });

  it('lets players review a completed level', async () => {
    const { user, container } = renderApp({
      hash: '#/nivel/1/concluido',
      progress: unlockedThrough(2),
    });
    await user.click(await screen.findByRole('button', { name: 'Rever as palavras' }));
    await screen.findByText('10 de 10');
    for (const id of level1.wordIds) expect(wordOnBoard(container, 1, id)).toBe(answerOf(1, id));
  });

  it('persists typed letters immediately', async () => {
    const { user, storage } = renderApp({ hash: '#/nivel/1' });
    await user.type(crosswordInput(), 'OU');
    await act(async () => {});
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!);
    expect(Object.values(saved.levels['1'].entries)).toEqual(['O', 'U']);
    expect(saved.levels['1'].selectedWordId).toBe('papai-1');
  });
});

function unlockedThrough(levelId: 2 | 3 | 4) {
  const progress = emptyProgress();
  for (let id = 1; id < levelId; id++) {
    for (const wordId of getLevel(GAME, id as 1).wordIds) {
      progress.levels[id as 1] = solveWord(id as 1, wordId, progress.levels[id as 1]);
    }
  }
  return progress;
}
