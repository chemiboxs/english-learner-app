import React, { useState } from 'react';
import { clearHistory } from '../progress/history';
import { clearListTimes } from '../progress/listTime';
import { hasPin, isRightPin, savePin } from '../progress/parentPin';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

const PinInput: React.FC<{ id: string; label: string; value: string; onChange: (value: string) => void }> = ({
  id,
  label,
  value,
  onChange,
}) => (
  <div className="mt-4">
    <label htmlFor={id} className="mb-1.5 block font-bold">
      {label}
    </label>
    {/* Not a password field: the browser would offer to save it, and then fill it in for the child */}
    <input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoFocus={id === 'pin'}
      value={value}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
      style={{ WebkitTextSecurity: 'disc' } as React.CSSProperties}
      className="h-12 w-full rounded-xl border-2 border-edge bg-field px-4 text-[21px] tracking-[0.3em] outline-none focus:border-accent"
    />
  </div>
);

/** For a parent, opened by the address with "?clear-summary". The first time it asks to choose a PIN. */
export const ClearSummaryDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [isNew] = useState(() => !hasPin());
  const [pin, setPin] = useState('');
  const [repeated, setRepeated] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'pin' | 'confirm' | 'done'>('pin');

  const submit = async () => {
    if (pin.length !== 4) return setError('The PIN has 4 digits.');
    if (isNew) {
      if (pin !== repeated) return setError('The two PINs are different.');
      await savePin(pin);
    } else if (!(await isRightPin(pin))) {
      setPin('');
      return setError('Wrong PIN.');
    }
    setStep('confirm');
  };

  if (step === 'confirm') {
    return (
      <ConfirmDialog
        title="Clear the weekly summary?"
        message="All its weeks and times on this device will be deleted. This cannot be undone. Learned words and “Tricky words” stay."
        confirmLabel="Clear"
        onConfirm={() => {
          clearHistory();
          clearListTimes();
          setStep('done');
        }}
        onCancel={onClose}
      />
    );
  }

  return (
    <Modal labelledBy="pin-title" onClose={onClose}>
      <form
        noValidate
        className="overflow-y-auto p-6"
        onSubmit={e => {
          e.preventDefault();
          if (step === 'done') onClose();
          else void submit();
        }}
      >
        <h2 id="pin-title" className="text-[21px] font-bold">
          {step === 'done' ? 'Weekly summary cleared' : isNew ? 'Choose a parent PIN' : 'Parent PIN'}
        </h2>
        {step === 'done' ? (
          <p className="mt-2 text-muted">Counting starts again today.</p>
        ) : (
          <>
            <p className="mt-2 text-muted">
              {isNew
                ? 'It will be needed to clear the weekly summary on this device. Do not use the PIN of your phone or bank card.'
                : 'Enter it to clear the weekly summary.'}
            </p>
            <PinInput id="pin" label={isNew ? 'New PIN, 4 digits' : 'PIN'} value={pin} onChange={setPin} />
            {isNew && <PinInput id="pin-again" label="The same PIN again" value={repeated} onChange={setRepeated} />}
            <p role="status" className="mt-2 min-h-6 font-semibold text-warn-ink">
              {error}
            </p>
          </>
        )}
        <div className="mt-4 flex justify-end gap-2">
          {step !== 'done' && (
            <Button onClick={onClose} variant="outline">
              Cancel
            </Button>
          )}
          <Button type="submit">{step === 'done' ? 'Close' : isNew ? 'Save PIN' : 'Next'}</Button>
        </div>
      </form>
    </Modal>
  );
};
