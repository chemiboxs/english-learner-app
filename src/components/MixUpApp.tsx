import React, { useContext, useEffect, useState } from 'react';
import { EntryContext } from '../context/EntryContext';
import { useFitText } from '../hooks/useFitText';
import useSpeech from '../hooks/useSpeech';
import { Question, QuestionStep, createQuestions } from '../mixUps';
import { markHelped } from '../progress/difficult';
import { recordWrong } from '../progress/history';
import { PracticeActions } from '../progress/usePractice';
import { MixUp } from '../types/vocabulary';
import { matchesAnswer } from '../utils/answer';
import { Button } from './Button';
import { InputField } from './InputField';
import { LookupHint } from './LookupWords';
import { MixUpMeet } from './MixUpMeet';
import { SentenceText } from './SentenceText';
import { SpeakButton } from './SpeakButton';

type Step = 'meet' | QuestionStep;

const STEPS: { step: Step; label: string }[] = [
  { step: 'meet', label: 'Meet' },
  { step: 'choose', label: 'Choose' },
  { step: 'listen', label: 'Listen' },
  { step: 'write', label: 'Write' },
];

interface MixUpAppProps {
  group: MixUp;
  practice: PracticeActions;
  isReview: boolean;
}

const UNANSWERED = { value: '', picked: '', result: null as null | 'correct' | 'wrong' | 'shown', hint: '' };

