interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string; count?: number }[];
}

/** A row of buttons, one of which is always selected. */
export const Segmented = <T extends string>({ label, value, onChange, options }: SegmentedProps<T>) => (
  <div role="group" aria-label={label} className="flex gap-1 rounded-[14px] bg-page p-1">
    {options.map(option => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={`min-h-11 min-w-0 flex-1 rounded-[10px] px-1 text-[15px] font-bold leading-tight ${
          option.value === value ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
        }`}
      >
        {option.label}
        {option.count !== undefined && <span className="block text-sm font-medium">{option.count}</span>}
      </button>
    ))}
  </div>
);
