import { dictionaries } from './dictionaries';
import { IrregularVerb, VerbForm, Word } from './types/vocabulary';
import { GapSentence, createGapFinder } from './utils/gap';
import { selectRandomPhrases } from './utils/phraseSelector';

const splitVariants = (form: string): string[] => form.split('/').map(variant => variant.trim().toLowerCase());

export const findGap = createGapFinder(
  dictionaries.flatMap(dictionary =>
    dictionary.mode === 'irregular'
      ? dictionary.items.map(verb => [verb.base, verb.past, verb.participle].flatMap(splitVariants))
      : []
  )
);

/** Random example sentences. Those with the answer itself come first, other forms of it only fill up the rest. */
export const pickSentences = (word: Word, count = 2): GapSentence[] => {
  const found = (word.phrases ?? []).flatMap(phrase => findGap(phrase, word.english) ?? []);
  const exact = selectRandomPhrases(found.filter(sentence => sentence.isExact), count);
  const others = selectRandomPhrases(found.filter(sentence => !sentence.isExact), count - exact.length);
  return [...exact, ...others];
};

export interface VerbSentence extends GapSentence {
  /** Text for the voice: "read" in the past is written as "red", or it would be read wrongly. */
  speech: string;
}

export const pickVerbSentence = (verb: IrregularVerb, form: VerbForm): VerbSentence | undefined => {
  const found = (verb.examples?.[form] ?? []).flatMap((phrase, index) => {
    const gaps = splitVariants(verb[form]).flatMap(variant => findGap(phrase, variant) ?? []);
    const gap = gaps.find(({ isExact }) => isExact) ?? gaps[0];
    return gap ? [{ ...gap, speech: verb.speechExamples?.[form]?.[index] ?? phrase }] : [];
  });
  const exact = found.filter(({ isExact }) => isExact);
  return selectRandomPhrases(exact.length > 0 ? exact : found, 1)[0];
};