const MixUpRound: React.FC<MixUpAppProps> = ({ group, practice, isReview }) => {
  const { canSpeak: canListen, speak } = useSpeech();
  const [questions] = useState(() => createQuestions(group));
  // Empty until the learner has met the words. A review starts with the questions
  const [queue, setQueue] = useState<Question[]>(() => (isReview ? questions.forReview(canListen) : []));
  const [answer, setAnswer] = useState(UNANSWERED);
  const [isMissed, setIsMissed] = useState(false);

  const question = queue[0] as Question | undefined;
  const { value, picked, result, hint } = answer;
  const isAnswered = result !== null;
  const spoken = question && (group.listen === 'sentence' ? question.phrase : question.word.speech ?? question.word.english);
  const boxRef = useFitText<HTMLDivElement>(`${question?.phrase} ${question?.step} ${result}`);

  const listen = () => spoken && speak(spoken, { lang: 'en-US', rate: 0.9 });
  useEffect(() => {
    // Not when a review opens by itself, for example when the laptop wakes up on another day
    const isAfterTap = navigator.userActivation?.isActive ?? true;
    if (question?.step === 'listen' && isAfterTap) listen();
    // Only once for each question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question]);

  const finish = (hasMissed: boolean) => {
    if (isReview && hasMissed) return practice.postponeCurrent();
    // A new group is learned even with mistakes, because missed words come up again until they are right
    if (!isReview && hasMissed) markHelped('mixups', group.id);
    practice.learnCurrent();
  };

  const entry = useContext(EntryContext);
  const settle = (change: Partial<typeof UNANSWERED>) => {
    setAnswer({ ...answer, ...change });
    if (change.result === 'wrong' && entry) recordWrong(entry);
    if (change.result === 'wrong' || change.result === 'shown') setIsMissed(true);
  };

  const next = () => {
    if (!question) return;
    const rest = queue.slice(1);
    // A missed word comes up again at the end of the same step, if possible in another sentence
    if (result !== 'correct') {
      const later = rest.findIndex(({ step }) => step !== question.step);
      rest.splice(later === -1 ? rest.length : later, 0, questions.create(question.step, question.word));
    }
    if (rest.length === 0) finish(isMissed);
    else {
      setAnswer(UNANSWERED);
      setQueue(rest);
    }
  };

  const check = () => {
    if (!question || isAnswered) return next();
    if (matchesAnswer(value, [question.word.english])) return settle({ result: 'correct', hint: '' });
    if (value.trim() !== '' && entry) recordWrong(entry);
    const other = group.words.find(({ english }) => matchesAnswer(value, [english]));
    setAnswer({
      ...answer,
      hint: other
        ? `“${other.english}” is “${other.ukrainian}”. Try again.`
        : value.trim() === ''
          ? 'Type the word in English first.'
          : 'Not quite. Check the spelling and try again.',
    });
  };

  const skipListening = () => {
    const rest = queue.filter(({ step }) => step !== 'listen');
    setAnswer(UNANSWERED);
    if (rest.length > 0) setQueue(rest);
    else finish(isMissed);
  };

  const shownSteps = STEPS.filter(
    ({ step }) => (step !== 'meet' || !isReview) && (step !== 'choose' || !isReview) && (step !== 'listen' || (canListen && group.listen))
  );
  const currentStep: Step = question?.step ?? 'meet';
  const skipButton = practice.skipCurrent && (
    <button
      type="button"
      onClick={practice.skipCurrent}
      disabled={!practice.canSkip}
      title={practice.canSkip ? undefined : 'This is the last one left'}
      className="text-button"
    >
      Skip for now
    </button>
  );

  return (
    <>
      <ol className="mt-4 flex gap-1.5" aria-label="Steps">
        {shownSteps.map(({ step, label }) => {
          const isCurrent = step === currentStep;
          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex-1 border-t-4 pt-1 text-[15px] font-bold ${
                isCurrent ? 'border-accent text-ink' : 'border-line text-muted'
              }`}
            >
              {label}
            </li>
          );
        })}
      </ol>

      {!question ? (
        <>
          <MixUpMeet group={group} />
          <div className="mt-5 flex items-center gap-2">
            <Button onClick={() => setQueue(questions.forLearning(canListen))}>Practice them</Button>
            {skipButton}
          </div>
        </>
      ) : (
        <>
          {/* One height for every question, so the answers below never move */}
          <div
            ref={boxRef}
            className="-mx-4 mt-4 h-[176px] overflow-y-auto overflow-x-hidden px-4 short:mt-2 short:h-[130px]"
          >
            {question.step === 'write' ? (
              <h1
                lang="uk"
                className="mb-3 break-words text-[calc(30px*var(--fit))] font-bold leading-[1.15] md:text-[calc(38px*var(--fit))]"
              >
                {question.word.ukrainian}
              </h1>
            ) : (
              <h1 className="mb-3 text-[calc(19px*var(--fit))] font-bold">
                {question.step === 'choose'
                  ? 'Which word fits?'
                  : group.listen === 'sentence'
                    ? 'Which word is in the sentence?'
                    : 'Which word do you hear?'}
              </h1>
            )}
            {question.step === 'listen' && spoken && (
              <SpeakButton text={spoken} label="Listen again" className="-ml-1 mb-1 h-14 w-14 bg-accent/10" />
            )}
            {(question.step !== 'listen' || isAnswered) && (
              <p className="text-[calc(21px*var(--fit))] leading-normal [text-wrap:pretty] md:text-[calc(24px*var(--fit))]">
                {question.step === 'listen' && group.listen === 'word' ? (
                  <>
                    <strong>{question.word.english}</strong> — <span lang="uk">{question.word.ukrainian}</span>
                  </>
                ) : (
                  <SentenceText
                    parts={question.parts}
                    mode="gap"
                    answer={!isAnswered ? 'hidden' : result === 'correct' ? 'correct' : 'shown'}
                  />
                )}
              </p>
            )}
          </div>

          {question.step === 'write' ? (
            <InputField
              value={value}
              onChange={newValue => !isAnswered && setAnswer({ ...answer, value: newValue, hint: '' })}
              onSubmit={check}
              state={result === 'correct' ? 'correct' : hint ? 'wrong' : 'neutral'}
              action={isAnswered ? 'Next' : 'Check'}
            />
          ) : (
            <div role="group" aria-label="Answers" className="flex gap-2">
              {group.words.map(({ english }) => {
                const isRight = isAnswered && english === question.word.english;
                const isWrong = picked === english && !isRight;
                return (
                  <button
                    key={english}
                    type="button"
                    disabled={isAnswered}
                    onClick={() =>
                      settle({ picked: english, result: english === question.word.english ? 'correct' : 'wrong' })
                    }
                    className={`h-16 min-w-0 flex-1 rounded-2xl border-2 px-1 text-[19px] font-bold md:text-[21px] ${
                      isRight
                        ? 'border-ok-ink bg-ok text-ok-ink'
                        : isWrong
                          ? 'border-warn-ink bg-warn text-warn-ink'
                          : 'border-edge bg-field enabled:hover:border-accent disabled:opacity-60'
                    }`}
                  >
                    {english}
                  </button>
                );
              })}
            </div>
          )}

          <div role="status" className="h-[104px] overflow-y-auto px-0.5 pt-2.5 font-semibold leading-snug">
            {result === 'correct' && <span className="text-ok-ink">Correct.</span>}
            {result === 'wrong' && <span className="text-warn-ink">It is “{question.word.english}”. </span>}
            {result === 'shown' && `The answer is “${question.word.english}”. It will come up again. `}
            {(result === 'wrong' || result === 'shown') && (
              <span lang="uk" className="font-medium">
                {group.tip}
              </span>
            )}
            {!isAnswered && hint && <span className="text-warn-ink">{hint}</span>}
          </div>

          <div className="flex h-12 items-center gap-2">
            {isAnswered ? (
              question.step !== 'write' && (
                <Button autoFocus onClick={next}>
                  Next
                </Button>
              )
            ) : (
              <div className="-ml-3 flex">
                {question.step === 'write' && (
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => settle({ value: '', hint: '', result: 'shown' })}
                    className="text-button"
                  >
                    Show answer
                  </button>
                )}
                {question.step === 'listen' && (
                  <button type="button" onClick={skipListening} className="text-button">
                    Can’t listen now
                  </button>
                )}
                {skipButton}
              </div>
            )}
          </div>
        </>
      )}
      <LookupHint />
    </>
  );
};

/** Practice of words that are easy to confuse: meet them, choose, listen, and write at the end. */
export const MixUpApp: React.FC<MixUpAppProps> = ({ practice, ...props }) => {
  // The same group can come up twice in a row, and then it has to start afresh
  const [round, setRound] = useState(0);
  const canListen = useSpeech().canSpeak;
  const startNext = (action: () => void) => () => {
    setRound(round + 1);
    action();
  };

  return (
    <MixUpRound
      // Voices load a moment after the page. A review that has already begun without them starts again with listening
      key={`${props.group.id} ${round} ${props.isReview && canListen}`}
      {...props}
      practice={{
        canSkip: practice.canSkip,
        learnCurrent: startNext(practice.learnCurrent),
        postponeCurrent: startNext(practice.postponeCurrent),
        skipCurrent: practice.skipCurrent && startNext(practice.skipCurrent),
      }}
    />
  );
};
