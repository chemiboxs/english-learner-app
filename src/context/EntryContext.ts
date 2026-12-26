import { createContext } from 'react';
import type { EntryKey } from '../progress/history';

/** The word, phrase, verb or mix-up on the screen. Its speaker buttons count listening for it. */
export const EntryContext = createContext<EntryKey | undefined>(undefined);
