import React, { useId } from 'react';

interface ToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  label: string;
  help: string;
}

export const Toggle: React.FC<ToggleProps> = ({ enabled, onChange, label, help }) => {
  const id = useId();

  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-[17px] font-bold">{label}</span>
        <span className="block text-[15px] text-muted">{help}</span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className="flex h-11 w-[60px] shrink-0 items-center rounded-full"
      >
        <span className={`flex h-[34px] w-full rounded-full p-1 ${enabled ? 'justify-end bg-accent' : 'bg-edge'}`}>
          <span className="h-[26px] w-[26px] rounded-full bg-surface" />
        </span>
      </button>
    </div>
  );
};
