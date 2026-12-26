import { Dictionary } from '../dictionaries';
import { readStorage, writeStorage } from '../utils/storage';
import { loadProgress, markLearned, markSkipped, saveProgress } from './progress';

/**
 * Before December 2026 progress was stored under a key made of all word ids, so every added word started a new,
 * empty record and left the old one behind. This merges all of those records into the new format once.
 * The old records are only read, never deleted.
 */
const MIGRATED_KEY = 'legacyMigrated';

const FORMATS = [
  { irregular: false, data: 'vocabulary_data_', prefs: 'vocabulary_ui_prefs_', learned: 'learnedWords', skipped: 'skippedWords', repeat: 'useSkippedWordsMode' },
  { irregular: true, data: 'irrverb_data_', prefs: 'irrverb_ui_', learned: 'learnedVerbs', skipped: 'skippedVerbs', repeat: 'useSkippedVerbsMode' },
];

const readJson = (key: string): Record<string, unknown> => {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
};

export const migrateLegacyStorage = (dictionaries: Dictionary[]): void => {
  if (readStorage(MIGRATED_KEY)) return;

  let legacyKeys: string[];
  try {
    legacyKeys = Object.keys(localStorage);
  } catch {
    return; // storage is blocked, so there is nothing to migrate
  }

  // Ids were reused over time, so an old entry counts only if its English or Ukrainian text also still matches
  const owners = new Map<string, string>();
  for (const dictionary of dictionaries) {
    if (dictionary.mode === 'mixups') continue; // did not exist then
    const kind = dictionary.mode === 'irregular';
    for (const item of dictionary.items) {
      const english = 'base' in item ? item.base : item.english;
      owners.set(`${kind}|${item.id}|en|${english}`, dictionary.name);
      owners.set(`${kind}|${item.id}|uk|${item.ukrainian}`, dictionary.name);
    }
  }

  for (const format of FORMATS) {
    const dataKeys = legacyKeys.filter(key => key.startsWith(format.data));
    // Skipped first: a word that was learned in any record ends up learned
    for (const [field, mark] of [[format.skipped, markSkipped], [format.learned, markLearned]] as const) {
      for (const key of dataKeys) {
        const entries = readJson(key)[field];
        if (!Array.isArray(entries)) continue;
        for (const entry of entries) {
          const english = entry?.english ?? entry?.base;
          const owner =
            owners.get(`${format.irregular}|${entry?.id}|en|${english}`) ??
            owners.get(`${format.irregular}|${entry?.id}|uk|${entry?.ukrainian}`);
          if (owner) saveProgress(owner, mark(loadProgress(owner), entry.id));
        }
      }
    }

    for (const dictionary of dictionaries) {
      if ((dictionary.mode === 'irregular') !== format.irregular) continue;
      const idSet = [...dictionary.ids].sort().join('|');
      const key = legacyKeys.find(
        k => k.startsWith(format.prefs) && [...new Set(k.slice(format.prefs.length).split('|'))].join('|') === idSet
      );
      if (!key) continue;
      const prefs = readJson(key);
      saveProgress(dictionary.name, {
        ...loadProgress(dictionary.name),
        repeatSkipped: prefs[format.repeat] === true,
      });
    }
  }

  const settings = [
    'mode',
    'selectedDictionary_words',
    'selectedDictionary_phrases',
    'selectedDictionary_irregular',
    'speech.selectedVoiceURI',
    'speech.seriousOnly',
  ];
  for (const key of settings) {
    const value = legacyKeys.includes(key) ? localStorage.getItem(key) : null;
    if (value !== null) writeStorage(key, value);
  }

  writeStorage(MIGRATED_KEY, '1');
};
