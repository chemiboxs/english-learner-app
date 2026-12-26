import { dictionaries, getAllListEntries, getListEntries } from './dictionaries';
import { findWord } from './lookup';
import type { EntryKey } from './progress/history';
import { ListEntry, Mode } from './types/vocabulary';
import { splitWords } from './utils/lookup';

export interface AnyEntry {
  /** Missing for a word that only stands in the sentences: it is not practiced. */
  key?: EntryKey;
  entry: ListEntry;
}

const MODES: Mode[] = ['words', 'phrases', 'irregular', 'mixups'];
/** A frequent word like "the" stands in thousands of sentences. */
const MAX_SENTENCES = 3;

const collect = (): AnyEntry[] => {
  const taught = MODES.flatMap(mode =>
    getAllListEntries(mode).map((entry): AnyEntry => ({ key: `${mode}:${entry.id}`, entry }))
  );
  const known = new Set(taught.map(({ entry }) => entry.english.toLowerCase()));
  const sentences = new Map<string, string[]>();
  for (const phrase of new Set(dictionaries.flatMap(getListEntries).flatMap(({ phrases = [] }) => phrases))) {
    for (const { text, isWord } of splitWords(phrase)) {
      const word = text.toLowerCase().replace(/’/g, "'");
      if (!isWord || known.has(word)) continue;
      const own = sentences.get(word) ?? [];
      if (own.length < MAX_SENTENCES && !own.includes(phrase)) own.push(phrase);
      sentences.set(word, own);
    }
  }
  const others = [...sentences].map(([word, phrases]): AnyEntry => {
    const { base, ukrainian = '' } = findWord(word);
    return {
      entry: {
        id: `sentence ${word}`,
        english: word,
        ukrainian: base && ukrainian ? `${ukrainian} (${base})` : ukrainian,
        phrases,
        source: 'example sentences',
      },
    };
  });
  return [...taught, ...others].sort((a, b) => a.entry.english.localeCompare(b.entry.english, 'en'));
};

let all: AnyEntry[] | undefined;

/** Everything that can be heard in the app: all lists, and every other word of their sentences. */
export const getAllWords = (): AnyEntry[] => (all ??= collect());

/** 0 for the word itself, 1 for a whole word in the entry, 2 for a beginning, 3 for any other place. */
const rank = ({ entry }: AnyEntry, query: string): number => {
  const names = [entry.english.toLowerCase(), entry.ukrainian.toLowerCase()];
  if (names.includes(query)) return 0;
  if (names.some(name => name.split(/[^\p{L}'’-]+/u).includes(query))) return 1;
  return names.some(name => name.startsWith(query)) ? 2 : 3;
};

export const searchAllWords = (search: string): AnyEntry[] => {
  // "keep, kept, kept" finds "keep / kept / kept"
  const query = search.toLowerCase().replace(/’/g, "'").replace(/\s*[,/]\s*/g, ' / ').trim();
  if (query === '') return getAllWords();
  return getAllWords()
    .filter(({ entry }) => entry.english.toLowerCase().includes(query) || entry.ukrainian.toLowerCase().includes(query))
    .map(item => ({ item, place: rank(item, query) }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
};
