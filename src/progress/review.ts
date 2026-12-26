import { Dictionary, dictionaries } from '../dictionaries';
import { Mode } from '../types/vocabulary';
import { readStorage, writeStorage } from '../utils/storage';
import { collectDifficult, markHelped, markKnown } from './difficult';
import { recordAnswered, recordReviewed } from './history';
import { getToday, isDue, loadProgress, markReviewed, saveProgress } from './progress';

/** The most words that come up for review in one day. The rest wait for the next day. */
export const DAILY_LIMIT = 20;

/** The most words in one round of "Tricky words". */
const AGAIN_LIMIT = 10;

const COUNT_KEY = 'reviewedToday';

/** Verbs and mix-ups have other screens, so every kind is reviewed in one go. */
const ORDER: Mode[] = ['words', 'phrases', 'irregular', 'mixups'];

export interface ReviewItem {
  dictionary: Dictionary;
  id: string;
}

const countReviewedToday = (): number => {
  try {
    const saved = JSON.parse(readStorage(COUNT_KEY) ?? 'null');
    return saved?.day === getToday() && Number.isInteger(saved.count) ? saved.count : 0;
  } catch {
    return 0;
  }
};

const shuffle = <T>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

const arrange = (items: ReviewItem[]): ReviewItem[] =>
  ORDER.flatMap(mode => shuffle(items.filter(item => item.dictionary.mode === mode)));

/** Learned words of every list that are due today: the longest waiting first in, then in random order. */
export const collectDue = (): ReviewItem[] => {
  const today = getToday();
  const due = dictionaries.flatMap(dictionary => {
    const progress = loadProgress(dictionary.name);
    const learned = new Set(progress.learned);
    return dictionary.ids
      .filter(id => learned.has(id) && isDue(progress, id, today))
      .map(id => ({ dictionary, id, day: progress.reviews[id]?.due ?? today }));
  });
  const chosen = due.sort((a, b) => a.day - b.day).slice(0, Math.max(0, DAILY_LIMIT - countReviewedToday()));
  return arrange(chosen);
};

/** Words that needed help, a short round at a time. */
export const collectAgain = (): ReviewItem[] => arrange(collectDifficult().slice(0, AGAIN_LIMIT));

/** Saves the result of one review and counts it towards the daily limit. */
export const recordReview = ({ dictionary, id }: ReviewItem, isRemembered: boolean): void => {
  saveProgress(dictionary.name, markReviewed(loadProgress(dictionary.name), id, isRemembered));
  writeStorage(COUNT_KEY, JSON.stringify({ day: getToday(), count: countReviewedToday() + 1 }));
  recordReviewed(dictionary.mode, id, isRemembered);
  (isRemembered ? markKnown : markHelped)(dictionary.mode, id);
};

/** "Tricky words" changes neither the learned words nor their review dates. */
export const recordAgain = ({ dictionary, id }: ReviewItem, isRemembered: boolean): void => {
  recordAnswered(dictionary.mode, id);
  (isRemembered ? markKnown : markHelped)(dictionary.mode, id);
};
