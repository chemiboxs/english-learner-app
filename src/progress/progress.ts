import { readStorage, writeStorage } from '../utils/storage';

/**
 * Progress in one dictionary. Only ids are stored: the words still to learn, the current word and
 * "completed" are derived from them, so they cannot contradict each other or go stale.
 */
export interface Progress {
  learned: string[];
  skipped: string[];
  repeatSkipped: boolean;
  /** When each learned word comes back for review. Words learned before reviews existed have no entry yet. */
  reviews: Record<string, ReviewDate>;
}

interface ReviewDate {
  /** How many reviews in a row were right, as an index in REVIEW_DAYS. */
  step: number;
  /** Day number, see getToday. */
  due: number;
}

/** Days until the next review: after learning a word, after its first right review, and so on. */
const REVIEW_DAYS = [1, 3, 7, 16, 35];

const EMPTY: Progress = { learned: [], skipped: [], repeatSkipped: false, reviews: {} };

/** Number of the current day in the local time zone. */
export const getToday = (): number => {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
};

export const progressKey = (dictionary: string): string => `progress:${dictionary}`;

const toIds = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : [];

const toReviews = (value: unknown, learned: string[]): Progress['reviews'] => {
  if (!value || typeof value !== 'object') return {};
  const known = new Set(learned);
  return Object.fromEntries(
    Object.entries(value).filter(
      ([id, review]) => known.has(id) && REVIEW_DAYS[review?.step] !== undefined && Number.isInteger(review.due)
    )
  );
};

/** Takes only what is valid from saved data. */
export const parseProgress = (value: unknown): Progress => {
  if (!value || typeof value !== 'object') return EMPTY;
  const saved = value as Record<string, unknown>;
  const learned = toIds(saved.learned);
  return {
    learned,
    skipped: toIds(saved.skipped).filter(id => !learned.includes(id)),
    repeatSkipped: saved.repeatSkipped === true,
    reviews: toReviews(saved.reviews, learned),
  };
};

export const loadProgress = (dictionary: string): Progress => {
  try {
    return parseProgress(JSON.parse(readStorage(progressKey(dictionary)) ?? 'null'));
  } catch {
    return EMPTY;
  }
};

export const saveProgress = (dictionary: string, progress: Progress): void =>
  writeStorage(progressKey(dictionary), JSON.stringify(progress));

const schedule = (progress: Progress, id: string, step: number): Progress => ({
  ...progress,
  reviews: { ...progress.reviews, [id]: { step, due: getToday() + REVIEW_DAYS[step] } },
});

export const markLearned = (progress: Progress, id: string): Progress => {
  const skipped = progress.skipped.filter(skippedId => skippedId !== id);
  return progress.learned.includes(id)
    ? { ...progress, skipped }
    : schedule({ ...progress, learned: [...progress.learned, id], skipped }, id, 0);
};

export const isDue = (progress: Progress, id: string, today: number): boolean =>
  (progress.reviews[id]?.due ?? today) <= today;

/** A remembered word waits longer than the last time, a forgotten one starts again. It stays learned either way. */
export const markReviewed = (progress: Progress, id: string, isRemembered: boolean): Progress => {
  // It may have been reset in another tab
  if (!progress.learned.includes(id)) return progress;
  const step = progress.reviews[id]?.step ?? 0;
  return schedule(progress, id, isRemembered ? Math.min(step + 1, REVIEW_DAYS.length - 1) : 0);
};

export const markSkipped = (progress: Progress, id: string): Progress =>
  progress.skipped.includes(id) || progress.learned.includes(id)
    ? progress
    : { ...progress, skipped: [...progress.skipped, id] };

/** The day of the last answer, on which the date was set. */
const getAnswerDay = ({ step, due }: ReviewDate): number => due - REVIEW_DAYS[step];

/** Joins the progress of two devices. A word learned on one of them is learned; its latest review counts. */
export const mergeProgress = (own: Progress, other: Progress): Progress => {
  const reviews = { ...own.reviews };
  for (const [id, review] of Object.entries(other.reviews)) {
    if (!reviews[id] || getAnswerDay(review) > getAnswerDay(reviews[id])) reviews[id] = review;
  }
  return parseProgress({
    learned: [...own.learned, ...other.learned],
    skipped: [...own.skipped, ...other.skipped],
    repeatSkipped: own.repeatSkipped,
    reviews,
  });
};

export const clearProgress = (progress: Progress): Progress => ({
  ...progress,
  learned: [],
  skipped: [],
  reviews: {},
});

/** Ids that can be asked next. An empty pool means the dictionary is completed. */
export const getPool = (ids: string[], progress: Progress): string[] => {
  const learned = new Set(progress.learned);
  const skipped = new Set(progress.skipped);
  return ids.filter(id => !learned.has(id) && (progress.repeatSkipped || !skipped.has(id)));
};

/** Picks a random id, never the current one again unless it is the only one left. */
export const pickNext = (pool: string[], currentId: string | null): string | null => {
  const others = pool.filter(id => id !== currentId);
  const candidates = others.length > 0 ? others : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
};
