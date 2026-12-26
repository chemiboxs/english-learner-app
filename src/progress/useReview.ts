import { useEffect, useState } from 'react';
import { markKnown } from './difficult';
import { getToday } from './progress';
import { ReviewItem, collectAgain, collectDue, recordAgain, recordReview } from './review';

interface ReviewState {
  /** The daily review of learned words, or "Tricky words" with the words that needed help. */
  kind: 'review' | 'again';
  day: number;
  /** Items still to answer; the first one is on the screen. */
  queue: ReviewItem[];
  total: number;
  /** Items whose answer had to be shown. They stay in the queue until they are typed. */
  missed: ReviewItem[];
  isOpen: boolean;
}

const start = (kind: ReviewState['kind'] = 'review'): ReviewState => {
  const queue = kind === 'again' ? collectAgain() : collectDue();
  return { kind, day: getToday(), queue, total: queue.length, missed: [], isOpen: queue.length > 0 };
};

/** The warm-up: learned words that are due come up before the new ones, once each time the app is opened. */
export const useReview = () => {
  const [state, setState] = useState(start);
  const { kind, day, queue, total, missed, isOpen } = state;
  const record = kind === 'again' ? recordAgain : recordReview;
  const current: ReviewItem | undefined = queue[0];

  // An installed app can stay open for days: look for due words again when it is used on another day
  useEffect(() => {
    const handle = () => {
      if (document.visibilityState === 'visible' && getToday() !== day) setState(start());
    };
    document.addEventListener('visibilitychange', handle);
    return () => document.removeEventListener('visibilitychange', handle);
  }, [day]);

  return {
    kind,
    current,
    isOpen,
    total,
    done: total - queue.length,
    missedCount: missed.length,
    /** The word was typed correctly. After a miss the result is already saved. */
    learnCurrent: () => {
      if (!current) return;
      if (missed.includes(current)) markKnown(current.dictionary.mode, current.id);
      else record(current, true);
      setState({ ...state, queue: queue.slice(1) });
    },
    /** The answer was shown: the word comes up again at the end of this review, and tomorrow. */
    postponeCurrent: () => {
      if (!current) return;
      const isFirstMiss = !missed.includes(current);
      if (isFirstMiss) record(current, false);
      // Verbs come last, so a missed word goes to the end of its own kind
      const rest = queue.slice(1);
      const next = rest.findIndex(item => item.dictionary.mode !== current.dictionary.mode);
      const end = next === -1 ? rest.length : next;
      setState({
        ...state,
        queue: [...rest.slice(0, end), current, ...rest.slice(end)],
        missed: isFirstMiss ? [...missed, current] : missed,
      });
    },
    /** Looks for due words again. */
    restart: () => setState(start()),
    startAgain: () => setState(start('again')),
    close: () => setState({ ...state, isOpen: false }),
  };
};

export type Review = ReturnType<typeof useReview>;
