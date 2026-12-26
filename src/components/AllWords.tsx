import React, { useMemo, useState } from 'react';
import { searchAllWords } from '../allWords';
import { EntryContext } from '../context/EntryContext';
import { ListRow } from './ListRow';
import { Modal } from './Modal';
import { PanelHeader } from './PanelHeader';
import { SearchField } from './SearchField';

/** One list of all words, phrases, verbs and mix-ups, together with the words of the sentences. Closing it leads back to the word list. */
export const AllWords: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [search, setSearch] = useState('');
  const shown = useMemo(() => searchAllWords(search), [search]);

  return (
    <Modal labelledBy="all-title" onClose={onClose} placement="right">
      <PanelHeader id="all-title" title="Find any word" onClose={onClose} />
      <div className="flex shrink-0 flex-col gap-2 border-b border-line px-5 pb-3 md:px-7">
        <SearchField value={search} onChange={setSearch} />
        <p role="status" className="text-[15px] text-muted">
          {shown.length === 0 ? 'Nothing found.' : `Found: ${shown.length.toLocaleString('en')}`}
        </p>
      </div>
      <ul key={search} className="flex-1 overflow-y-auto">
        {shown.map(({ key, entry }) => (
          <EntryContext.Provider key={key ?? entry.id} value={key}>
            <ListRow entry={entry} />
          </EntryContext.Provider>
        ))}
      </ul>
    </Modal>
  );
};
