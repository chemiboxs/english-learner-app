import { useState } from 'react';
import { Dictionary, getGroups } from '../dictionaries';
import { Mode } from '../types/vocabulary';
import { readStorage, writeStorage } from '../utils/storage';

const selectedKey = (mode: Mode) => `selectedDictionary_${mode}`;

const loadMode = (): Mode => {
  const saved = readStorage('mode');
  return saved === 'phrases' || saved === 'irregular' || saved === 'mixups' ? saved : 'words';
};

/** The selected mode and dictionary. Each mode remembers its own dictionary. */
export const useDictionaries = () => {
  const [mode, setMode] = useState(loadMode);
  const [selected, setSelected] = useState(() => readStorage(selectedKey(mode)));

  // In the order of the menu, so that "next" is the list below
  const list = getGroups(mode).flatMap(group => group.dictionaries);
  const index = Math.max(0, list.findIndex(d => d.name === selected));

  const select = (newMode: Mode, name: string) => {
    setMode(newMode);
    setSelected(name);
    writeStorage('mode', newMode);
    writeStorage(selectedKey(newMode), name);
  };

  return {
    mode,
    list,
    /** Undefined only if a mode has no valid dictionary files. */
    dictionary: list.find((_, i) => i === index),
    previous: list[index - 1] as Dictionary | undefined,
    next: list[index + 1] as Dictionary | undefined,
    select,
  };
};
