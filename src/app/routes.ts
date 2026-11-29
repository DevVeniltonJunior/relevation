import { useCallback, useEffect, useState } from 'react';
import { LEVEL_IDS, type LevelId } from '@/domain/game/content';

export type LevelsNotice = 'locked' | 'finale-locked';

export type Route =
  | { name: 'welcome' }
  | { name: 'levels'; unlocked?: LevelId; notice?: LevelsNotice }
  | { name: 'level'; levelId: LevelId }
  | { name: 'levelComplete'; levelId: LevelId }
  | { name: 'journey' }
  | { name: 'finale' };

function toLevelId(value: string | undefined): LevelId | null {
  return LEVEL_IDS.find((id) => String(id) === value) ?? null;
}

/**
 * Hash routes keep every screen addressable without server rewrites, so a
 * refresh on GitHub Pages never hits a 404.
 */
export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const segments = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);

  switch (segments[0]) {
    case 'niveis': {
      const unlocked = toLevelId(params.get('desbloqueado') ?? undefined);
      const notice = params.get('aviso');
      return {
        name: 'levels',
        ...(unlocked && { unlocked }),
        ...((notice === 'locked' || notice === 'finale-locked') && { notice }),
      };
    }
    case 'nivel': {
      const levelId = toLevelId(segments[1]);
      if (!levelId) return { name: 'levels' };
      return segments[2] === 'concluido'
        ? { name: 'levelComplete', levelId }
        : { name: 'level', levelId };
    }
    case 'jornada':
      return { name: 'journey' };
    case 'segredo':
      return { name: 'finale' };
    default:
      return { name: 'welcome' };
  }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'welcome':
      return '#/';
    case 'levels': {
      const params = new URLSearchParams();
      if (route.unlocked) params.set('desbloqueado', String(route.unlocked));
      if (route.notice) params.set('aviso', route.notice);
      const query = params.toString();
      return `#/niveis${query ? `?${query}` : ''}`;
    }
    case 'level':
      return `#/nivel/${route.levelId}`;
    case 'levelComplete':
      return `#/nivel/${route.levelId}/concluido`;
    case 'journey':
      return '#/jornada';
    case 'finale':
      return '#/segredo';
  }
}

export type Navigate = (route: Route, options?: { replace?: boolean }) => void;

export function useHashRoute(): [Route, Navigate] {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback<Navigate>((next, options) => {
    const hash = routeToHash(next);
    if (options?.replace) window.history.replaceState(null, '', hash);
    else window.history.pushState(null, '', hash);
    setRoute(parseRoute(hash));
  }, []);

  return [route, navigate];
}
