import { createGame } from '@/domain/game/definition';
import { CROSSWORD_LAYOUTS } from './crossword-layouts';
import { GAME_LEVELS } from './game-content';

export const GAME = createGame(GAME_LEVELS, CROSSWORD_LAYOUTS);
