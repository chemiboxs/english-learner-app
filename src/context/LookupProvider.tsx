import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LookupCard } from '../components/LookupCard';
import { readStorage, writeStorage } from '../utils/storage';

export interface LookupTarget {
  sentence: string;
  /** Where the word begins in the sentence. */
  start: number;
  word: string;
  /** Where the word is on the screen. */
  place: DOMRect;
  /** False for the pieces of the sentence that are still a secret. */
  canShow: (start: number, end: number) => boolean;
}

interface LookupContextValue {
  target: LookupTarget | null;
  toggle: (target: LookupTarget) => void;
  isHintShown: boolean;
  hideHint: () => void;
}

const LookupContext = createContext<LookupContextValue | null>(null);
const HINT_KEY = 'lookupHintDone';

/** Shows the meaning of a tapped word. Only one card is open at a time, and the answer field keeps its focus. */
export const LookupProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [target, setTarget] = useState<LookupTarget | null>(null);
  const [isHintShown, setIsHintShown] = useState(() => readStorage(HINT_KEY) === null);
  const isOpen = target !== null;

  const hideHint = useCallback(() => {
    setIsHintShown(false);
    writeStorage(HINT_KEY, '1');
  }, []);

  const toggle = useCallback(
    (next: LookupTarget) => {
      setTarget(open => (open?.sentence === next.sentence && open.start === next.start ? null : next));
      hideHint();
    },
    [hideHint]
  );

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setTarget(null);
    const isIn = (event: Event, selector: string) => event.target instanceof Element && !!event.target.closest(selector);
    const closeOutside = (event: Event) => {
      // A tap on a word is handled by the word itself
      if (!isIn(event, '[data-lookup-card], [data-lookup-word]')) close();
    };
    const closeOnKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.stopPropagation(); // a window under the card stays open
      else if (isIn(event, '[data-lookup-card]')) return;
      close();
    };
    window.addEventListener('pointerdown', closeOutside, true);
    window.addEventListener('scroll', closeOutside, true);
    window.addEventListener('keydown', closeOnKey, true);
    // Phone keyboards do not always report their keys
    window.addEventListener('input', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', closeOutside, true);
      window.removeEventListener('scroll', closeOutside, true);
      window.removeEventListener('keydown', closeOnKey, true);
      window.removeEventListener('input', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  const value = useMemo(() => ({ target, toggle, isHintShown, hideHint }), [target, toggle, isHintShown, hideHint]);

  return (
    <LookupContext.Provider value={value}>
      {children}
      {target && (
        <LookupCard key={`${target.start} ${target.sentence}`} target={target} onClose={() => setTarget(null)} />
      )}
    </LookupContext.Provider>
  );
};

export const useLookup = (): LookupContextValue => {
  const value = useContext(LookupContext);
  if (!value) throw new Error('useLookup must be used inside LookupProvider');
  return value;
};
