import React from 'react';
import { Icon } from './Icon';

interface AppHeaderProps {
  title: string;
  /** Learned words come up again. The bar has its own color, so that it is not taken for a list. */
  isReview: boolean;
  /** What the progress line counts: "Learned" or "Reviewed". */
  progressLabel: string;
  done: number;
  total: number;
  onChoose: () => void;
  onOpenList: () => void;
  onOpenSettings: () => void;
}

const BUTTON = 'flex h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] px-2.5 font-semibold hover:bg-[color-mix(in_srgb,currentColor_12%,transparent)]';

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  isReview,
  progressLabel,
  done,
  total,
  onChoose,
  onOpenList,
  onOpenSettings,
}) => (
  <header className={`shrink-0 pt-[env(safe-area-inset-top,0px)] ${isReview ? 'bar bg-bar text-on-bar' : ''}`}>
    <div className="flex h-[60px] items-center justify-between gap-2 px-5 md:px-7">
      <button
        type="button"
        onClick={onChoose}
        className="-ml-3 flex h-11 min-w-0 items-center gap-2 rounded-[10px] px-3 text-[17px] font-bold hover:bg-[color-mix(in_srgb,currentColor_12%,transparent)]"
      >
        <span className="sr-only">Choose what to practice. Now:</span>
        {isReview && <Icon name="review" size={20} />}
        <span className="truncate">{title}</span>
        <Icon name="down" size={18} />
      </button>
      <div className="-mr-2.5 flex shrink-0 items-center gap-1">
        <button type="button" onClick={onOpenList} className={BUTTON}>
          <Icon name="list" />
          <span className="sr-only md:not-sr-only">Word list</span>
        </button>
        <button type="button" onClick={onOpenSettings} className={BUTTON}>
          <Icon name="settings" />
          <span className="sr-only md:not-sr-only">Settings</span>
        </button>
      </div>
    </div>
    <div
      role="progressbar"
      aria-label={progressLabel}
      aria-valuenow={done}
      aria-valuemin={0}
      aria-valuemax={total}
      className="h-1 bg-line"
    >
      <div className="h-1 rounded-r-sm bg-accent" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </div>
  </header>
);
