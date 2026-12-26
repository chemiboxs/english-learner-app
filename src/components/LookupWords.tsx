import React from 'react';
import { useLookup } from '../context/LookupProvider';
import { splitWords } from '../utils/lookup';

interface LookupWordsProps {
  /** The text to show: the whole sentence or a piece of it. */
  text: string;
  sentence?: string;
  /** Where `text` begins in the sentence. */
  offset?: number;
  canShow?: (start: number, end: number) => boolean;
}

const showAll = () => true;

/** Text in which every word can be tapped to see its meaning. */
export const LookupWords: React.FC<LookupWordsProps> = ({ text, sentence = text, offset = 0, canShow = showAll }) => {
  const { target, toggle } = useLookup();

  return (
    <>
      {splitWords(text).map(piece => {
        if (!piece.isWord) return piece.text;
        const start = offset + piece.start;
        const isOpen = target?.sentence === sentence && target.start === start;
        return (
          <span
            key={start}
            data-lookup-word
            onMouseDown={e => e.preventDefault()}
            onClick={e =>
              toggle({ sentence, start, word: piece.text, place: e.currentTarget.getBoundingClientRect(), canShow })
            }
            className={`cursor-pointer rounded decoration-accent decoration-dotted decoration-2 underline-offset-4 hover:underline ${
              isOpen ? 'bg-accent/20' : ''
            }`}
          >
            {piece.text}
          </span>
        );
      })}
    </>
  );
};

/** Tells about the tapping until the learner has tried it once. */
export const LookupHint: React.FC = () => {
  const { isHintShown, hideHint } = useLookup();
  if (!isHintShown) return null;
  return (
    <p className="mt-4 flex items-center justify-between gap-2 text-[16px] leading-snug text-muted short:hidden">
      <span>Tap any word in a sentence to see what it means.</span>
      <button type="button" onMouseDown={e => e.preventDefault()} onClick={hideHint} className="text-button">
        OK
      </button>
    </p>
  );
};
