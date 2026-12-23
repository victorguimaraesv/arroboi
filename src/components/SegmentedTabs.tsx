/** Seletor segmentado P/B (período, região...). Acessível via `role="tab"`. */
export function SegmentedTabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { key: T; label: string }[];
  onChange: (key: T) => void;
}) {
  return (
    <div className="flex gap-1" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          role="tab"
          aria-selected={value === option.key}
          onClick={() => onChange(option.key)}
          className={`min-h-7 rounded-full border px-2 text-[9.5px] font-semibold ${
            value === option.key
              ? 'border-transparent bg-invert text-ink-invert'
              : 'border-line text-muted'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
