import React from 'react';
import { SentenceMode } from '../settings';
import { SentencePart } from '../utils/gap';
import { LookupWords } from './LookupWords';

interface SentenceTextProps {
  parts: SentencePart[];
  mode: SentenceMode;
  /** "hidden" until the learner answers, then "correct" or "shown". */
  answer: 'hidden' | 'correct' | 'shown';
}

export const SentenceText: React.FC<SentenceTextProps> = ({ parts, mode, answer }) => {
  if (mode === 'listen' && answer === 'hidden') return <span className="text-muted">Listen to the sentence</span>;
  const isGap = mode === 'gap' && answer === 'hidden';
  const sentence = parts.map(({ text }) => text).join('');
  const places = parts.map((part, index) => {
    const start = parts.slice(0, index).reduce((length, { text }) => length + text.length, 0);
    return { start, end: start + part.text.length, isSecret: isGap && part.isGap };
  });
  const canShow = (start: number, end: number) =>
    !places.some(place => place.isSecret && place.start < end && start < place.end);

  return (
    <>
      {parts.map((part, index) =>
        part.isGap ? (
          <span
            key={index}
            className={`inline-block min-w-[4em] border-b-2 text-center font-bold leading-tight ${
              answer === 'correct' ? 'border-ok-ink text-ok-ink' : 'border-edge'
            }`}
          >
            {isGap ? (
              <>
                &nbsp;<span className="sr-only">blank</span>
              </>
            ) : (
              <LookupWords text={part.text} sentence={sentence} offset={places[index].start} canShow={canShow} />
            )}
          </span>
        ) : (
          <LookupWords
            key={index}
            text={part.text}
            sentence={sentence}
            offset={places[index].start}
            canShow={canShow}
          />
        )
      )}
    </>
  );
};
