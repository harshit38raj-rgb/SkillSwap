import { ArrowDownRight, ArrowUpRight, Ban, CalendarCheck, CheckCircle2, Coins, RotateCcw } from 'lucide-react';
import { type BookingStatus, type LedgerEntryType } from '../domain/types';

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  if (status === 'Booked') {
    return (
      <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--neon)] border border-[var(--neon)] whitespace-nowrap shrink-0">
        <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
        Booked
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-[var(--neon)] text-[var(--ink-on-neon)] border border-[var(--neon)] whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Completed
      </span>
    );
  }
  return (
    <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--muted)] border border-[var(--border-strong)] whitespace-nowrap shrink-0">
      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
      Cancelled
    </span>
  );
}

export function LedgerTypeBadge({ type }: { type: LedgerEntryType }) {
  switch (type) {
    case 'booking':
      return (
        <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)] whitespace-nowrap">
          <ArrowDownRight className="w-3.5 h-3.5 text-[var(--red)]" aria-hidden="true" />
          Booking
        </span>
      );
    case 'refund':
      return (
        <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--cyan)] border border-[var(--cyan)]/45 whitespace-nowrap">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Refund
        </span>
      );
    case 'earning':
      return (
        <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--neon)] border border-[var(--neon)]/55 whitespace-nowrap">
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          Earning
        </span>
      );
    case 'compensation':
      return (
        <span className="micro-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--surface)] text-[var(--amber)] border border-[var(--amber)]/55 whitespace-nowrap">
          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
          Compensation
        </span>
      );
  }
}

export function AmountChip({ amount }: { amount: number }) {
  const isPositive = amount > 0;
  const isNegative = amount < 0;
  const formatted = isPositive ? `+${amount}` : isNegative ? `${amount}` : '0';

  if (isPositive) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-bold tabular-nums bg-[var(--surface)] text-[var(--neon)] border border-[var(--neon)]/45 whitespace-nowrap">
        <span aria-hidden="true">▲</span>
        <span>{formatted}</span>
        <span className="sr-only">credits gained</span>
      </span>
    );
  }
  if (isNegative) {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-bold tabular-nums bg-[var(--surface)] text-[var(--red)] border border-[var(--red)]/45 whitespace-nowrap">
        <span aria-hidden="true">▼</span>
        <span>{formatted}</span>
        <span className="sr-only">credits spent</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-bold tabular-nums bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)] whitespace-nowrap">
      <span>0</span>
      <span className="sr-only">credits change</span>
    </span>
  );
}
