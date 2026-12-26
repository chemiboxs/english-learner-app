import { Dictionary, dictionaries, getFullTitle } from '../dictionaries';
import { Mode } from '../types/vocabulary';
import { formatTime } from '../utils/formatTime';
import { collectDifficult } from './difficult';
import { Week } from './history';
import { getTimedLists } from './listTime';

/** With fewer words, a share says little. */
export const ENOUGH = 10;
/** A change of a share that is worth mentioning, in percentage points. */
const CHANGE = 15;

const KINDS: Record<Mode, string> = { words: 'Words', phrases: 'Phrases', irregular: 'Verb forms', mixups: 'Mix-ups' };

export const getPercent = (part: number, all: number): number => (all === 0 ? 0 : Math.round((100 * part) / all));

export const getListenedPercent = ({ met, heardKeys }: Week): number =>
  getPercent(met.filter(key => heardKeys.has(key)).length, met.length);

export const getProblemPercent = ({ met, problems }: Week): number => getPercent(problems.size, met.length);

/** The two lists in which most words were difficult. */
const findHardTopics = ({ met, problems }: Week): { list: Dictionary; hard: number; all: number }[] =>
  dictionaries
    .map(list => {
      const ids = new Set(list.ids.map(id => `${list.mode}:${id}`));
      const all = met.filter(key => ids.has(key));
      return { list, all: all.length, hard: all.filter(key => problems.has(key)).length };
    })
    .filter(({ all, hard }) => all >= 5 && hard >= 3 && getPercent(hard, all) >= 40)
    .sort((a, b) => b.hard / b.all - a.hard / a.all || b.hard - a.hard)
    .slice(0, 2);

const describeChange = (name: string, before: number, now: number): string[] =>
  Math.abs(now - before) >= CHANGE
    ? [`${name} went ${now > before ? 'up' : 'down'} from ${before}% to ${now}% compared with the week before.`]
    : [];

/** Time on a day of practice, so that a week that is not over can be compared too. */
const describeTimeChange = (before: Week, now: Week): string[] => {
  const [old, current] = [before, now].map(({ seconds, days }) => seconds / Math.max(1, days.filter(Boolean).length));
  // Weeks before time was counted have none
  if (old === 0 || current === 0 || Math.abs(current - old) < Math.max(180, 0.3 * old)) return [];
  const direction = current > old ? 'up' : 'down';
  return [`Time on a day of practice went ${direction} from ${formatTime(old)} to ${formatTime(current)}.`];
};

/** A list that takes much longer than the others of its kind. */
const describeSlowList = (): string[] => {
  const paces = getTimedLists().flatMap(({ list, pace }) => (pace === undefined ? [] : [{ list, pace }]));
  const slow = paces.flatMap(({ list, pace }) => {
    const others = paces.filter(other => other.list.mode === list.mode && other.list !== list);
    if (others.length < 2) return [];
    const usual = others.reduce((sum, other) => sum + other.pace, 0) / others.length;
    return pace >= 1.5 * usual ? [{ list, times: pace / usual }] : [];
  });
  const slowest = slow.sort((a, b) => b.times - a.times)[0];
  return slowest
    ? [`“${getFullTitle(slowest.list)}” (${KINDS[slowest.list.mode]}) takes ${slowest.times.toFixed(1)} times as long as the other lists. Practice it in shorter parts.`]
    : [];
};

/** Advice for a parent, the most important first. Undefined if there was too little practice. */
export const getAdvice = (week: Week, before: Week, isOver: boolean): string[] | undefined => {
  const { met, problems, heardKeys, reviewed, remembered, skipped } = week;
  if (met.length < ENOUGH) return undefined;
  const advice = findHardTopics(week).map(
    ({ list, hard, all }) => `Repeat “${getFullTitle(list)}” (${KINDS[list.mode]}): ${hard} of ${all} were difficult.`
  );

  if (!isOver) advice.push(...describeSlowList());

  const listened = met.filter(key => heardKeys.has(key));
  if (getListenedPercent(week) < 30) {
    advice.push(
      `Listen more: ${listened.length === 0 ? 'none' : `only ${listened.length}`} of ${met.length} were listened to. Ask to play a sentence before answering, or try Settings → Example sentences → Listen only.`
    );
  }
  if (reviewed >= 5 && getPercent(remembered, reviewed) < 70) {
    advice.push(
      `Learn fewer new words for a few days and do the review first: ${remembered} of ${reviewed} learned words were remembered.`
    );
  }
  if (skipped.length >= 5) {
    advice.push(`${skipped.length} were skipped. In their lists, turn on Settings → Bring back skipped.`);
  }
  const waiting = isOver ? 0 : collectDifficult().length;
  if (waiting >= 5) advice.push(`${waiting} are waiting in “Tricky words”. One round has up to 10.`);
  const practicedDays = week.days.filter(Boolean).length;
  if (isOver && practicedDays <= 2) {
    advice.push('Practice a little on more days: short practice on four or five days is easier to remember than one long one.');
  }

  const silent = met.filter(key => !heardKeys.has(key));
  if (listened.length >= ENOUGH && silent.length >= ENOUGH) {
    const [withSound, without] = [listened, silent].map(keys =>
      getPercent(keys.filter(key => problems.has(key)).length, keys.length)
    );
    if (without - withSound >= CHANGE) {
      advice.push(`Listening goes well with learning: ${withSound}% were difficult with it and ${without}% without it.`);
    }
  }
  if (before.met.length >= ENOUGH) {
    advice.push(
      ...describeTimeChange(before, week),
      ...describeChange('Listening', getListenedPercent(before), getListenedPercent(week)),
      ...describeChange('Difficult words', getProblemPercent(before), getProblemPercent(week))
    );
  }
  if (reviewed >= 5 && getPercent(remembered, reviewed) >= 90) {
    advice.push(`Well remembered: ${remembered} of ${reviewed} in the review.`);
  }
  return advice;
};
