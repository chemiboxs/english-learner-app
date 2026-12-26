import React, { useMemo } from 'react';
import { useFitText } from '../hooks/useFitText';
import { pickVerbSentence } from '../sentences';
import { SentenceMode } from '../settings';
import { IrregularVerb, VerbForm } from '../types/vocabulary';
import { SentenceText } from './SentenceText';
import { SpeakButton } from './SpeakButton';

const LABELS: Record<VerbForm, string> = { base: 'Base form', past: 'Past', participle: 'Past participle' };

interface VerbFormFieldProps {
  verb: IrregularVerb;
  form: VerbForm;
  value: string;
  onChange: (value: string) => void;
  state: 'neutral' | 'wrong' | 'correct' | 'shown';
  sentenceMode: SentenceMode;
}

const STATES = {
  neutral: 'border-edge bg-field focus:border-accent',
  shown: 'border-edge bg-field focus:border-accent',
  wrong: 'border-warn-ink bg-warn',
  correct: 'border-ok-ink bg-ok',
};

/** One form of the verb: its sentence with a gap and the input for it. */
export const VerbFormField: React.FC<VerbFormFieldProps> = ({ verb, form, value, onChange, state, sentenceMode }) => {
  const sentence = useMemo(() => pickVerbSentence(verb, form), [verb, form]);
  const answer = state === 'correct' || state === 'shown' ? state : 'hidden';
  const boxRef = useFitText<HTMLParagraphElement>(`${verb.id} ${sentenceMode} ${answer}`);
  const id = `verb-${form}`;

  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="font-bold">
          {LABELS[form]}
          {state === 'shown' && <span className="text-accent">: {verb[form]}</span>}
        </label>
        {sentence && (
          <SpeakButton text={sentence.speech} label={`Listen to the sentence: ${LABELS[form]}`} className="-my-2.5 -mr-2.5" />
        )}
      </div>
      <p
        ref={boxRef}
        className="mt-1.5 h-[54px] overflow-y-auto text-[calc(18px*var(--fit))] leading-[1.45] md:h-[90px] md:text-[calc(20px*var(--fit))]"
      >
        {sentence && <SentenceText parts={sentence.parts} mode={sentenceMode} answer={answer} />}
      </p>
      <input
        id={id}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        autoFocus={form === 'base' && window.innerWidth >= 768}
        aria-invalid={state === 'wrong'}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        className={`mt-2 h-[52px] w-full rounded-[14px] border-2 px-4 text-[19px] font-semibold outline-none ${STATES[state]}`}
      />
    </div>
  );
};
