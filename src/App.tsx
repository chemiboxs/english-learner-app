import { useEffect, useState } from 'react';
import { AllWords } from './components/AllWords';
import { AppHeader } from './components/AppHeader';
import { describeBackup } from './components/BackupSection';
import { ChooserPanel } from './components/ChooserPanel';
import { ClearSummaryDialog } from './components/ClearSummaryDialog';
import { ConfirmDialog } from './components/ConfirmDialog';
import { IrregularVerbApp } from './components/IrregularVerbApp';
import { MixUpApp } from './components/MixUpApp';
import { PracticeScreen } from './components/PracticeScreen';
import { ResetDialog } from './components/ResetDialog';
import { ReviewScreen } from './components/ReviewScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { VocabularyApp } from './components/VocabularyApp';
import { WeeklySummary } from './components/WeeklySummary';
import { WordsList } from './components/WordsList';
import { EntryContext } from './context/EntryContext';
import { Dictionary, getFullTitle } from './dictionaries';
import { useDictionaries } from './hooks/useDictionaries';
import { REVIEW, setTimedList } from './progress/activity';
import { Backup, restoreBackup } from './progress/backup';
import { PracticeActions, usePractice } from './progress/usePractice';
import { useReview } from './progress/useReview';
import { SentenceMode, useSettings } from './settings';
import { Mode } from './types/vocabulary';

const NOUNS: Record<Mode, string> = { words: 'words', phrases: 'phrases', irregular: 'verbs', mixups: 'groups' };
const NO_IDS: string[] = [];

const renderEntry = (
  dictionary: Dictionary,
  id: string | null,
  practice: PracticeActions,
  sentenceMode: SentenceMode,
  isReview = false
) => {
  // A review goes through many lists; with one key the input stays, and so does the keyboard on phones
  const key = isReview ? 'review' : dictionary.name;
  const props = { practice, sentenceMode };
  if (dictionary.mode === 'irregular') {
    const verb = dictionary.items.find(item => item.id === id);
    return verb && <IrregularVerbApp key={key} {...props} verb={verb} />;
  }
  if (dictionary.mode === 'mixups') {
    const group = dictionary.items.find(item => item.id === id);
    return group && <MixUpApp key={key} group={group} practice={practice} isReview={isReview} />;
  }
  const word = dictionary.items.find(item => item.id === id);
  const itemName = dictionary.mode === 'phrases' ? 'phrase' : 'word';
  return word && <VocabularyApp key={key} {...props} word={word} itemName={itemName} />;
};

/** The current word, phrase, verb or mix-up. Listening is counted for it. */
const renderPractice = (...[dictionary, id, ...rest]: Parameters<typeof renderEntry>) => (
  <EntryContext.Provider value={id === null ? undefined : `${dictionary.mode}:${id}`}>
    {renderEntry(dictionary, id, ...rest)}
  </EntryContext.Provider>
);

/** A parent opens the app with "?clear-summary" at the end of the address. */
const isClearingSummary = () => new URLSearchParams(window.location.search).has('clear-summary');

function App() {
  const { mode, list, dictionary, previous, next, select } = useDictionaries();
  const practice = usePractice(dictionary?.name ?? '', dictionary?.ids ?? NO_IDS);
  const review = useReview();
  const settings = useSettings();
  const [open, setOpen] = useState<'chooser' | 'all' | 'list' | 'settings' | 'reset' | 'summary' | null>(null);
  const [isClearing, setIsClearing] = useState(isClearingSummary);
  const [backup, setBackup] = useState<Backup | null>(null);

  const noun = NOUNS[mode];
  const close = () => setOpen(null);

  // Time counts while something is practiced or its word list is open, not in the settings
  const isPracticing = (open === null || open === 'list') && !backup && !isClearing;
  const practicedList = review.isOpen
    ? review.current && REVIEW
    : practice.isCompleted
      ? undefined
      : dictionary?.name;
  const timedList = isPracticing ? practicedList : undefined;
  useEffect(() => setTimedList(timedList), [timedList]);

  return (
    <>
      <AppHeader
        title={review.isOpen ? (review.kind === 'again' ? 'Tricky words' : 'Today’s review') : dictionary ? getFullTitle(dictionary) : 'Choose a list'}
        isReview={review.isOpen}
        progressLabel={review.isOpen ? (review.kind === 'again' ? 'Practiced' : 'Reviewed') : 'Learned'}
        done={review.isOpen ? review.done : practice.learnedIds.length}
        total={review.isOpen ? review.total : (dictionary?.ids.length ?? 0)}
        onChoose={() => setOpen('chooser')}
        onOpenList={() => setOpen('list')}
        onOpenSettings={() => setOpen('settings')}
      />

      {review.isOpen ? (
        <ReviewScreen review={review}>
          {review.current &&
            renderPractice(review.current.dictionary, review.current.id, review, settings.sentenceMode, true)}
        </ReviewScreen>
      ) : dictionary ? (
        <PracticeScreen
          dictionary={dictionary}
          practice={practice}
          noun={noun}
          next={next}
          onOpenNext={() => next && select(mode, next.name)}
        >
          {renderPractice(dictionary, practice.currentId, practice, settings.sentenceMode)}
        </PracticeScreen>
      ) : (
        <p className="p-8 text-center text-muted">No dictionaries found</p>
      )}

      {open === 'chooser' && (
        <ChooserPanel
          mode={mode}
          current={review.isOpen ? undefined : dictionary}
          open={review.isOpen ? { kind: review.kind, left: review.total - review.done } : undefined}
          onSelect={(newMode, name) => {
            select(newMode, name);
            review.close();
            close();
          }}
          onReview={() => {
            review.restart();
            close();
          }}
          onPracticeAgain={() => {
            review.startAgain();
            close();
          }}
          onClose={close}
        />
      )}

      {open === 'list' && dictionary && (
        <WordsList
          dictionary={dictionary}
          practice={practice}
          noun={noun}
          previous={previous}
          next={next}
          onSelect={target => select(mode, target.name)}
          onOpenAll={() => setOpen('all')}
          onClose={close}
        />
      )}

      {open === 'all' && <AllWords onClose={() => setOpen('list')} />}

      {open === 'settings' && (
        <SettingsPanel
          settings={settings}
          practice={practice}
          noun={noun}
          onReset={() => setOpen('reset')}
          onOpenSummary={() => setOpen('summary')}
          onOpenBackup={newBackup => {
            setBackup(newBackup);
            close();
          }}
          onClose={close}
        />
      )}

      {isClearing && (
        <ClearSummaryDialog
          onClose={() => {
            setIsClearing(false);
            window.history.replaceState(null, '', window.location.pathname);
          }}
        />
      )}

      {open === 'summary' && <WeeklySummary onClose={close} />}

      {backup && (
        <ConfirmDialog
          title="Restore progress?"
          message={`${describeBackup(backup)} This will be added to the progress on this device. Nothing learned here will be lost.`}
          confirmLabel="Restore"
          isDanger={false}
          onConfirm={() => {
            restoreBackup(backup);
            practice.refresh();
            review.restart();
            setBackup(null);
          }}
          onCancel={() => setBackup(null)}
        />
      )}

      {open === 'reset' && dictionary && (
        <ResetDialog
          dictionary={dictionary}
          list={list}
          noun={noun}
          onReset={names => {
            practice.resetMany(names);
            // Its words may have just been reset
            review.close();
            close();
          }}
          onCancel={close}
        />
      )}
    </>
  );
}

export default App;
