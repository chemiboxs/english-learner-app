import { Dictionary } from '../dictionaries';
import { readStorage, writeStorage } from '../utils/storage';
import { loadProgress, saveProgress } from './progress';

/**
 * Marks are stored per list, so they have to follow an entry that moves to another list. Each move runs once.
 * Marks of removed entries are dropped. The old records are only read, never deleted.
 */
const MOVES: { doneKey: string; from: string[]; isTarget: (dictionary: Dictionary) => boolean }[] = [
  {
    // 2026-12-25: phrases and verbs were sorted into new lists
    doneKey: 'phraseMarksMoved',
    from: [
      'collocations 1.phrases',
      'idioms.phrases',
      'phrasal verbs.phrases',
      'verbs.irreg.1',
      'verbs.irreg.2',
      'verbs.irreg.3',
      'verbs.irreg.4',
    ],
    isTarget: ({ mode }) => mode !== 'words',
  },
  {
    // 2026-12-25: camera, player, energy and battery moved to the new vocabularies 24 and 25
    doneKey: 'wordMarksMoved',
    from: ['vocabulary 12', 'vocabulary 14', 'vocabulary 15', 'vocabulary 16'],
    isTarget: ({ name }) => name === 'vocabulary 24' || name === 'vocabulary 25',
  },
];

export const moveSortedMarks = (dictionaries: Dictionary[]): void => {
  for (const { doneKey, from, isTarget } of MOVES) {
    if (readStorage(doneKey)) continue;

    const old = from.map(loadProgress);
    for (const { name, ids: listIds } of dictionaries.filter(isTarget)) {
      const known = new Set(listIds);
      const own = loadProgress(name);
      const sources = [...old, own];
      const learned = sources.flatMap(progress => progress.learned).filter(id => known.has(id));
      const skipped = sources.flatMap(progress => progress.skipped).filter(id => known.has(id));
      const marks = [learned, skipped, own.learned, own.skipped];
      if (marks.every(ids => ids.length === 0)) continue;
      // Repeated and unknown ids are cleaned up when the progress is loaded again
      saveProgress(name, { ...own, learned, skipped, reviews: Object.assign({}, ...sources.map(p => p.reviews)) });
    }
    writeStorage(doneKey, '1');
  }
};
