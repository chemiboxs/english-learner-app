import React, { useRef, useState } from 'react';
import { Backup, getLastSaved, readBackup, saveBackup } from '../progress/backup';
import { Button } from './Button';

const formatDate = (date: Date): string =>
  date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

export const describeBackup = ({ savedAt, learned, skipped }: Backup): string =>
  `${savedAt ? `Saved on ${formatDate(savedAt)}: ` : ''}${learned} learned, ${skipped} skipped.`;

/** Saves the progress of every list to a file, and opens such a file. */
export const BackupSection: React.FC<{ onOpen: (backup: Backup) => void }> = ({ onOpen }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [lastSaved, setLastSaved] = useState(getLastSaved);
  const [error, setError] = useState('');

  const save = async () => {
    setError('');
    if (await saveBackup()) setLastSaved(getLastSaved());
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      onOpen(await readBackup(file));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'The file could not be opened.');
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[17px] font-bold">Progress file</h3>
      <p className="text-[15px] text-muted">
        Progress is kept only in this browser. Save it to a file to keep it safe or to move it to another device.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={save}>
          Save to a file
        </Button>
        <Button variant="outline" onClick={() => inputRef.current?.click()}>
          Restore
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Progress file"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            // So that the same file can be chosen again
            e.target.value = '';
            void open(file);
          }}
        />
      </div>
      <p role="status" className="text-[15px] text-muted">
        {error ? (
          <span className="font-semibold text-warn-ink">{error}</span>
        ) : lastSaved ? (
          `Last saved on ${formatDate(lastSaved)}.`
        ) : (
          'Not saved to a file yet.'
        )}
      </p>
    </section>
  );
};
