import { useState } from 'react';
import { readStorage, writeStorage } from './utils/storage';

/** The first theme is the default. Colors are in src/index.css; index.html applies the saved theme before drawing. */
export const THEMES = [
  { value: 'sage', label: 'Sage', page: '#e3e9e6' },
  { value: 'lavender', label: 'Lavender', page: '#e6e4ed' },
  { value: 'dark', label: 'Dark', page: '#1b2120' },
] as const;
export type Theme = (typeof THEMES)[number]['value'];

export const SENTENCE_MODES = [
  { value: 'gap', label: 'With a gap', help: 'The answer is left out until you type it.' },
  { value: 'full', label: 'Full', help: 'The whole sentence is shown, with the answer in it.' },
  { value: 'listen', label: 'Listen only', help: 'Only the sound, until you answer.' },
] as const;
export type SentenceMode = (typeof SENTENCE_MODES)[number]['value'];

const load = <T extends string>(key: string, options: readonly { value: T }[]): T => {
  const saved = readStorage(key);
  return (options.find(option => option.value === saved) ?? options[0]).value;
};

export const loadTheme = (): Theme => load<Theme>('theme', THEMES);

export const applyTheme = (theme: Theme): void => {
  document.documentElement.dataset.theme = theme;
  const page = THEMES.find(({ value }) => value === theme)?.page ?? THEMES[0].page;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', page);
};

/** Settings that are the same for every dictionary. */
export const useSettings = () => {
  const [theme, setTheme] = useState(loadTheme);
  const [sentenceMode, setSentenceMode] = useState(() => load<SentenceMode>('sentences', SENTENCE_MODES));

  return {
    theme,
    sentenceMode,
    setTheme: (value: Theme) => {
      setTheme(value);
      applyTheme(value);
      writeStorage('theme', value);
    },
    setSentenceMode: (value: SentenceMode) => {
      setSentenceMode(value);
      writeStorage('sentences', value);
    },
  };
};

export type Settings = ReturnType<typeof useSettings>;
