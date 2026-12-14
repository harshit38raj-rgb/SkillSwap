import { useId } from 'react';
import { Star } from 'lucide-react';

const LABELS: Record<number, string> = {
  1: '1 star – Needs work',
  2: '2 stars – Fair',
  3: '3 stars – Good',
  4: '4 stars – Very good',
  5: '5 stars – Excellent',
};

export function RatingRadioGroup({
  value,
  onChange,
  label = 'Rate this session',
}: {
  value: number | null;
  onChange: (value: number) => void;
  label?: string;
}) {
  const groupName = useId();
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-[var(--text)] dark:text-[var(--text)]">
        {label}
      </legend>
      <div className="flex flex-col gap-2" role="radiogroup">
        {[1, 2, 3, 4, 5].map((star) => {
          const checked = value === star;
          const id = `${groupName}-${star}`;
          return (
            <label
              key={star}
              htmlFor={id}
              className={`min-h-[44px] flex items-center gap-3 px-3.5 py-2 rounded-xl border cursor-pointer transition-colors ${
                checked
                  ? 'border-[var(--neon)] bg-[var(--card)] text-[var(--text)] dark:border-[var(--neon)] dark:bg-[var(--card)] dark:text-[var(--text)]'
                  : 'border-[var(--border)] bg-[var(--surface)] dark:border-[var(--border)] dark:bg-[var(--surface)] text-[var(--muted)] dark:text-[var(--muted)] hover:border-[var(--neon)]/60 hover:text-[var(--text)]'
              }`}
            >
              <input
                id={id}
                type="radio"
                name={groupName}
                value={star}
                checked={checked}
                onChange={() => onChange(star)}
                className="w-4 h-4 accent-[#F6C85F]"
              />
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < star ? 'fill-[var(--amber)] text-[var(--amber)]' : 'text-[var(--muted)]/40'
                    }`}
                  />
                ))}
              </span>
              <span className="text-sm font-medium">{LABELS[star]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
