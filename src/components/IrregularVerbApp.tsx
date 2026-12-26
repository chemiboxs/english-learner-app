import React, { useContext, useRef, useState } from 'react';
import { EntryContext } from '../context/EntryContext';
import { useFitText } from '../hooks/useFitText';
import { recordWrong } from '../progress/history';
import { PracticeActions } from '../progress/usePractice';
import { SentenceMode } from '../settings';
import { IrregularVerb, VerbForm } from '../types/vocabulary';
import { matchesVerbForm } from '../utils/answer';
import { Button } from './Button';
import { VerbFormField } from './IrregularVerbCard';
import { LookupHint } from './LookupWords';
import { PracticeControls } from './PracticeControls';

interface IrregularVerbAppProps {
  verb: IrregularVerb;
  practice: PracticeActions;
  sentenceMode: SentenceMode;
}

const FORMS: VerbForm[] = ['base', 'past', 'participle'];
const NEW = {
  inputs: { base: '', past: '', participle: '' } as Record<VerbForm, string>,
  isWrong: false,
  isShown: false,
};

export const IrregularVerbApp: React.FC<IrregularVerbAppProps> = ({ verb, practice, sentenceMode }) => {
  // The state belongs to one verb, so it starts afresh as soon as another verb appears
  const [stored, setStored] = useState({ ...NEW, verbId: verb.id });
  const state = stored.verbId === verb.id ? stored : NEW;
  const setState = (change: Partial<typeof NEW>) => setStored({ ...state, ...change, verbId: verb.id });
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useFitText<HTMLHeadingElement>(verb.id);

  const { inputs, isWrong, isShown } = state;
  const isRight = (form: VerbForm) => !isShown && matchesVerbForm(inputs[form], verb[form]);
  const isCorrect = FORMS.every(isRight);

  const focusInput = (form: VerbForm) => formRef.current?.querySelector<HTMLInputElement>(`#verb-${form}`)?.focus();

  const moveOn = (action: () => void) => {
    setState(NEW);
    action();
    // The keyboard stays closed on phones if it was closed
    if (formRef.current?.contains(document.activeElement)) focusInput('base');
  };

  const { skipCurrent } = practice;

  const entry = useContext(EntryContext);
  const submit = () => {
    if (isShown) return moveOn(practice.postponeCurrent);
    if (isCorrect) return moveOn(practice.learnCurrent);
    // An empty form is unfinished, not wrong
    if (entry && FORMS.some(form => inputs[form].trim() !== '' && !isRight(form))) recordWrong(entry);
    setState({ isWrong: true });
  };

  return (
    <form
      ref={formRef}
      onSubmit={e => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={e => {
        if (!(e.target instanceof HTMLInputElement)) return;
        // Enter in a filled input goes on to the next empty one; the Check button always checks
        const empty = FORMS.find(form => inputs[form].trim() === '');
        if (e.key === 'Enter' && !isShown && empty && e.target.value.trim() !== '') {
          e.preventDefault();
          return focusInput(empty);
        }
        // Tab moves between the three inputs, past the speaker buttons
        if (e.key !== 'Tab') return;
        const neighbour = FORMS[FORMS.findIndex(form => `verb-${form}` === (e.target as Element).id) + (e.shiftKey ? -1 : 1)];
        if (!neighbour) return;
        e.preventDefault();
        focusInput(neighbour);
      }}
    >
      <h1
        ref={titleRef}
        lang="uk"
        className="mb-3 mt-4 h-[42px] overflow-hidden break-words text-[calc(34px*var(--fit))] font-bold leading-[1.15] md:mb-5 md:mt-5 md:h-[54px] md:text-[calc(44px*var(--fit))]"
      >
        {verb.ukrainian}
      </h1>
      <div className="grid gap-4 md:grid-cols-3 md:gap-7">
        {FORMS.map(form => (
          <VerbFormField
            key={form}
            verb={verb}
            form={form}
            value={inputs[form]}
            onChange={value => setState({ inputs: { ...inputs, [form]: value }, isWrong: false })}
            state={isShown ? 'shown' : isRight(form) ? 'correct' : isWrong ? 'wrong' : 'neutral'}
            sentenceMode={sentenceMode}
          />
        ))}
      </div>
      <div role="status" className="h-9 pt-2.5 font-semibold leading-snug">
        {isCorrect && <span className="text-ok-ink">Correct.</span>}
        {isShown && 'This verb will come up again.'}
        {isWrong && !isCorrect && <span className="text-warn-ink">Not quite. Check the marked forms.</span>}
      </div>
      <div className="mt-1.5 flex items-center gap-1">
        <Button type="submit" onMouseDown={e => e.preventDefault()}>
          {isCorrect || isShown ? 'Next' : 'Check'}
        </Button>
        {!isCorrect && !isShown && (
          <PracticeControls
            canSkip={practice.canSkip}
            onShowAnswer={() => setState({ ...NEW, isShown: true })}
            onSkip={skipCurrent && (() => moveOn(skipCurrent))}
          />
        )}
      </div>
      <LookupHint />
    </form>
  );
};
