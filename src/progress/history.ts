import { Mode } from '../types/vocabulary';
import { readStorage, removeStorage, writeStorage } from '../utils/storage';
import { getToday } from './progress';

/** What was practiced on each day, for the weekly summary. Older weeks are dropped. */
const KEY = 'history';
/** This week and the ones before it. */
export const KEPT_WEEKS = 4;

/** An entry of any list: "words:12". Ids are unique only among lists of one kind. */
export type EntryKey = `${Mode}:${string}`;

export interface Day {
  /** Everything that was answered, with or without help. */
  answered: EntryKey[];
  learned: EntryKey[];
  reviewed: number;
  remembered: number;
  /** How many times the answer had to be shown. */
  missed: Record<EntryKey, number>;
  /** How many wrong answers were checked. */
  wrong: Record<EntryKey, number>;
  skipped: Record<EntryKey, number>;
  /** How many times the learner tapped a speaker button and listened to the end. */
  heard: Record<EntryKey, number>;
  /** Seconds of active practice by the name of the list. */
  time: Record<string, number>;
}

interface History {
  /** The first day that was counted. */
  since: number;
  days: Record<number, Day>;
}

const EMPTY_DAY: Day = { answered: [], learned: [], reviewed: 0, remembered: 0, missed: {}, wrong: {}, skipped: {}, heard: {}, time: {} };

/** Monday of the week of this day. Day 0, 1 January 1970, was a Thursday. */
const getMonday = (day: number): number => day - ((day + 3) % 7);

const load = (): History => {
  try {
    const saved = JSON.parse(readStorage(KEY) ?? 'null');
    if (Number.isInteger(saved?.since) && saved.days && typeof saved.days === 'object') {
      const days = Object.entries(saved.days as Record<string, Partial<Day>>);
      return { since: saved.since, days: Object.fromEntries(days.map(([day, data]) => [day, { ...EMPTY_DAY, ...data }])) };
    }
  } catch {
    // Not readable: start again
  }
  return { since: getToday(), days: {} };
};

const update = (change: (day: Day) => Day): void => {
  const today = getToday();
  const { since, days } = load();
  const kept = Object.entries(days).filter(([day]) => Number(day) >= getMonday(today) - 7 * (KEPT_WEEKS - 1));
  const next = { ...Object.fromEntries(kept), [today]: change({ ...EMPTY_DAY, ...days[today] }) };
  writeStorage(KEY, JSON.stringify({ since, days: next }));
};

export const clearHistory = (): void => removeStorage(KEY);

const addKey = (keys: EntryKey[], key: EntryKey): EntryKey[] => (keys.includes(key) ? keys : [...keys, key]);
const addOne = (counts: Record<EntryKey, number>, key: EntryKey) => ({ ...counts, [key]: (counts[key] ?? 0) + 1 });

export const recordAnswered = (mode: Mode, id: string): void =>
  update(day => ({ ...day, answered: addKey(day.answered, `${mode}:${id}`) }));

export const recordLearned = (mode: Mode, id: string): void => {
  recordAnswered(mode, id);
  update(day => ({ ...day, learned: addKey(day.learned, `${mode}:${id}`) }));
};

export const recordWrong = (key: EntryKey): void => update(day => ({ ...day, wrong: addOne(day.wrong, key) }));

export const recordSkipped = (key: EntryKey): void => update(day => ({ ...day, skipped: addOne(day.skipped, key) }));

export const recordHeard = (key: EntryKey): void => update(day => ({ ...day, heard: addOne(day.heard, key) }));

export const addTime = (list: string, seconds: number): void =>
  update(day => ({ ...day, time: { ...day.time, [list]: (day.time[list] ?? 0) + seconds } }));

/** The answer had to be shown. */
export const recordMissed = (mode: Mode, id: string): void => {
  recordAnswered(mode, id);
  update(day => ({ ...day, missed: addOne(day.missed, `${mode}:${id}`) }));
};

export const recordReviewed = (mode: Mode, id: string, isRemembered: boolean): void => {
  recordAnswered(mode, id);
  update(day => ({
    ...day,
    reviewed: day.reviewed + 1,
    remembered: day.remembered + (isRemembered ? 1 : 0),
  }));
};

export interface Week {
  monday: number;
  /** Set if counting began in the middle of this week or later. */
  since?: number;
  /** Seven days from Monday; undefined for a day without practice. */
  days: (Day | undefined)[];
  /** Seconds of active practice. */
  seconds: number;
  /** Everything that was answered, tried or skipped. */
  met: EntryKey[];
  /** Those with a wrong answer, with help or skipped. */
  problems: Set<EntryKey>;
  heardKeys: Set<EntryKey>;
  learned: EntryKey[];
  reviewed: number;
  remembered: number;
  /** The most difficult first. */
  missed: Count[];
  wrong: Count[];
  skipped: Count[];
  /** The most often heard first. */
  heard: Count[];
}

interface Count {
  key: EntryKey;
  count: number;
}

export const getSeconds = ({ time }: Day): number => Object.values(time).reduce((sum, seconds) => sum + seconds, 0);

const sumCounts = (days: Record<EntryKey, number>[]): Count[] => {
  const sums = new Map<EntryKey, number>();
  for (const day of days) {
    for (const [key, count] of Object.entries(day) as [EntryKey, number][]) sums.set(key, (sums.get(key) ?? 0) + count);
  }
  return [...sums].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
};

/** 0 is this week, 1 is the last one. */
export const getWeek = (weeksAgo: number): Week => {
  const { since, days: saved } = load();
  const monday = getMonday(getToday()) - 7 * weeksAgo;
  // Opening the app and closing it again is no practice
  const days = Array.from({ length: 7 }, (_, i): Day | undefined => {
    const day: Day | undefined = saved[monday + i];
    const isPracticed = day && [day.answered, day.wrong, day.skipped, day.heard].some(keys => Object.keys(keys).length > 0);
    return isPracticed ? day : undefined;
  });
  const practiced = days.filter(day => day !== undefined);
  const missed = sumCounts(practiced.map(day => day.missed));
  const wrong = sumCounts(practiced.map(day => day.wrong));
  const skipped = sumCounts(practiced.map(day => day.skipped));
  const heard = sumCounts(practiced.map(day => day.heard));
  const problems = new Set([...missed, ...wrong, ...skipped].map(({ key }) => key));
  return {
    monday,
    since: since > monday ? since : undefined,
    days,
    seconds: practiced.reduce((sum, day) => sum + getSeconds(day), 0),
    met: [...new Set([...practiced.flatMap(day => day.answered), ...problems])],
    problems,
    heardKeys: new Set(heard.map(({ key }) => key)),
    learned: [...new Set(practiced.flatMap(day => day.learned))],
    reviewed: practiced.reduce((sum, day) => sum + day.reviewed, 0),
    remembered: practiced.reduce((sum, day) => sum + day.remembered, 0),
    missed,
    wrong,
    skipped,
    heard,
  };
};
