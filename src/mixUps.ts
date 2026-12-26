import { findGap } from './sentences';
import { MixUp, MixUpWord } from './types/vocabulary';
import { SentencePart } from './utils/gap';

export type QuestionStep = 'choose' | 'listen' | 'write';

export interface Question {
  step: QuestionStep;
  word: MixUpWord;
  phrase: string;
  parts: SentencePart[];
}

/** With one question per word the last answer would be clear without reading, so there is at least one more. */
const MIN_TAPS = 3;

const shuffle = <T>(items: T[]): T[] =>
  items
    .map(item => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);

/** Gives the sentences of a group one by one, so that they repeat as late as possible. */
export const createQuestions = (group: MixUp) => {
  const unused = new Map<MixUpWord, string[]>();

  const create = (step: QuestionStep, word: MixUpWord): Question => {
    const [phrase, ...rest] = unused.get(word) ?? [];
    // The first sentence is already known from the "Meet" step
    if (!phrase) unused.set(word, shuffle(word.phrases.slice(1)));
    if (!phrase) return create(step, word);
    unused.set(word, rest);
    return { step, word, phrase, parts: findGap(phrase, word.english)?.parts ?? [{ text: phrase, isGap: false }] };
  };

  /** Every word at least once, in random order. */
  const createTaps = (step: QuestionStep): Question[] => {
    const words = [...group.words];
    while (words.length < MIN_TAPS) words.push(shuffle(group.words)[0]);
    return shuffle(words).map(word => create(step, word));
  };

  const write = () => shuffle(group.words).map(word => create('write', word));

  return {
    create,
    /** The whole way: easy taps first, typing last. */
    forLearning: (canListen: boolean): Question[] => [
      ...createTaps('choose'),
      ...(canListen && group.listen ? createTaps('listen') : []),
      ...write(),
    ],
    /** A short check of a group that is already learned. */
    forReview: (canListen: boolean): Question[] => [
      ...(canListen && group.listen ? [create('listen', shuffle(group.words)[0])] : []),
      ...write(),
    ],
  };
};

/** The longest common subsequence: "ship" and "sheep" share "shp". */
const findCommon = (a: string, b: string): string => {
  const table = Array.from({ length: a.length + 1 }, () => new Array<string>(b.length + 1).fill(''));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const [up, left] = [table[i - 1][j], table[i][j - 1]];
      table[i][j] = a[i - 1] === b[j - 1] ? table[i - 1][j - 1] + a[i - 1] : up.length >= left.length ? up : left;
    }
  }
  return table[a.length][b.length];
};

/**
 * Marks the letters that differ from the other words of the group: sh[i]p, sh[ee]p.
 * Nothing is marked in words that do not look alike, such as "say" and "tell".
 */
export const markDifferences = (word: string, group: string[]): { letter: string; isDifferent: boolean }[] => {
  const words = group.map(other => other.toLowerCase());
  const common = words.reduce(findCommon);
  const isAlike = common.length > 2 || common.length * 2 > Math.min(...words.map(({ length }) => length));
  let position = 0;
  return [...word].map(letter => {
    const isCommon = letter.toLowerCase() === common[position];
    if (isCommon) position++;
    return { letter, isDifferent: isAlike && !isCommon };
  });
};
