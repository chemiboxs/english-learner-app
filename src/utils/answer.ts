import type { Word } from '../types/vocabulary';

/** Makes typed text comparable: phone keyboards insert curly quotes, long dashes and extra spaces. */
const normalizeAnswer = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

export const matchesAnswer = (input: string, accepted: string[]): boolean => {
  const typed = normalizeAnswer(input);
  return typed !== '' && accepted.some(answer => normalizeAnswer(answer) === typed);
};

/** A verb form can hold several variants: "was / were" accepts "was", "were" or the whole text. */
export const matchesVerbForm = (input: string, form: string): boolean =>
  matchesAnswer(input, [form, ...form.split('/')]);

/** What may be typed for "someone" in "give someone a chance". It may also be left out. */
const FILLERS = ['', 'somebody', 'me', 'you', 'him', 'her', 'it', 'us', 'them'];
/** The same for "someone's" in "pull someone's leg". */
const POSSESSIVE_FILLERS = ["somebody's", 'my', 'your', 'his', 'her', 'our', 'their'];

const fillPlaceholder = (answer: string): string[] => {
  if (answer.includes("someone's")) {
    return [answer, ...POSSESSIVE_FILLERS.map(filler => answer.replace("someone's", filler))];
  }
  // Only inside a phrase: "someone" is also a word of its own
  const placeholder = / (?:someone|something)\b/;
  if (!placeholder.test(answer)) return [answer];
  return [answer, ...FILLERS.map(filler => answer.replace(placeholder, filler && ` ${filler}`))];
};

/** Every answer that counts as correct for a word, whatever sentences are shown. */
export const acceptedAnswers = (word: Word): string[] =>
  [word.english, ...(word.alternatives ?? []), ...(word.british ?? [])].flatMap(fillPlaceholder);

/** The other accepted words, for example "restroom, toilet (Br)". Leaves out the word that was typed. */
export const describeOtherAnswers = (word: Word, typed: string): string =>
  [
    ...[word.english, ...(word.alternatives ?? [])].map(text => ({ text, label: text })),
    ...(word.british ?? []).map(text => ({ text, label: `${text} (Br)` })),
  ]
    .filter(({ text }) => !matchesAnswer(typed, [text]))
    .map(({ label }) => label)
    .join(', ');
