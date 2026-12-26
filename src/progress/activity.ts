import { addTime } from './history';
import { addListTime } from './listTime';

/** Time of the daily review and of "Tricky words", which mix words of many lists. */
export const REVIEW = 'review';

/** A pause up to this long is thinking or listening. A longer one is idle, and none of it is counted. */
const LONGEST_PAUSE = 60_000;
/** Time is saved in portions, not at every key. */
const PORTION = 5_000;

let target: string | undefined;
let lastAction: number | undefined;
let unsaved = 0;

/** Saves the time counted so far. */
export const saveTime = (): void => {
  const seconds = unsaved / 1000;
  unsaved = 0;
  if (!target || seconds <= 0) return;
  addTime(target, seconds);
  if (target !== REVIEW) addListTime(target, seconds);
};

const handleAction = (): void => {
  if (!target) return;
  const now = Date.now();
  const pause = lastAction === undefined ? 0 : now - lastAction;
  if (pause > 0 && pause <= LONGEST_PAUSE) unsaved += pause;
  lastAction = now;
  if (unsaved >= PORTION) saveTime();
};

const handleVisibility = (): void => {
  if (document.visibilityState !== 'hidden') return;
  handleAction();
  saveTime();
  lastAction = undefined;
};

/** The list on the screen, REVIEW, or undefined while nothing is practiced. */
export const setTimedList = (name: string | undefined): void => {
  if (name === target) return;
  saveTime();
  target = name;
  lastAction = Date.now();
};

/** Listens to everything the learner does. The capture phase comes before the app handles an answer. */
export const startTiming = (): void => {
  for (const action of ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove']) {
    window.addEventListener(action, handleAction, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', saveTime);
};
