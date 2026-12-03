import { useEffect, useRef, type ReactNode } from 'react';

interface GameDialogProps {
  open: boolean;
  onClose?: () => void;
  dismissible?: boolean;
  labelledBy: string;
  children: ReactNode;
}

export function GameDialog({
  open,
  onClose,
  dismissible = true,
  labelledBy,
  children,
}: GameDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (!dismissible) {
        e.preventDefault();
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      if (dismissible && onClose) {
        onClose();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Progressive enhancement fallback for light-dismiss when closedBy is unsupported
    let pressedOutside = false;
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (dismissible && pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy && dismissible) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy && dismissible) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [dismissible, onClose]);

  const closedByProps = { closedby: dismissible ? 'any' : 'none' } as Record<string, string>;

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      className="game-dialog"
      {...closedByProps}
    >
      <div className="neo-card rounded-3xl p-5 sm:p-6 max-h-[88dvh] overflow-y-auto">
        {children}
      </div>
    </dialog>
  );
}
