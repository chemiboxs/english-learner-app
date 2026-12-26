import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import type { LookupTarget } from '../context/LookupProvider';
import { findPhrase, findWord } from '../lookup';
import { Explanation, getWiktionaryUrl, loadExplanations } from '../utils/wiktionary';
import { Icon } from './Icon';
import { SpeakButton } from './SpeakButton';

const WIDTH = 320;
const MARGIN = 12;
const GAP = 8;
/** Enough for the meaning. With less room below the word, the card goes above it. */
const COMFORTABLE_HEIGHT = 230;

/** Next to the word, inside the part of the screen that the phone keyboard leaves free. */
const getPlace = (word: DOMRect): React.CSSProperties => {
  const top = window.visualViewport?.offsetTop ?? 0;
  const bottom = top + (window.visualViewport?.height ?? window.innerHeight);
  const below = bottom - word.bottom - GAP - MARGIN;
  const above = word.top - top - GAP - MARGIN;
  const width = Math.min(WIDTH, window.innerWidth - 2 * MARGIN);
  const center = word.left + word.width / 2 - width / 2;
  const left = Math.max(MARGIN, Math.min(center, window.innerWidth - width - MARGIN));
  return below >= COMFORTABLE_HEIGHT || below >= above
    ? { left, width, top: word.bottom + GAP, maxHeight: below }
    : { left, width, bottom: window.innerHeight - word.top + GAP, maxHeight: above };
};

type Online = { state: 'closed' | 'loading' | 'failed' } | { state: 'loaded'; explanations: Explanation[] };

export const LookupCard: React.FC<{ target: LookupTarget; onClose: () => void }> = ({ target, onClose }) => {
  const { word, sentence, start, place, canShow } = target;
  const meaning = findWord(word);
  const phrase = findPhrase(sentence, start, canShow);
  const [online, setOnline] = useState<Online>({ state: 'closed' });
  const entry = meaning.base ?? (word === 'I' ? 'I' : meaning.word);

  const loadMore = () => {
    setOnline({ state: 'loading' });
    loadExplanations(entry).then(
      explanations => setOnline({ state: 'loaded', explanations }),
      () => setOnline({ state: 'failed' })
    );
  };

  return createPortal(
    <div
      data-lookup-card
      role="dialog"
      aria-label={`Meaning of ${word}`}
      // The answer field keeps its focus, and the phone its keyboard
      onMouseDown={e => e.preventDefault()}
      style={getPlace(place)}
      className="fixed z-[110] overflow-y-auto overscroll-contain rounded-2xl border-2 border-edge bg-surface py-2.5 pl-4 pr-1.5 text-[17px] leading-snug text-ink shadow-lg"
    >
      {phrase && (
        <div className="mb-2 mr-2.5 border-b border-line pb-2">
          <p className="text-[20px] font-bold">{phrase.english}</p>
          <p lang="uk">{phrase.ukrainian}</p>
        </div>
      )}
      <div className="flex items-center">
        <p className="min-w-0 flex-1 break-words text-[20px] font-bold">
          {meaning.word === 'i' ? 'I' : word}
          {meaning.base && <span className="text-[17px] font-medium text-muted"> ({meaning.base})</span>}
        </p>
        <SpeakButton text={meaning.word} label={`Listen: ${word}`} />
        <button type="button" onClick={onClose} aria-label="Close" className="icon-button text-muted">
          <Icon name="close" size={18} />
        </button>
      </div>
      <p lang={meaning.ukrainian ? 'uk' : undefined} className="mr-2.5">
        {meaning.ukrainian ?? 'No translation in the app yet.'}
      </p>

      <div role="status" className="mr-2.5">
        {online.state === 'loading' && <p className="py-2.5 text-muted">Loading…</p>}
        {online.state === 'failed' && (
          <p className="pt-2 text-warn-ink">Could not load it. Check the internet connection and try again.</p>
        )}
        {online.state === 'loaded' && (
          <div className="mt-2 border-t border-line pt-2">
            {online.explanations.length === 0 && <p>There is no simple explanation of this word.</p>}
            {online.explanations.map(({ kind, senses }, index) => (
              <div key={index} className="mb-2">
                <p className="text-[15px] font-bold text-muted">{kind}</p>
                <ul className="flex flex-col gap-1.5">
                  {senses.map(({ text, example }) => (
                    <li key={text}>
                      {text}
                      {example && <span className="block text-muted">{example}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {online.explanations.length > 0 && (
              <p className="pb-1 text-[15px] text-muted">
                From{' '}
                <a
                  href={getWiktionaryUrl(entry)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-accent underline"
                >
                  Simple English Wiktionary
                </a>{' '}
                (CC BY-SA)
              </p>
            )}
          </div>
        )}
      </div>
      {(online.state === 'closed' || online.state === 'failed') && (
        <button type="button" onClick={loadMore} className="text-button -ml-3">
          {online.state === 'failed' ? 'Try again' : 'More in English'}
        </button>
      )}
    </div>,
    document.body
  );
};
