import React, { useEffect, useRef } from 'react';

interface ModalProps {
  /** Id of the element that names the window for screen readers. */
  labelledBy: string;
  onClose: () => void;
  /** A small window in the center, or a panel of full height at a side of the screen. */
  placement?: 'center' | 'left' | 'right';
  children: React.ReactNode;
}

// Tab stops only at the checked radio button of a group
const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]):not([type="radio"]), select, input[type="radio"]:checked, [href], [tabindex="0"]';

const PLACEMENTS = {
  center: { overlay: 'items-center justify-center p-4', panel: 'dialog-panel max-w-md rounded-[20px]' },
  left: { overlay: 'justify-start', panel: 'side-panel md:max-w-[480px]' },
  right: { overlay: 'justify-end', panel: 'side-panel md:max-w-[480px]' },
};

/** Dialog window: closes on Escape and backdrop click, keeps focus inside and gives it back when closed. */
export const Modal: React.FC<ModalProps> = ({ labelledBy, onClose, placement = 'center', children }) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    panelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !overlayRef.current) return;
      const focusable = [...overlayRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (focusable.length === 0) return;
      const position = focusable.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && position <= 0) {
        e.preventDefault();
        focusable[focusable.length - 1].focus();
      } else if (!e.shiftKey && position === focusable.length - 1) {
        e.preventDefault();
        focusable[0].focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      data-modal
      className={`fixed inset-0 z-[100] flex bg-scrim/[var(--scrim-opacity)] ${PLACEMENTS[placement].overlay}`}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`flex w-full flex-col overflow-hidden bg-surface text-ink outline-none ${PLACEMENTS[placement].panel}`}
      >
        {children}
      </div>
    </div>
  );
};
