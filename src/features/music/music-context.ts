import { createContext, useContext } from 'react';

export interface MusicContextValue {
  enabled: boolean;
  toggle: () => void;
}

export const MusicContext = createContext<MusicContextValue | null>(null);

export function useMusic(): MusicContextValue {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used inside <MusicProvider>');
  return context;
}
