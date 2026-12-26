import React from 'react';
import { Review } from '../progress/useReview';
import { Button } from './Button';
import { PracticeFrame } from './PracticeFrame';

interface ReviewScreenProps {
  review: Review;
  children: React.ReactNode;
}

/** Frame of the warm-up with learned words. It can be put off at any time. */
export const ReviewScreen: React.FC<ReviewScreenProps> = ({ review, children }) => {
  const { kind, current, done, total, missedCount, close } = review;
  const isAgain = kind === 'again';

  if (!current) {
    return (
      <PracticeFrame>
        <h1 className="text-[34px] font-bold leading-[1.15] md:text-[44px]">{isAgain ? 'Round finished' : 'Review finished'}</h1>
        <p className="mb-7 mt-3.5 text-[19px] text-muted">
          You remembered {total - missedCount} of {total}.
          {isAgain
            ? ' A word leaves “Tricky words” when you know it on two different days.'
            : missedCount > 0 && ` The other${missedCount > 1 ? 's' : ''} will come back tomorrow.`}
        </p>
        <Button autoFocus onClick={close}>
          Go on to practice
        </Button>
      </PracticeFrame>
    );
  }

  return (
    <PracticeFrame isWide={current.dictionary.mode === 'irregular'}>
      <div className="flex justify-between gap-3 text-[15px] font-semibold text-muted">
        <span>
          <span className="block text-ink short:hidden">
            {isAgain ? 'You needed help with these' : 'You learned these before'}
          </span>
          {done} of {total} {isAgain ? 'practiced' : 'reviewed'}
        </span>
        {/* The negative margins give a finger enough room without making the row higher */}
        <button type="button" onClick={close} className="text-button -my-3 -mr-3 text-[15px]">
          {isAgain ? 'Stop for now' : 'Review later'}
        </button>
      </div>
      {children}
    </PracticeFrame>
  );
};
