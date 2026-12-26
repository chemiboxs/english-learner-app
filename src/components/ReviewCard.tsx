import React from 'react';
import { Icon } from './Icon';

interface ReviewCardProps {
  title: string;
  description: string;
  /** What is left: "2 left". */
  count: string;
  isOpen: boolean;
  onClick: () => void;
}

/** "Today's review" or "Tricky words" in the menu. It mixes words of many lists, so it stands above them. */
export const ReviewCard: React.FC<ReviewCardProps> = ({ title, description, count, isOpen, onClick }) => (
  <button
    type="button"
    aria-current={isOpen}
    onClick={onClick}
    className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 px-4 py-2 text-left hover:border-accent ${
      isOpen ? 'border-accent bg-accent/15' : 'border-edge'
    }`}
  >
    <span>
      <span className="flex items-center gap-2 text-[17px] font-bold text-accent">
        <Icon name="review" size={18} />
        {title}
      </span>
      <span className={`block text-[15px] ${isOpen ? 'text-ink' : 'text-muted'}`}>
        {isOpen && 'Open now. '}
        {description}
      </span>
    </span>
    <span className="shrink-0 text-[17px] font-bold">{count}</span>
  </button>
);
