import React, { useEffect, useRef, useState } from 'react';
import { Dictionary, getGroups } from '../dictionaries';
import { collectDifficult } from '../progress/difficult';
import { loadProgress } from '../progress/progress';
import { collectDue } from '../progress/review';
import type { Review } from '../progress/useReview';
import { Mode } from '../types/vocabulary';
import { Modal } from './Modal';
import { PanelHeader } from './PanelHeader';
import { ReviewCard } from './ReviewCard';
import { Segmented } from './Segmented';

const MODES: { value: Mode; label: string }[] = [
  { value: 'words', label: 'Words' },
  { value: 'irregular', label: 'Verb forms' },
  { value: 'mixups', label: 'Mix-ups' },
  { value: 'phrases', label: 'Phrases' },
];

const describeProgress = ({ name, ids }: Dictionary): string => {
  const learned = new Set(loadProgress(name).learned);
  const count = ids.filter(id => learned.has(id)).length;
  return count > 0 ? `${count} / ${ids.length}` : String(ids.length);
};

const describeLeft = (left: number): string => (left > 0 ? `${left} left` : 'Finished');

interface ChooserPanelProps {
  mode: Mode;
  /** The list on the screen. Missing during a review. */
  current?: Dictionary;
  /** The review on the screen, which mixes words of many lists. */
  open?: { kind: Review['kind']; left: number };
  onSelect: (mode: Mode, name: string) => void;
  onReview: () => void;
  onPracticeAgain: () => void;
  onClose: () => void;
}

export const ChooserPanel: React.FC<ChooserPanelProps> = ({
  mode,
  current,
  open,
  onSelect,
  onReview,
  onPracticeAgain,
  onClose,
}) => {
  const [shownMode, setShownMode] = useState(mode);
  const difficultCount = collectDifficult().length;
  const dueCount = collectDue().length;
  const currentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <Modal labelledBy="chooser-title" onClose={onClose} placement="left">
      <PanelHeader id="chooser-title" title="What to practice" onClose={onClose} />
      <div className="flex shrink-0 flex-col gap-3 px-5 pb-3 md:px-7">
        {(dueCount > 0 || open?.kind === 'review') && (
          <ReviewCard
            title="Today’s review"
            description="Learned words to repeat"
            count={open?.kind === 'review' ? describeLeft(open.left) : String(dueCount)}
            isOpen={open?.kind === 'review'}
            onClick={open?.kind === 'review' ? onClose : onReview}
          />
        )}
        {(difficultCount > 0 || open?.kind === 'again') && (
          <ReviewCard
            title="Tricky words"
            description="The ones you needed help with"
            count={open?.kind === 'again' ? describeLeft(open.left) : String(difficultCount)}
            isOpen={open?.kind === 'again'}
            onClick={open?.kind === 'again' ? onClose : onPracticeAgain}
          />
        )}
        <Segmented label="Kind" value={shownMode} onChange={setShownMode} options={MODES} />
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-6 md:px-4">
        {getGroups(shownMode).map(group => (
          <section key={group.name}>
            {group.name && <h3 className="px-3 pb-1.5 pt-4 text-[15px] font-semibold text-muted">{group.name}</h3>}
            {group.dictionaries.map(dictionary => {
              const isCurrent = dictionary.name === current?.name;
              return (
                <button
                  key={dictionary.name}
                  ref={isCurrent ? currentRef : undefined}
                  type="button"
                  aria-current={isCurrent}
                  onClick={() => onSelect(shownMode, dictionary.name)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-1.5 text-left text-[17px] ${
                    isCurrent ? 'bg-page font-bold' : 'hover:bg-page'
                  }`}
                >
                  {dictionary.number && (
                    <span className="w-6 shrink-0 font-medium text-muted">{dictionary.number}</span>
                  )}
                  <span className="flex-1">{dictionary.title}</span>
                  <span className="text-[15px] font-medium text-muted">{describeProgress(dictionary)}</span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </Modal>
  );
};
