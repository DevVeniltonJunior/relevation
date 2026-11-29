import { useState } from 'react';
import { useGame } from '@/app/game-context';
import { RestartIcon } from '@/components/illustrations/Icons';
import { StarShape } from '@/components/illustrations/Scenery';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

/** Discreet restart link guarded by a confirmation dialog. */
export function RestartAdventure({ onRestarted }: { onRestarted?: () => void }) {
  const { restart } = useGame();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-celestial-950/60 px-4 text-sm font-bold text-lavender-100 ring-1 ring-lavender-300/30 backdrop-blur-sm transition hover:text-cream"
      >
        <RestartIcon className="h-4 w-4" />
        Recomeçar a aventura
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Recomeçar a aventura?"
        icon={<StarShape className="w-full" glow />}
        actions={
          <>
            <Button
              variant="cream"
              className="ring-1 ring-lavender-300"
              onClick={() => setOpen(false)}
              data-autofocus
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                restart();
                setOpen(false);
                onRestarted?.();
              }}
            >
              Sim, recomeçar
            </Button>
          </>
        }
      >
        Todas as palavras preenchidas e as dicas reveladas neste aparelho serão apagadas.
      </Dialog>
    </>
  );
}
