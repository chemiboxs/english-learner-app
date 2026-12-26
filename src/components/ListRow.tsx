import React, { useState } from 'react';
import { ListEntry } from '../types/vocabulary';
import { describeOtherAnswers } from '../utils/answer';
import { LookupWords } from './LookupWords';
import { SpeakButton } from './SpeakButton';

/** An entry of a word list. Its sentences are shown after a tap. */
export const ListRow: React.FC<{ entry: ListEntry }> = ({ entry }) => {
  const [isOpen, setIsOpen] = useState(false);
  const otherAnswers = describeOtherAnswers(entry, entry.english);

  return (
    <li className="list-row border-b border-line px-5 md:px-7">
      <div className="flex items-center">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="grid min-h-[52px] min-w-0 flex-1 grid-cols-2 items-center gap-3 py-1.5 text-left text-[17px] leading-snug -outline-offset-2"
        >
          <span className="break-words font-bold">{entry.english}</span>
          <span lang="uk" className="break-words">
            {entry.ukrainian}
          </span>
        </button>
        {/* The voice makes a pause at a comma, and could read a slash aloud */}
        <SpeakButton
          text={entry.english.split(' / ').join(', ')}
          label={`Listen: ${entry.english}`}
          className="-mr-2.5"
        />
      </div>
      {isOpen && (
        <div className="pb-3 text-muted">
          {entry.tip && (
            <p lang="uk" className="pb-1 text-ink">
              {entry.tip}
            </p>
          )}
          {otherAnswers && <p className="pb-1">Also accepted: {otherAnswers}</p>}
          {entry.phrases?.map(phrase => (
            <div key={phrase} className="flex items-center justify-between gap-2">
              <p>
                <LookupWords text={phrase} />
              </p>
              <SpeakButton text={phrase} label={`Listen: ${phrase}`} className="-mr-2.5" />
            </div>
          ))}
          {entry.source && <p className="pt-1 text-[15px]">From: {entry.source}</p>}
        </div>
      )}
    </li>
  );
};
