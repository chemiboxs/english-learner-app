import type { GapSentence, SentencePart } from './gap';

export interface WordMeaning {
  /** The word as it stands in the sentence, in lower case: "struck". */
  word: string;
  /** Its basic form if it is another word: "strike". */
  base?: string;
  ukrainian?: string;
}

export interface PhraseMeaning {
  english: string;
  ukrainian: string;
  phrases?: string[];
}

export interface Glossary {
  /** Meanings of the words in the sentences that no list teaches, or that the lists explain in one sense only. */
  words: Record<string, string>;
  /** Forms that no rule finds: "struck" -> "strike". */
  forms: Record<string, string>;
  /** Phrases that often stand together by chance, as in "come in handy". They are shown only in their own sentences. */
  ownSentencesOnly: string[];
}

export interface LookupSource {
  glossary: Glossary;
  /** Everything the lists teach. The first ones win. */
  taught: PhraseMeaning[];
  /** Forms of irregular verbs: "broke" -> "break". */
  irregular: Map<string, string>;
  findGap: (phrase: string, answer: string) => GapSentence | null;
}

/** What may stand inside a phrase: "pick it up", "brush your teeth". Other words mean that it is probably no phrase. */
const BETWEEN = new Set(
  'a an the me you him her it us them this that my your his its our their some any'.split(' ')
);

const WORD = /\p{L}+(?:['’-]\p{L}+)*/gu;

/** Splits a sentence into words that can be looked up and the text between them. */
export const splitWords = (text: string): { text: string; start: number; isWord: boolean }[] => {
  const pieces: { text: string; start: number; isWord: boolean }[] = [];
  let position = 0;
  for (const match of text.matchAll(WORD)) {
    if (match.index > position) pieces.push({ text: text.slice(position, match.index), start: position, isWord: false });
    pieces.push({ text: match[0], start: match.index, isWord: true });
    position = match.index + match[0].length;
  }
  if (position < text.length) pieces.push({ text: text.slice(position), start: position, isWord: false });
  return pieces;
};

/** Endings and what stands in their place in the basic form. Careful order: "hoped" is "hope", not "hop". */
const ENDINGS: [ending: string, instead: string][] = [
  ["'s", ''],
  ["'", ''],
  ['s', ''],
  ['es', ''],
  ['ies', 'y'],
  ['ves', 'f'],
  ['ves', 'fe'],
  ['d', ''],
  ['ed', ''],
  ['ied', 'y'],
  ['ing', 'e'],
  ['ing', ''],
  ['ying', 'ie'],
  ['r', ''],
  ['er', ''],
  ['ier', 'y'],
  ['st', ''],
  ['est', ''],
  ['iest', 'y'],
  ['ly', ''],
  ['ily', 'y'],
];

/** "running" -> "runn", "run" */
const possibleBases = (word: string): string[] =>
  ENDINGS.flatMap(([ending, instead]) => {
    if (!word.endsWith(ending) || word.length < ending.length + 2) return [];
    const base = word.slice(0, -ending.length) + instead;
    return instead === '' && /([^aeiou])\1$/.test(base) ? [base, base.slice(0, -1)] : [base];
  });

export const createLookup = ({ glossary, taught, irregular, findGap }: LookupSource) => {
  const meanings = new Map<string, string>();
  const phrases: PhraseMeaning[] = [];
  for (const entry of taught) {
    const english = entry.english.toLowerCase();
    if (/\s/.test(english)) phrases.push(entry);
    else if (!meanings.has(english)) meanings.set(english, entry.ukrainian);
  }
  for (const [word, ukrainian] of Object.entries(glossary.words)) meanings.set(word.toLowerCase(), ukrainian);
  const forms = new Map(Object.entries(glossary.forms));
  // The longest phrase says the most: "look forward to" before "look at"
  phrases.sort((a, b) => b.english.length - a.english.length);

  const findWord = (text: string): WordMeaning => {
    const word = text.toLowerCase().replace(/’/g, "'");
    const known = irregular.get(word) ?? forms.get(word);
    const own = meanings.get(word);
    if (own) return { word, ukrainian: own, base: known === word ? undefined : known };
    const bases = [...(known ? [known] : []), ...possibleBases(word)];
    const base = bases.find(candidate => meanings.has(candidate));
    return base ? { word, base, ukrainian: meanings.get(base) } : { word };
  };

  const ownSentencesOnly = new Set(glossary.ownSentencesOnly);

  const isTogether = (parts: SentencePart[]): boolean => {
    const last = parts.map(({ isGap }) => isGap).lastIndexOf(true);
    const first = parts.findIndex(({ isGap }) => isGap);
    return parts
      .slice(first, last)
      .every(({ text, isGap }) => isGap || /^[\s\p{L}]*$/u.test(text) && splitWords(text).every(word => !word.isWord || BETWEEN.has(word.text)));
  };

  /**
   * The taught phrase that the word at `position` belongs to: "up" in "Don't give up!" is a part of "give up".
   * `canShow` keeps an answer secret while it is still left out of the sentence.
   */
  const findPhrase = (
    sentence: string,
    position: number,
    canShow: (start: number, end: number) => boolean = () => true
  ): PhraseMeaning | undefined =>
    phrases.find(({ english, phrases: own }) => {
      const parts = findGap(sentence, english)?.parts ?? [];
      if (!own?.includes(sentence) && (ownSentencesOnly.has(english) || !isTogether(parts))) return false;
      let start = 0;
      const places = parts.flatMap(({ text, isGap }) => {
        const place = { start, end: start + text.length };
        start = place.end;
        return isGap ? [place] : [];
      });
      return (
        places.some(place => place.start <= position && position < place.end) &&
        places.every(place => canShow(place.start, place.end))
      );
    });

  return { findWord, findPhrase };
};
