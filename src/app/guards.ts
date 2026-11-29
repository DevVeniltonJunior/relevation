import type { GameDefinition } from '@/domain/game/definition';
import { getLevel } from '@/domain/game/definition';
import {
  canAccessFinale,
  isLevelComplete,
  isLevelUnlocked,
  type GameProgress,
} from '@/domain/game/progress';
import type { Route } from './routes';

/**
 * Applies the progression rules to a requested route. Returns the route
 * itself when allowed, or the screen the player should see instead.
 */
export function guardRoute(route: Route, game: GameDefinition, progress: GameProgress): Route {
  switch (route.name) {
    case 'level':
      return isLevelUnlocked(game, progress, route.levelId)
        ? route
        : { name: 'levels', notice: 'locked' };
    case 'levelComplete':
      if (isLevelComplete(getLevel(game, route.levelId), progress.levels[route.levelId]))
        return route;
      return guardRoute({ name: 'level', levelId: route.levelId }, game, progress);
    case 'finale':
      return canAccessFinale(game, progress) ? route : { name: 'levels', notice: 'finale-locked' };
    default:
      return route;
  }
}
