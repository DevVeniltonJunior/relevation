import { act, fireEvent, screen } from '@testing-library/react';
import { GAME } from '@/config/game';
import type { CellKey } from '@/domain/crossword/types';
import { getLevel } from '@/domain/game/definition';
import {
  emptyProgress,
  requestHint,
  revealNextLetter,
  type LevelProgress,
} from '@/domain/game/progress';
import { STORAGE_KEY } from '@/lib/storage/persistence';
import { solveWord } from '@/tests/fixtures';
import { cellElement, crosswordInput, renderApp, wordOnBoard } from '@/tests/render-app';
import { INPUT_SENTINEL } from './keyboard-input';

/*
 * Level 1 geometry used below:
 * - papai-1 OUTUBRO (across): its 3rd letter, T, is the first letter of papai-7 THEWITCHER3.
 * - papai-10 CIVICTYPER1998 (down): the first hint reveals 1998.
 */
const level1 = getLevel(GAME, 1);
const outubro = level1.board.wordsById.get('papai-1')!;
const civic = level1.board.wordsById.get('papai-10')!;

/** Opens level 1 on `selected`, with the level progress built by `setup`. */
function open(selected: string, setup: (progress: LevelProgress) => LevelProgress = (p) => p) {
  const progress = emptyProgress();
  progress.levels[1] = { ...setup(progress.levels[1]), selectedWordId: selected };
  const rendered = renderApp({ hash: '#/nivel/1', progress });
  crosswordInput().focus();
  return rendered;
}

const withSolvedT = (progress: LevelProgress) => solveWord(1, 'papai-7', progress);
const questionText = () => screen.getByTestId('question-text').textContent;
const question = (id: string) => level1.words.get(id)!.question.question;

function activeCell(container: HTMLElement): CellKey | undefined {
  return container.querySelector<HTMLElement>('[data-active]')?.dataset.cell as CellKey;
}

describe('typing an answer over protected letters', () => {
  it('consumes one character per position across a protected intersection', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('__T____');

    const expected = ['O_T____', 'OUT____', 'OUT____', 'OUTU___', 'OUTUB__', 'OUTUBR_', 'OUTUBRO'];
    for (const [index, character] of [...'OUTUBRO'].entries()) {
      await user.keyboard(character);
      expect(wordOnBoard(container, 1, 'papai-1')).toBe(expected[index]);
      if (index < 6) expect(activeCell(container)).toBe(outubro.cells[index + 1]);
    }
    expect(screen.getByText('2 de 10')).toBeInTheDocument();
  });

  it('keeps the cursor on a protected cell until a character is typed', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    await user.keyboard('OU');
    expect(activeCell(container)).toBe(outubro.cells[2]);
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUT____');
  });

  it('consumes a different character on a protected cell without redirecting it', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    await user.keyboard('OUX');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUT____');
    expect(activeCell(container)).toBe(outubro.cells[3]);

    await user.keyboard('UBRO');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
    // The intersecting word that protected the T is still solved.
    expect(wordOnBoard(container, 1, 'papai-7')).toBe('THEWITCHER3');
    expect(cellElement(container, outubro.cells[2]!)).toHaveAttribute('data-state', 'solved');
    expect(screen.getByText('2 de 10')).toBeInTheDocument();
  });

  it('types through consecutive hint-revealed digits without spilling into the next word', async () => {
    const { user, container } = open('papai-10', (p) => requestHint(level1, p, 'papai-10'));
    expect(wordOnBoard(container, 1, 'papai-10')).toBe('__________1998');

    await user.keyboard('CIVICTYPER');
    // The word is complete, but the player is still typing it: stay inside the word.
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
    expect(questionText()).toBe(question('papai-10'));
    expect(activeCell(container)).toBe(civic.cells[10]);

    for (const [offset, digit] of [...'199'].entries()) {
      await user.keyboard(digit);
      expect(activeCell(container)).toBe(civic.cells[11 + offset]);
    }
    await user.keyboard('8');
    expect(wordOnBoard(container, 1, 'papai-10')).toBe('CIVICTYPER1998');
    // Only after the last position does the game move on, with nothing typed elsewhere.
    expect(questionText()).toBe(question('papai-1'));
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('_______');
    for (const cell of civic.cells.slice(10))
      expect(cellElement(container, cell)).toHaveAttribute('data-revealed', 'true');
  });

  it('starts at a protected first character and types through it', async () => {
    const { user, container } = open('papai-1', (p) => revealNextLetter(level1, p, 'papai-1'));
    expect(activeCell(container)).toBe(outubro.cells[0]);
    await user.keyboard('OUTUBRO');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
  });

  it('finishes on a protected last character and then moves to the next question', async () => {
    const last = outubro.cells.at(-1)!;
    const { user, container } = open('papai-1', (p) => ({
      ...p,
      entries: { ...p.entries, [last]: 'O' },
      revealed: [last],
    }));
    await user.keyboard('OUTUBR');
    expect(activeCell(container)).toBe(last);
    expect(questionText()).toBe(question('papai-1'));

    await user.keyboard('O');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
    expect(questionText()).toBe(question('papai-2'));
  });

  it('types numeric characters into empty cells', async () => {
    const { user, container } = open('papai-10');
    await user.keyboard('CIVICTYPER1998');
    expect(wordOnBoard(container, 1, 'papai-10')).toBe('CIVICTYPER1998');
    expect(screen.getByText('1 de 10')).toBeInTheDocument();
  });

  it('never spills extra characters into another word after the last position', async () => {
    const { user, container } = open('papai-1');
    await user.keyboard('OUTUBRAXYZ');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRZ');
    expect(questionText()).toBe(question('papai-1'));
    expect(wordOnBoard(container, 1, 'papai-7')).toBe('T__________');
  });

  it('starts at the beginning of a partially filled word when it is selected again', async () => {
    const { user, container } = open('papai-1');
    await user.keyboard('OUT');
    await user.click(screen.getByRole('button', { name: 'Próxima pergunta' }));
    await user.click(screen.getByRole('button', { name: 'Pergunta anterior' }));
    expect(activeCell(container)).toBe(outubro.cells[0]);

    crosswordInput().focus();
    await user.keyboard('OUTUBRO');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTUBRO');
  });
});

