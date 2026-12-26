import React, { useMemo, useState } from 'react';
import { Dictionary, getAllListEntries, getFullTitle, getListEntries } from '../dictionaries';
import { EntryContext } from '../context/EntryContext';
import { Practice } from '../progress/usePractice';
import { ListEntry } from '../types/vocabulary';
import { Icon } from './Icon';
import { ListRow } from './ListRow';
import { Modal } from './Modal';
import { PanelHeader } from './PanelHeader';
import { SearchField } from './SearchField';
import { Segmented } from './Segmented';

type Tab = 'current' | 'learned' | 'skipped' | 'all';

interface WordsListProps {
  dictionary: Dictionary;
  practice: Practice;
  noun: string;
  previous?: Dictionary;
  next?: Dictionary;
  onSelect: (dictionary: Dictionary) => void;
  onOpenAll: () => void;
  onClose: () => void;
}

export const WordsList: React.FC<WordsListProps> = ({
  dictionary,
  practice,
  noun,
  previous,
  next,
  onSelect,
  onOpenAll,
  onClose,
}) => {
  const [tab, setTab] = useState<Tab>('current');
  const [search, setSearch] = useState('');
  const current = useMemo(() => getListEntries(dictionary), [dictionary]);
  const all = useMemo(() => getAllListEntries(dictionary.mode), [dictionary.mode]);

  const learned = new Set(practice.learnedIds);
  const skipped = new Set(practice.skippedIds);
  const lists: Record<Tab, ListEntry[]> = {
    current,
    learned: current.filter(({ id }) => learned.has(id)),
    skipped: current.filter(({ id }) => skipped.has(id)),
    all,
  };
  const query = search.toLowerCase().trim();
  const shown = lists[tab].filter(
    ({ english, ukrainian }) => english.toLowerCase().includes(query) || ukrainian.toLowerCase().includes(query)
  );

  return (
    <Modal labelledBy="list-title" onClose={onClose} placement="right">
      <PanelHeader id="list-title" title={`${noun[0].toUpperCase()}${noun.slice(1)}`} onClose={onClose} />
      <div className="flex shrink-0 flex-col gap-2.5 border-b border-line px-5 pb-3 md:px-7">
        <div className="-mx-2.5 -mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => previous && onSelect(previous)}
            disabled={!previous}
            aria-label="Previous list"
            className="icon-button"
          >
            <Icon name="previous" />
          </button>
          <p className="min-w-0 text-center font-semibold leading-tight">{getFullTitle(dictionary)}</p>
          <button
            type="button"
            onClick={() => next && onSelect(next)}
            disabled={!next}
            aria-label="Next list"
            className="icon-button"
          >
            <Icon name="next" />
          </button>
        </div>
        <Segmented
          label={`Which ${noun}`}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'current', label: 'This list', count: current.length },
            { value: 'learned', label: 'Learned', count: lists.learned.length },
            { value: 'skipped', label: 'Skipped', count: lists.skipped.length },
            { value: 'all', label: 'All lists', count: all.length },
          ]}
        />
        <SearchField value={search} onChange={setSearch} />
        <button
          type="button"
          onClick={onOpenAll}
          className="-mx-3 -my-1.5 flex min-h-11 items-center justify-between gap-2 rounded-[10px] px-3 text-left font-bold text-accent hover:bg-accent/10"
        >
          Find any word, phrase or verb
          <Icon name="next" />
        </button>
      </div>
      {shown.length === 0 ? (
        <p className="px-5 py-8 text-center text-muted">
          {query ? `No ${noun} found.` : `No ${tab === 'learned' ? 'learned' : 'skipped'} ${noun} yet.`}
        </p>
      ) : (
        <ul key={`${tab} ${dictionary.name}`} className="flex-1 overflow-y-auto">
          {shown.map(entry => (
            <EntryContext.Provider key={entry.id} value={`${dictionary.mode}:${entry.id}`}>
              <ListRow entry={entry} />
            </EntryContext.Provider>
          ))}
        </ul>
      )}
    </Modal>
  );
};
