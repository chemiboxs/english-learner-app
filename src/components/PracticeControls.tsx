import React from 'react';

interface PracticeControlsProps {
  canSkip?: boolean;
  onShowAnswer: () => void;
  /** Without it there is no "Skip for now". */
  onSkip?: () => void;
}

// Without this a click takes the focus from the input, which closes the keyboard on phones
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

export const PracticeControls: React.FC<PracticeControlsProps> = ({ canSkip, onShowAnswer, onSkip }) => (
  <>
    <button type="button" onMouseDown={keepFocus} onClick={onShowAnswer} className="text-button">
      Show answer
    </button>
    {onSkip && (
      <button
        type="button"
        onMouseDown={keepFocus}
        onClick={onSkip}
        disabled={!canSkip}
        title={canSkip ? undefined : 'This is the last one left'}
        className="text-button"
      >
        Skip for now
      </button>
    )}
  </>
);
