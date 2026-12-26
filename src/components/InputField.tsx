import React from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

interface InputFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  state: 'neutral' | 'wrong' | 'correct';
  /** Text of the button: "Check" or "Next". */
  action: string;
}

const STATES = {
  neutral: 'border-edge bg-field focus-within:border-accent',
  wrong: 'border-warn-ink bg-warn',
  correct: 'border-ok-ink bg-ok',
};

export const InputField: React.FC<InputFieldProps> = ({ value, onChange, onSubmit, state, action }) => (
  <form
    onSubmit={e => {
      e.preventDefault();
      onSubmit();
    }}
    className={`flex h-16 items-center gap-1 rounded-2xl border-2 pl-4 pr-1.5 md:pl-5 ${STATES[state]}`}
  >
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder="Type in English"
      aria-label="Your answer in English"
      aria-invalid={state === 'wrong'}
      autoFocus={window.innerWidth >= 768}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="none"
      spellCheck={false}
      enterKeyHint="go"
      className="h-full min-w-0 flex-1 bg-transparent text-[21px] font-semibold outline-none"
    />
    {value !== '' && (
      <button
        type="button"
        onMouseDown={e => e.preventDefault()}
        onClick={() => onChange('')}
        aria-label="Clear"
        className="icon-button -mr-1 text-muted"
      >
        <Icon name="close" size={18} />
      </button>
    )}
    <Button type="submit" onMouseDown={e => e.preventDefault()}>
      {action}
    </Button>
  </form>
);
