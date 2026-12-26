import React, { useState } from 'react';
import { Dictionary } from '../dictionaries';
import { loadProgress } from '../progress/progress';
import { ConfirmDialog } from './ConfirmDialog';

interface ResetDialogProps {
  dictionary: Dictionary;
  /** Every dictionary of the current mode, including the current one. */
  list: Dictionary[];
  noun: string;
  onReset: (dictionaries: string[]) => void;
  onCancel: () => void;
}

const countMarks = (dictionaries: Dictionary[]): string => {
  let learned = 0;
  let skipped = 0;
  for (const { name, ids } of dictionaries) {
    const progress = loadProgress(name);
    learned += ids.filter(id => progress.learned.includes(id)).length;
    skipped += ids.filter(id => progress.skipped.includes(id)).length;
  }
  return `${learned} learned, ${skipped} skipped`;
};

/** Asks whether to clear the progress of the current dictionary or of every dictionary of the mode. */
export const ResetDialog: React.FC<ResetDialogProps> = ({ dictionary, list, noun, onReset, onCancel }) => {
  const [isAll, setIsAll] = useState(false);
  const options = [
    { all: false, label: `Only “${dictionary.title}”`, marks: countMarks([dictionary]) },
    { all: true, label: `All ${noun} (${list.length} lists)`, marks: countMarks(list) },
  ];

  return (
    <ConfirmDialog
      title="Reset progress?"
      message={`Your learned and skipped ${noun} will be cleared. This cannot be undone.`}
      confirmLabel={isAll ? 'Reset all' : 'Reset'}
      onConfirm={() => onReset(isAll ? list.map(d => d.name) : [dictionary.name])}
      onCancel={onCancel}
    >
      {list.length > 1 && (
        <fieldset className="mt-4 flex flex-col gap-2 text-left">
          <legend className="sr-only">What to reset</legend>
          {options.map(({ all, label, marks }) => (
            <label
              key={label}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${
                isAll === all ? 'border-accent bg-accent/10' : 'border-line'
              }`}
            >
              <input
                type="radio"
                name="reset-scope"
                checked={isAll === all}
                onChange={() => setIsAll(all)}
                className="h-4 w-4 shrink-0 accent-accent"
              />
              <span>
                <span className="block font-bold text-ink">{label}</span>
                <span className="block text-sm text-muted">{marks}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </ConfirmDialog>
  );
};
