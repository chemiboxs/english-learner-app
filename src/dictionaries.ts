import { IrregularVerb, ListEntry, MixUp, Mode, Word } from './types/vocabulary';
import { STAGES } from './topics';
import { parseDictionary } from './utils/dictionarySchema';

interface DictionaryInfo {
  name: string;
  /** Short name: "vocabulary 1", "idioms 3", "verbs 2". */
  label: string;
  /** Name shown to the learner: "Family, numbers, colors", "Funny pictures". */
  title: string;
  /** Its number among the lists of the same kind. Missing if the list has no topic in topics.ts. */
  number?: number;
  ids: string[];
}

export type Dictionary = DictionaryInfo &
  ({ mode: 'words' | 'phrases'; items: Word[] } | { mode: 'irregular'; items: IrregularVerb[] } | { mode: 'mixups'; items: MixUp[] });

/** "idioms 3.phrases" -> "idioms 3", "verbs.irreg.2" -> "verbs 2" */
const getLabel = (name: string): string =>
  name.replace(/\.phrases$/, '').replace(/\.irreg(?:\.(\d+))?$/, (_, n) => (n ? ` ${n}` : ''));

const getTitle = (label: string): { title: string; number?: number } => {
  const [, kind, digits] = /^(.*) (\d+)$/.exec(label) ?? [];
  const number = Number(digits);
  const topic = STAGES.find(stage => stage.label === kind && number in stage.topics)?.topics[number];
  return topic ? { title: topic, number } : { title: label[0].toUpperCase() + label.slice(1) };
};

/** "1. Family, numbers, colors" */
export const getFullTitle = ({ number, title }: Dictionary): string => (number ? `${number}. ${title}` : title);

const files = import.meta.glob<unknown>('./data/*.json', { eager: true, import: 'default' });

export const dictionaries: Dictionary[] = Object.entries(files)
  .flatMap(([path, data]): Dictionary[] => {
    const name = path.replace(/^.*\//, '').replace(/\.json$/, '');
    const parsed = parseDictionary(name, data);
    if (!parsed) return [];
    if (parsed.problems.length > 0) console.error(`Problems in ${name}.json:`, parsed.problems);
    if (parsed.items.length === 0) return [];
    const label = getLabel(name);
    const info = { name, label, ...getTitle(label), ids: parsed.items.map(item => item.id) };
    if (parsed.mode === 'irregular') return [{ ...info, mode: parsed.mode, items: parsed.items }];
    if (parsed.mode === 'mixups') return [{ ...info, mode: parsed.mode, items: parsed.items }];
    return [{ ...info, mode: parsed.mode, items: parsed.items }];
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

export const getDictionaries = (mode: Mode): Dictionary[] => dictionaries.filter(d => d.mode === mode);

export const getListEntries = (dictionary: Dictionary): ListEntry[] => {
  if (dictionary.mode === 'irregular') {
    return dictionary.items.map(verb => ({
      id: verb.id,
      ukrainian: verb.ukrainian,
      english: `${verb.base} / ${verb.past} / ${verb.participle}`,
      phrases: [...(verb.examples?.base ?? []), ...(verb.examples?.past ?? []), ...(verb.examples?.participle ?? [])],
    }));
  }
  if (dictionary.mode === 'mixups') {
    return dictionary.items.map(({ id, tip, words }) => ({
      id,
      tip,
      ukrainian: words.map(word => word.ukrainian).join(' / '),
      english: words.map(word => word.english).join(' / '),
      phrases: words.flatMap(word => word.phrases.slice(0, 2)),
    }));
  }
  return dictionary.items;
};

/** Dictionaries of a mode in the groups of topics.ts. Those without a topic come last. */
export const getGroups = (mode: Mode): { name: string; dictionaries: Dictionary[] }[] => {
  const list = getDictionaries(mode);
  const groups = STAGES.filter(stage => stage.mode === mode).map(({ name, label, topics }) => ({
    name,
    dictionaries: list.filter(d => d.number !== undefined && d.number in topics && d.label === `${label} ${d.number}`),
  }));
  const others = list.filter(({ number }) => number === undefined);
  return [...groups, { name: 'More', dictionaries: others }].filter(
    group => group.dictionaries.length > 0
  );
};

/** Every entry of a mode with its source. An id that occurs in several dictionaries is listed once. */
export const getAllListEntries = (mode: Mode): ListEntry[] => {
  const entries = new Map<string, ListEntry>();
  for (const dictionary of getDictionaries(mode)) {
    for (const entry of getListEntries(dictionary)) {
      if (!entries.has(entry.id)) entries.set(entry.id, { ...entry, source: getFullTitle(dictionary) });
    }
  }
  return [...entries.values()];
};
