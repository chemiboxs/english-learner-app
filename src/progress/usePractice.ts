import { useEffect, useState } from 'react';
import { getDictionaryMode } from '../utils/dictionarySchema';
import { onStorageChange } from '../utils/storage';
import { saveTime } from './activity';
import { markHelped, markKnown } from './difficult';
import { recordLearned, recordSkipped } from './history';
import { finishList } from './listTime';
import {
  Progress,
  clearProgress,
  getPool,
  loadProgress,
  markLearned,
  markSkipped,
  pickNext,
  progressKey,
  saveProgress,
} from './progress';

interface PracticeState {
  dictionary: string;
  progress: Progress;
  currentId: string | null;
}

const start = (dictionary: string, ids: string[]): PracticeState => {
  const progress = loadProgress(dictionary);
  return { dictionary, progress, currentId: pickNext(getPool(ids, progress), null) };
};

/** Practice flow shared by words, phrases and irregular verbs. */
export const usePractice = (dictionary: string, ids: string[]) => {
  const [stored, setState] = useState(() => start(dictionary, ids));

  let state = stored;
  if (stored.dictionary !== dictionary) {
    state = start(dictionary, ids);
    setState(state);
  }
  const { progress, currentId } = state;

  // Another tab changed this dictionary: take over its progress, keep the current word if it is still valid
  useEffect(
    () =>
      onStorageChange(progressKey(dictionary), () => {
        const latest = loadProgress(dictionary);
        const pool = getPool(ids, latest);
        setState(prev => ({
          dictionary,
          progress: latest,
          currentId: prev.currentId && pool.includes(prev.currentId) ? prev.currentId : pickNext(pool, null),
        }));
      }),
    [dictionary, ids]
  );

  /** Applies a change to the latest saved progress, so that two open tabs do not overwrite each other. */
  const update = (change: (latest: Progress) => Progress, moveOn: boolean) => {
    const next = change(loadProgress(dictionary));
    saveProgress(dictionary, next);
    const pool = getPool(ids, next);
    const keepCurrent = !moveOn && currentId !== null && pool.includes(currentId);
    setState({ dictionary, progress: next, currentId: keepCurrent ? currentId : pickNext(pool, currentId) });
  };

  const mode = getDictionaryMode(dictionary);
  const learned = new Set(progress.learned);
  const skipped = new Set(progress.skipped);
  const pool = getPool(ids, progress);

  return {
    currentId,
    learnedIds: ids.filter(id => learned.has(id)),
    skippedIds: ids.filter(id => skipped.has(id)),
    isCompleted: pool.length === 0,
    /** False when the only item left was already skipped: skipping it again would change nothing. */
    canSkip: pool.length > 1 || (currentId !== null && !skipped.has(currentId)),
    repeatSkipped: progress.repeatSkipped,
    learnCurrent: () => {
      if (!currentId) return;
      if (mode) {
        recordLearned(mode, currentId);
        markKnown(mode, currentId);
      }
      update(latest => markLearned(latest, currentId), true);
      const nowLearned = new Set(loadProgress(dictionary).learned);
      if (ids.every(id => nowLearned.has(id))) {
        saveTime();
        finishList(dictionary);
      }
    },
    skipCurrent: () => {
      if (!currentId) return;
      if (mode) recordSkipped(`${mode}:${currentId}`);
      update(latest => markSkipped(latest, currentId), true);
    },
    /** Shows another item and leaves this one for later, without a mark. Used after "Show answer". */
    postponeCurrent: () => {
      if (mode && currentId) markHelped(mode, currentId);
      update(latest => latest, true);
    },
    setRepeatSkipped: (repeatSkipped: boolean) => update(latest => ({ ...latest, repeatSkipped }), false),
    reset: () => update(clearProgress, true),
    /** Shows progress that was changed outside, for example restored from a file. */
    refresh: () => update(latest => latest, false),
    /** Clears several dictionaries; the current one is updated on the screen too. */
    resetMany: (dictionaries: string[]) => {
      for (const name of dictionaries) {
        if (name !== dictionary) saveProgress(name, clearProgress(loadProgress(name)));
      }
      if (dictionaries.includes(dictionary)) update(clearProgress, true);
    },
  };
};

export type Practice = ReturnType<typeof usePractice>;

/** What a word or verb screen needs. A review has no "Skip for now". */
export type PracticeActions = Pick<Practice, 'learnCurrent' | 'postponeCurrent'> &
  Partial<Pick<Practice, 'canSkip' | 'skipCurrent'>>;
