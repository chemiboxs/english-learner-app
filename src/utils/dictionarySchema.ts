import type { IrregularVerb, MixUp, Mode, Word } from '../types/vocabulary';

/** Used by the app when it loads the JSON files and by vite.config.ts, where any problem fails the build. */
export type ParsedDictionary =
  | { mode: 'words' | 'phrases'; items: Word[]; problems: string[] }
  | { mode: 'irregular'; items: IrregularVerb[]; problems: string[] }
  | { mode: 'mixups'; items: MixUp[]; problems: string[] };

export const getDictionaryMode = (name: string): Mode | null => {
  if (name.includes('.irreg')) return 'irregular';
  if (name.includes('.phrases')) return 'phrases';
  if (name.includes('vocabulary')) return 'words';
  if (name.includes('mix-ups')) return 'mixups';
  return null;
};

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isOptionalText = (value: unknown) => value === undefined || typeof value === 'string';
const isOptionalTextList = (value: unknown) => value === undefined || (Array.isArray(value) && value.every(isText));
const isOptionalPerForm = (value: unknown, check: (form: unknown) => boolean) =>
  value === undefined || (isFields(value) && ['base', 'past', 'participle'].every(form => check(value[form])));

const isWord = (item: unknown): item is Word =>
  isFields(item) &&
  isText(item.id) &&
  isText(item.ukrainian) &&
  isText(item.english) &&
  isOptionalText(item.emoji) &&
  isOptionalTextList(item.alternatives) &&
  isOptionalTextList(item.british) &&
  isOptionalTextList(item.phrases);

const isVerb = (item: unknown): item is IrregularVerb =>
  isFields(item) &&
  isText(item.id) &&
  isText(item.ukrainian) &&
  isText(item.base) &&
  isText(item.past) &&
  isText(item.participle) &&
  isOptionalPerForm(item.speech, isOptionalText) &&
  isOptionalPerForm(item.examples, isOptionalTextList) &&
  isOptionalPerForm(item.speechExamples, isOptionalTextList);

const isMixUp = (item: unknown): item is MixUp =>
  isFields(item) &&
  isText(item.id) &&
  isText(item.tip) &&
  (item.listen === undefined || item.listen === 'word' || item.listen === 'sentence') &&
  Array.isArray(item.words) &&
  item.words.length > 1 &&
  item.words.every(
    word =>
      isFields(word) &&
      isText(word.english) &&
      isText(word.ukrainian) &&
      isOptionalText(word.speech) &&
      Array.isArray(word.phrases) &&
      word.phrases.length > 1 &&
      word.phrases.every(isText)
  );

/** Keeps valid items with unique ids and describes everything it had to drop. */
const keepValid = <T extends { id: string }>(
  data: unknown,
  isValid: (item: unknown) => item is T,
  problems: string[],
): T[] => {
  if (!Array.isArray(data)) {
    problems.push('the file must contain a list');
    return [];
  }
  const ids = new Set<string>();
  return data.filter((item: unknown, index): item is T => {
    if (!isValid(item)) {
      problems.push(`entry ${index + 1} has a missing or invalid field: ${JSON.stringify(item)?.slice(0, 100)}`);
      return false;
    }
    if (ids.has(item.id)) {
      problems.push(`id "${item.id}" is used more than once`);
      return false;
    }
    ids.add(item.id);
    return true;
  });
};

/** Two entries with the same Ukrainian prompt must accept each other's answer, or a correct answer gets rejected. */
const findAmbiguousPrompts = (words: Word[], problems: string[]) => {
  const byPrompt = new Map<string, Word[]>();
  for (const word of words) {
    const prompt = word.ukrainian.trim().toLowerCase();
    byPrompt.set(prompt, [...(byPrompt.get(prompt) ?? []), word]);
  }
  for (const group of byPrompt.values()) {
    for (const word of group) {
      for (const other of group) {
        if (other.english !== word.english && !word.alternatives?.includes(other.english)) {
          problems.push(`"${word.ukrainian}" (id ${word.id}) must list "${other.english}" in its alternatives`);
        }
      }
    }
  }
};

export const parseDictionary = (name: string, data: unknown): ParsedDictionary | null => {
  const mode = getDictionaryMode(name);
  if (!mode) return null;
  const problems: string[] = [];
  if (mode === 'irregular') return { mode, items: keepValid(data, isVerb, problems), problems };
  if (mode === 'mixups') return { mode, items: keepValid(data, isMixUp, problems), problems };
  const items = keepValid(data, isWord, problems);
  findAmbiguousPrompts(items, problems);
  return { mode, items, problems };
};
