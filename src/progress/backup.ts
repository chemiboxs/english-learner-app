import { Dictionary, dictionaries } from '../dictionaries';
import { getDictionaryMode } from '../utils/dictionarySchema';
import { readStorage, writeStorage } from '../utils/storage';
import { DifficultWords, loadDifficult, mergeDifficult, parseDifficult } from './difficult';
import { Progress, loadProgress, mergeProgress, parseProgress, progressKey, saveProgress } from './progress';

/** Progress lives only in this browser. A backup file keeps it safe and takes it to another device. */
const APP = 'english-learner-app';
/** Raise it only if older versions of the app could not read the new files. */
const FORMAT = 1;
const LAST_SAVED_KEY = 'lastBackup';
const MAX_SIZE = 5_000_000;

export interface Backup {
  /** Missing if the file has no valid date. */
  savedAt?: Date;
  /** Progress by the name of the list, already sorted into the lists of this version. */
  progress: Map<string, Progress>;
  learned: number;
  skipped: number;
  /** Words for "Tricky words". Files from before it have none. */
  difficult: DifficultWords;
}

const hasMarks = ({ learned, skipped }: Progress): boolean => learned.length > 0 || skipped.length > 0;

const createBackup = (): string => {
  const saved = dictionaries.map(({ name }) => [name, loadProgress(name)] as const);
  return JSON.stringify({
    app: APP,
    format: FORMAT,
    savedAt: new Date().toISOString(),
    progress: Object.fromEntries(saved.filter(([, progress]) => hasMarks(progress))),
    difficult: loadDifficult(),
  });
};

/** "english-progress-2026-12-25.json" */
const getFileName = (): string => {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0'));
  return `english-progress-${date.join('-')}.json`;
};

const download = (file: File): void => {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/** Returns false if the learner has closed the share window without saving. */
export const saveBackup = async (): Promise<boolean> => {
  const file = new File([createBackup()], getFileName(), { type: 'application/json' });
  // An app on the iPhone home screen cannot download files, but it can share them: "Save to Files"
  const canShare = window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
  if (canShare) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      download(file);
    }
  } else {
    download(file);
  }
  writeStorage(LAST_SAVED_KEY, new Date().toISOString());
  return true;
};

const toDate = (value: unknown): Date | undefined => {
  const date = new Date(typeof value === 'string' ? value : NaN);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export const getLastSaved = (): Date | undefined => toDate(readStorage(LAST_SAVED_KEY));

/** A word may have moved to another list since the file was saved. Ids are unique only among lists of one kind. */
const findList = (name: string, id: string): Dictionary | undefined => {
  const mode = getDictionaryMode(name);
  const lists = dictionaries.filter(dictionary => dictionary.mode === mode && dictionary.ids.includes(id));
  return lists.find(dictionary => dictionary.name === name) ?? lists[0];
};

/** Throws an error with a message for the learner if the file is no backup. */
export const readBackup = async (file: File): Promise<Backup> => {
  const wrongFile = new Error('This is not a progress file of this app.');
  if (file.size > MAX_SIZE) throw wrongFile;
  let data: { app?: unknown; format?: unknown; savedAt?: unknown; progress?: unknown; difficult?: unknown } | null;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw wrongFile;
  }
  if (data?.app !== APP || !data.progress || typeof data.progress !== 'object') throw wrongFile;
  if (typeof data.format !== 'number' || data.format > FORMAT) {
    throw new Error('This file is from a newer version of the app. Reload the app and try again.');
  }

  const progress = new Map<string, Progress>();
  for (const [name, value] of Object.entries(data.progress)) {
    const saved = parseProgress(value);
    const add = (id: string, field: 'learned' | 'skipped') => {
      const list = findList(name, id);
      if (!list) return;
      const own = progress.get(list.name) ?? { learned: [], skipped: [], repeatSkipped: false, reviews: {} };
      own[field].push(id);
      if (field === 'learned' && saved.reviews[id]) own.reviews[id] = saved.reviews[id];
      if (list.name === name) own.repeatSkipped = saved.repeatSkipped;
      progress.set(list.name, own);
    };
    saved.learned.forEach(id => add(id, 'learned'));
    saved.skipped.forEach(id => add(id, 'skipped'));
  }
  const count = (field: 'learned' | 'skipped') =>
    [...progress.values()].reduce((total, list) => total + list[field].length, 0);
  const backup = {
    savedAt: toDate(data.savedAt),
    progress,
    learned: count('learned'),
    skipped: count('skipped'),
    difficult: parseDifficult(data.difficult),
  };
  if (backup.learned + backup.skipped === 0) throw new Error('There is no progress in this file.');
  return backup;
};

/** Adds the progress of the file to the progress on this device. Nothing that is learned here is lost. */
export const restoreBackup = ({ progress, difficult }: Backup): void => {
  mergeDifficult(difficult);
  for (const [name, saved] of progress) {
    const isNew = readStorage(progressKey(name)) === null;
    saveProgress(name, isNew ? parseProgress(saved) : mergeProgress(loadProgress(name), saved));
  }
};