describe('editing and navigating through protected letters', () => {
  it('keeps unprotected letters editable', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    await user.keyboard('OUTUB');
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(activeCell(container)).toBe(outubro.cells[3]);
    await user.keyboard('A');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUTAB__');
    expect(activeCell(container)).toBe(outubro.cells[4]);
  });

  it('moves through protected cells with the arrow keys', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(activeCell(container)).toBe(outubro.cells[2]);
    await user.keyboard('{ArrowRight}U');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('__TU___');
  });

  it('steps back through protected cells with Backspace without deleting them', async () => {
    const { user, container } = open('papai-1', withSolvedT);
    await user.keyboard('OUT');
    expect(activeCell(container)).toBe(outubro.cells[3]);

    await user.keyboard('{Backspace}');
    expect(activeCell(container)).toBe(outubro.cells[2]);
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OUT____');

    await user.keyboard('{Backspace}');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('O_T____');
    await user.keyboard('{Backspace}');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('__T____');
    expect(wordOnBoard(container, 1, 'papai-7')).toBe('THEWITCHER3');
  });

  it('keeps hint letters protected and saved while typing over them', async () => {
    const { user, container, storage } = open('papai-1', (p) =>
      revealNextLetter(level1, p, 'papai-1'),
    );
    await user.keyboard('XU');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OU_____');
    expect(cellElement(container, outubro.cells[0]!)).toHaveAttribute('data-revealed', 'true');
    await act(async () => {});
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)!);
    expect(saved.levels['1'].revealed).toEqual([outubro.cells[0]]);
  });
});

describe('on-screen keyboard input', () => {
  it('reads characters from the input text, as virtual keyboards deliver them', () => {
    const { container } = open('papai-1');
    fireEvent.change(crosswordInput(), { target: { value: `${INPUT_SENTINEL}o` } });
    fireEvent.change(crosswordInput(), { target: { value: `${INPUT_SENTINEL}ú` } });
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OU_____');
    // An emptied field is a virtual Backspace.
    fireEvent.change(crosswordInput(), { target: { value: '' } });
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('O______');
  });

  it('types only the newest character when a keyboard resends its composed text', () => {
    const { container } = open('papai-1');
    fireEvent.change(crosswordInput(), { target: { value: `${INPUT_SENTINEL}O` } });
    fireEvent.change(crosswordInput(), { target: { value: `${INPUT_SENTINEL}OU` } });
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OU_____');
  });

  it('deletes once when a Backspace key press is followed by the browser deletion', () => {
    const { container } = open('papai-1');
    for (const character of 'OUT')
      fireEvent.change(crosswordInput(), {
        target: { value: `${INPUT_SENTINEL}${character}` },
      });
    fireEvent.keyDown(crosswordInput(), { key: 'Backspace' });
    fireEvent.change(crosswordInput(), { target: { value: '' } });
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('OU_____');
  });

  it('still deletes on a second Backspace that only arrives as an input change', () => {
    const { container } = open('papai-1');
    for (const character of 'OUT')
      fireEvent.change(crosswordInput(), {
        target: { value: `${INPUT_SENTINEL}${character}` },
      });
    fireEvent.keyDown(crosswordInput(), { key: 'Backspace' });
    fireEvent.change(crosswordInput(), { target: { value: '' } });
    fireEvent.change(crosswordInput(), { target: { value: '' } });
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('O______');
  });

  it('types a physical key press exactly once', async () => {
    const { user, container } = open('papai-1');
    await user.keyboard('O');
    expect(wordOnBoard(container, 1, 'papai-1')).toBe('O______');
    expect(activeCell(container)).toBe(outubro.cells[1]);
  });
});
