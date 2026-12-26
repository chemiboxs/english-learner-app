export type Mode = 'words' | 'phrases' | 'irregular' | 'mixups';

export interface Word {
  id: string;
  ukrainian: string;
  english: string;
  emoji?: string;
  alternatives?: string[];
  /** British variants of the word. They are accepted as answers and shown with a "(Br)" mark. */
  british?: string[];
  phrases?: string[];
}

export type VerbForm = 'base' | 'past' | 'participle';

export interface IrregularVerb {
  id: string;
  ukrainian: string;
  base: string;
  past: string;
  participle: string;
  speech?: Partial<Record<VerbForm, string>>;
  examples?: Partial<Record<VerbForm, string[]>>;
  speechExamples?: Partial<Record<VerbForm, string[]>>;
}

export interface MixUpWord {
  english: string;
  ukrainian: string;
  /** Every sentence has the word exactly once, and no other word of its group fits there. */
  phrases: string[];
  /** Text for the voice if it could read the single word wrongly: "to live", not "live" as in "live music". */
  speech?: string;
}

/** Words that are easy to confuse: "ship" and "sheep". They are learned together. */
export interface MixUp {
  id: string;
  /** How to tell them apart, in Ukrainian. */
  tip: string;
  /** What is read in the listening step: words that sound the same need a whole sentence. Missing if sound is no help. */
  listen?: 'word' | 'sentence';
  words: MixUpWord[];
}

/** A row of the word list windows. */
export interface ListEntry extends Word {
  /** Title of the dictionary the entry comes from, shown in the "All" lists. */
  source?: string;
  /** How to tell the words of a mix-up apart. */
  tip?: string;
}
