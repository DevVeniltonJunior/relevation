import { AnimatePresence, MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { SkyBackground } from '@/components/layout/SkyBackground';
import type { BabyGender } from '@/config/environment';
import type { GameDefinition } from '@/domain/game/definition';
import { CrosswordScreen } from '@/features/crossword/CrosswordScreen';
import { MusicProvider } from '@/features/music/MusicProvider';
import { MusicToggle } from '@/features/music/MusicToggle';
import { LevelCompleteScreen } from '@/features/levels/LevelCompleteScreen';
import { LevelSelectScreen } from '@/features/levels/LevelSelectScreen';
import { JourneyScreen } from '@/features/progress/JourneyScreen';
import { FinaleScreen } from '@/features/reveal/FinaleScreen';
import { WelcomeScreen } from '@/features/welcome/WelcomeScreen';
import { usePauseWhenHidden, useVisualViewportHeight } from '@/hooks/useViewport';
import type { ProgressStore } from '@/lib/storage/persistence';
import { useGame } from './game-context';
import { GameProvider } from './GameProvider';
import { guardRoute } from './guards';
import { routeToHash, useHashRoute, type Route } from './routes';

interface AppProps {
  game: GameDefinition;
  store: ProgressStore;
  gender: BabyGender;
}

export function App({ game, store, gender }: AppProps) {
  return (
    <MotionConfig reducedMotion="user">
      <GameProvider game={game} store={store}>
        <MusicProvider>
          <Shell gender={gender} />
        </MusicProvider>
      </GameProvider>
    </MotionConfig>
  );
}

function screenKey(route: Route): string {
  return 'levelId' in route ? `${route.name}-${route.levelId}` : route.name;
}

function Shell({ gender }: { gender: BabyGender }) {
  const { game, progress } = useGame();
  const [requested, navigate] = useHashRoute();
  const [skyIntensity, setSkyIntensity] = useState(0);
  const route = guardRoute(requested, game, progress);
  useVisualViewportHeight();
  usePauseWhenHidden();

  // Keep the address bar in sync when a guard redirected the player.
  useEffect(() => {
    if (route !== requested) window.history.replaceState(null, '', routeToHash(route));
  }, [route, requested]);

  let screen: React.ReactNode;
  switch (route.name) {
    case 'welcome':
      screen = <WelcomeScreen navigate={navigate} />;
      break;
    case 'levels':
      screen = (
        <LevelSelectScreen
          navigate={navigate}
          justUnlocked={route.unlocked}
          notice={route.notice}
        />
      );
      break;
    case 'level':
      screen = <CrosswordScreen levelId={route.levelId} navigate={navigate} />;
      break;
    case 'levelComplete':
      screen = <LevelCompleteScreen levelId={route.levelId} navigate={navigate} />;
      break;
    case 'journey':
      screen = <JourneyScreen navigate={navigate} />;
      break;
    case 'finale':
      screen = (
        <FinaleScreen gender={gender} navigate={navigate} onSkyIntensity={setSkyIntensity} />
      );
      break;
  }

  return (
    <div className="app-shell relative isolate overflow-hidden">
      <SkyBackground
        intensity={skyIntensity}
        quiet={route.name === 'level' || route.name === 'levels' || route.name === 'journey'}
      />
      <AnimatePresence mode="wait">
        <div key={screenKey(route)} className="relative h-full">
          {screen}
        </div>
      </AnimatePresence>
      {/* Header screens keep the top-left for the back button; the crossword screen
          has the toggle in its header, clear of the question panel. */}
      {route.name !== 'level' && (
        <MusicToggle
          floating={route.name === 'levels' || route.name === 'journey' ? 'bottom' : 'top'}
        />
      )}
    </div>
  );
}
