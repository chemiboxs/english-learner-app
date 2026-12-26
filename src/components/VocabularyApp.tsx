import React, { useContext, useMemo, useState } from 'react';
import { EntryContext } from '../context/EntryContext';
import { recordWrong } from '../progress/history';
import { PracticeActions } from '../progress/usePractice';
import { pickSentences } from '../sentences';
import { SentenceMode } from '../settings';
import { Word } from '../types/vocabulary';
import { acceptedAnswers, describeOtherAnswers, matchesAnswer } from '../utils/answer';
import { InputField } from './InputField';
import { LookupHint } from './LookupWords';
import { PracticeControls } from './PracticeControls';
import { WordCard } from './WordCard';

interface VocabularyAppProps {
  word: Word;
  practice: PracticeActions;
  sentenceMode: SentenceMode;
  /** "word" or "phrase" */
  itemName: string;
}

const NEW = { value: '', checked: 'no' as 'no' | 'empty' | 'wrong', isShown: false };

export const VocabularyApp: React.FC<VocabularyAppProps> = ({ word, practice, sentenceMode, itemName }) => {
  // The state belongs to one word, so it starts afresh as soon as another word appears
  const [stored, setStored] = useState({ ...NEW, wordId: word.id });
  const state = stored.wordId === word.id ? stored : NEW;
  const setState = (change: Partial<typeof NEW>) => setStored({ ...state, ...change, wordId: word.id });

  const { value, checked, isShown } = state;
  // Chosen once per word, so they do not change while the learner types
  const sentences = useMemo(() => pickSentences(word), [word]);
  const isKnownAnswer = matchesAnswer(value, acceptedAnswers(word));
  // The gaps can need another form: "makes a plan" for "make a plan", "give chance" for "give someone a chance"
  const fitsSentence = matchesAnswer(value, sentences.flatMap(sentence => sentence.answers));
  const isCorrect = !isShown && (isKnownAnswer || fitsSentence);
  const isAnswered = isCorrect || isShown;
  const otherAnswers = isAnswered ? describeOtherAnswers(word, !isShown && isKnownAnswer ? value : word.english) : '';

  const entry = useContext(EntryContext);
  const submit = () => {
    if (isShown) {
      setState(NEW);
      practice.postponeCurrent();
    } else if (isCorrect) {
      setState(NEW);
      practice.learnCurrent();
    } else {
      const isEmpty = value.trim() === '';
      if (!isEmpty && entry) recordWrong(entry);
      setState({ checked: isEmpty ? 'empty' : 'wrong' });
    }
  };

  const { skipCurrent } = practice;
  const skip = skipCurrent && (() => {
    setState(NEW);
    skipCurrent();
  });

  return (
    <>
      <WordCard
        word={word}
        sentences={sentences}
        sentenceMode={sentenceMode}
        answer={isShown ? 'shown' : isCorrect ? 'correct' : 'hidden'}
      />
      <div className="mt-3.5 md:mt-5">
        <InputField
          value={value}
          onChange={newValue => setState({ value: newValue, checked: 'no' })}
          onSubmit={submit}
          state={isCorrect ? 'correct' : checked === 'wrong' ? 'wrong' : 'neutral'}
          action={isAnswered ? 'Next' : 'Check'}
        />
      </div>
      {/* The height is reserved, so that the buttons do not move when a message appears */}
      <div role="status" className="h-[52px] px-0.5 pt-2.5 font-semibold leading-snug">
        {isCorrect && <span className="text-ok-ink">Correct.</span>}
        {isCorrect && !isKnownAnswer && ` The ${itemName} is “${word.english}”.`}
        {isShown && `The answer is “${word.english}”. It will come up again.`}
        {otherAnswers && <span className="font-medium"> Also: {otherAnswers}</span>}
        {!isAnswered && checked === 'wrong' && (
          <span className="text-warn-ink">Not quite. Check the spelling and try again.</span>
        )}
        {!isAnswered && checked === 'empty' && (
          <span className="text-warn-ink">Type the {itemName} in English first.</span>
        )}
      </div>
      <div className={`-ml-3 flex gap-2 ${isAnswered ? 'invisible' : ''}`}>
        <PracticeControls
          canSkip={practice.canSkip}
          onShowAnswer={() => setState({ isShown: true, value: '', checked: 'no' })}
          onSkip={skip}
        />
      </div>
      <LookupHint />
    </>
  );
};
