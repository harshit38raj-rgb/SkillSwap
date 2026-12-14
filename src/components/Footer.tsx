import { ROLL_NUMBER_PLACEHOLDER } from '../domain/types';
import { IntegrityPanel } from './IntegrityPanel';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="relative z-10 mt-16 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12 border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <IntegrityPanel />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[var(--border)]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <Logo variant="full" size="sm" />
            <p className="text-sm text-[var(--muted)]">
              Teach one hour. Learn one hour. Keep every credit honest.
            </p>
          </div>
          <p className="font-semibold text-sm text-[var(--text)] rounded-xl bg-[var(--card)] border border-[var(--border-strong)] px-3.5 py-2 self-start sm:self-auto whitespace-nowrap">
            Roll No: {ROLL_NUMBER_PLACEHOLDER}
          </p>
        </div>
      </div>
    </footer>
  );
}
