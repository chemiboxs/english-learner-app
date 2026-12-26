import React from 'react';
import { useFitText } from '../hooks/useFitText';
import { SentenceMode } from '../settings';
import { Word } from '../types/vocabulary';
import { GapSentence } from '../utils/gap';
import { SentenceText } from './SentenceText';
import { SpeakButton } from './SpeakButton';

interface WordCardProps {
  word: Word;
  sentences: GapSentence[];
  sentenceMode: SentenceMode;
  answer: 'hidden' | 'correct' | 'shown';
}

export const WordCard: React.FC<WordCardProps> = ({ word, sentences, sentenceMode, answer }) => {
  // One height for every word, so the input and buttons below never move
  const boxRef = useFitText<HTMLDivElement>(`${word.id} ${sentenceMode} ${answer}`);

  return (
    // The side padding leaves room for the round background of the speaker buttons, which would be cut off
    <div
      ref={boxRef}
      className="-mx-4 mt-4 h-[252px] overflow-y-auto overflow-x-hidden px-4 md:mt-5 md:h-[236px] short:mt-1.5 short:h-[210px]"
    >
      <h1
        lang="uk"
        className="break-words text-[calc(34px*var(--fit))] font-bold leading-[1.15] md:text-[calc(44px*var(--fit))]"
      >
        {word.ukrainian}
      </h1>
      <ul className="mt-4 flex flex-col gap-2.5 text-[calc(20px*var(--fit))] leading-normal md:mt-5 md:text-[calc(24px*var(--fit))] short:mt-2 short:gap-1.5">
        {sentences.map((sentence, index) => (
          <li key={sentence.phrase} className="flex items-start gap-2.5">
            <SpeakButton
              text={sentence.phrase}
              label={`Listen to sentence ${index + 1}`}
              className="-mb-2 -ml-2.5 -mt-[7px] md:-mt-1"
            />
            <p className="min-w-0 [text-wrap:pretty]">
              <SentenceText parts={sentence.parts} mode={sentenceMode} answer={answer} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
};
