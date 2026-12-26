import React from 'react';
import { Icon } from './Icon';

interface SelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}

/** The list of the browser itself: on phones it opens as the usual picker. */
export const Select: React.FC<SelectProps> = ({ id, value, onChange, options }) => (
  <div className="relative">
    <select
      id={id}
      value={value}
      onChange={e => onChange(e.target.value)}
      className="h-12 w-full appearance-none truncate rounded-xl border-2 border-edge bg-field pl-4 pr-11 text-[17px] font-medium text-ink"
    >
      {options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
      <Icon name="down" size={18} />
    </span>
  </div>
);
