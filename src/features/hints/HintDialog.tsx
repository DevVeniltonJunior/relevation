import { LightbulbIcon, SparkleIcon } from '@/components/illustrations/Icons';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { RefObject } from 'react';

interface HintDialogProps {
  open: boolean;
  hint: string;
  answer: string;
  canRevealMore: boolean;
  revealedSegments: boolean;
  onReveal: () => void;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export function HintDialog({
  open,
  hint,
  answer,
  canRevealMore,
  revealedSegments,
  onReveal,
  onClose,
  returnFocusRef,
}: HintDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      title="Dica"
      icon={<LightbulbIcon className="w-full" />}
      actions={
        <>
          <Button variant="cream" className="ring-1 ring-lavender-300" onClick={onClose}>
            Fechar
          </Button>
          {canRevealMore && (
            <Button onClick={onReveal}>
              <SparkleIcon className="h-4 w-4" />
              Revelar uma letra
            </Button>
          )}
        </>
      }
    >
      <p>{hint}</p>
      {revealedSegments && canRevealMore && (
        <p className="mt-3 text-base font-bold text-celestial-600">
          Algumas letras já apareceram no tabuleiro!
        </p>
      )}
      {!canRevealMore && (
        <p
          className="mt-4 rounded-2xl bg-[#fff1c9] px-4 py-2 font-extrabold text-[#6d4512]"
          role="status"
        >
          Palavra descoberta: {answer}
        </p>
      )}
    </Dialog>
  );
}
