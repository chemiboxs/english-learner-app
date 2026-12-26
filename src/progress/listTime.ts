import { Dictionary, dictionaries } from '../dictionaries';
import { readStorage, removeStorage, writeStorage } from '../utils/storage';
import { getToday, loadProgress } from './progress';

/** How long each whole list took. Kept longer than the weeks of the summary, because a list can take months. */
const KEY = 'listTime';

interface ListTime {
  /** Time since the list was started, or since it was last finished. */
  seconds: number;
  /** Words that were already learned when counting began, so their time is missing. */
  learnedBefore: number;
  /** Set when every entry was learned. */
  finished?: { day: number; seconds: number; learnedBefore: number };
}

const loadListTimes = (): Record<string, ListTime> => {
  try {
    const saved: unknown = JSON.parse(readStorage(KEY) ?? 'null');
    if (!saved || typeof saved !== 'object') return {};
    return Object.fromEntries(Object.entries(saved).filter(([, time]) => Number.isFinite(time?.seconds)));
  } catch {
    return {};
  }
};

const save = (times: Record<string, ListTime>): void => writeStorage(KEY, JSON.stringify(times));

export const addListTime = (name: string, seconds: number): void => {
  const times = loadListTimes();
  const learned = loadProgress(name).learned.length;
  const time = times[name] ?? { seconds: 0, learnedBefore: learned };
  const isNewStart = learned === 0 || time.seconds === 0;
  save({
    ...times,
    [name]: { ...time, seconds: time.seconds + seconds, learnedBefore: isNewStart ? learned : time.learnedBefore },
  });
};

/** The last entry of the list was learned. */
export const finishList = (name: string): void => {
  const times = loadListTimes();
  const time = times[name];
  if (!time) return;
  const { seconds, learnedBefore } = time;
  save({ ...times, [name]: { seconds: 0, learnedBefore: 0, finished: { day: getToday(), seconds, learnedBefore } } });
};

export const clearListTimes = (): void => removeStorage(KEY);

/** A pace from fewer entries would be chance. */
const ENOUGH_FOR_PACE = 5;

export interface TimedList {
  list: Dictionary;
  learned: number;
  finished?: ListTime['finished'];
  /** Missing if the list is finished and was not started again. */
  running?: ListTime;
  /** Seconds for each learned entry, to compare lists with each other. */
  pace?: number;
}

export const getTimedLists = (): TimedList[] => {
  const times = loadListTimes();
  return dictionaries.flatMap(list => {
    const time = times[list.name];
    if (!time) return [];
    const learnedIds = new Set(loadProgress(list.name).learned);
    const learned = list.ids.filter(id => learnedIds.has(id)).length;
    const running = time.seconds > 0 && learned < list.ids.length ? time : undefined;
    const { finished } = time;
    if (!finished && !running) return [];
    const [seconds, count] = finished
      ? [finished.seconds, list.ids.length - finished.learnedBefore]
      : [time.seconds, learned - time.learnedBefore];
    return [{ list, learned, finished, running, pace: count >= ENOUGH_FOR_PACE ? seconds / count : undefined }];
  });
};
