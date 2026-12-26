import React from 'react';
import { Dictionary } from '../dictionaries';
import { Practice } from '../progress/usePractice';
import { Button } from './Button';
import { PracticeFrame } from './PracticeFrame';

interface PracticeScreenProps {
  dictionary: Dictionary;
  practice: Practice;
  /** Plural name of the items: "words", "phrases" or "verbs". */
  noun: string;
  /** The dictionary after this one, offered when this one is finished. */
  next?: Dictionary;
  onOpenNext: () => void;
  children: React.ReactNode;
}

/** Frame shared by all practice modes: the counters, and what to do next when a dictionary is finished. */
export const PracticeScreen: React.FC<PracticeScreenProps> = ({
  dictionary,
  practice,
  noun,
  next,
  onOpenNext,
  children,
}) => {
  const total = dictionary.ids.length;
  const learned = practice.learnedIds.length;
  const skipped = practice.skippedIds.length;

  return (
    <PracticeFrame isWide={dictionary.mode === 'irregular'}>
      {practice.isCompleted ? (
        <>
          <h1 className="text-[34px] font-bold leading-[1.15] md:text-[44px]">
            {skipped > 0 ? `${learned} of ${total} ${noun} learned` : `All ${total} ${noun} learned`}
          </h1>
          <p className="mb-7 mt-3.5 text-[19px] text-muted">
            {skipped > 0
              ? `You skipped ${skipped}. Practice them now, or come back to them later.`
              : `“${dictionary.title}” is finished.`}
            {next && ` Next is “${next.title}”.`}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {skipped > 0 && <Button onClick={() => practice.setRepeatSkipped(true)}>Practice skipped {noun}</Button>}
            {next && (
              <Button onClick={onOpenNext} variant={skipped > 0 ? 'outline' : 'primary'}>
                Start “{next.title}”
              </Button>
            )}
            <Button onClick={practice.reset} variant={skipped > 0 || next ? 'outline' : 'primary'}>
              Start this one again
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-between gap-3 text-[15px] font-semibold text-muted">
            <span>
              {learned} of {total} learned
            </span>
            {skipped > 0 && <span>{skipped} skipped</span>}
          </div>
          {children}
        </>
      )}
    </PracticeFrame>
  );
};
