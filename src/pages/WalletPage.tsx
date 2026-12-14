import { useMemo } from 'react';
import { CheckCircle2, Download, Vault, XCircle } from 'lucide-react';
import { CoinIcon } from '../components/CreditCoin';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { AmountChip, LedgerTypeBadge } from '../components/StatusBadge';
import { buildLedgerCsv, downloadCsvFile } from '../domain/csv';
import { formatDateTime, getMemberById, getMemberLedgerRows, getMemberLedgerSum } from '../domain/selectors';
import { useSkillSwap } from '../store/useSkillSwapStore';

export function WalletPage() {
  const { state, actingMemberId, actingBalance, balancePulse, pushToast, navigate } = useSkillSwap();
  const member = getMemberById(state, actingMemberId);
  const startingCredits = member?.startingCredits ?? 10;
  const ledgerSum = useMemo(() => getMemberLedgerSum(state, actingMemberId), [state, actingMemberId]);
  const rows = useMemo(() => getMemberLedgerRows(state, actingMemberId), [state, actingMemberId]);

  const reconciled = actingBalance === startingCredits + ledgerSum;
  const signedLedgerSum = ledgerSum > 0 ? `+${ledgerSum}` : `${ledgerSum}`;

  const handleDownloadCsv = () => {
    const csv = buildLedgerCsv(rows);
    const safeName = (member?.name ?? 'member').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    downloadCsvFile(`skill-swap-ledger-${safeName}.csv`, csv);
    pushToast('success', 'Ledger CSV downloaded (formula-safe).');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text)]">
            Wallet
          </h1>
          <p className="text-base text-[var(--muted)]">
            {member?.name ?? 'Member'}’s Credit Vault — every credit accounted for directly from your ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="btn-secondary min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 text-sm whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Download ledger CSV
        </button>
      </div>

      {/* Credit Vault Hero Card */}
      <section
        aria-label="Current credit balance"
        className="credit-vault relative overflow-hidden rounded-[20px] text-[var(--text)] p-2.5 sm:p-3"
      >
        <div className="credit-vault-stitch rounded-[14px] px-5 py-6 sm:px-7 sm:py-8 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--neon)]">
              <Vault className="w-4 h-4" aria-hidden="true" />
              <span>Credit Vault</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative inline-flex items-center justify-center">
                <span aria-hidden="true" className="hidden sm:block absolute -left-1.5 top-1.5 opacity-55">
                  <CoinIcon className="w-12 h-12" />
                </span>
                <span
                  key={balancePulse}
                  className={balancePulse > 0 ? 'animate-coin-flip relative inline-flex' : 'relative inline-flex'}
                >
                  <CoinIcon className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_8px_18px_rgba(246,200,95,0.32)]" />
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-5xl sm:text-6xl font-bold tabular-nums tracking-tight leading-none text-[var(--text)]">
                  {actingBalance}
                </span>
                <span className="text-sm sm:text-base font-semibold text-[var(--muted)]">
                  credit{actingBalance === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-2.5 border ${
              reconciled
                ? 'bg-[var(--bg)]/80 border-[var(--neon)]/45 text-[var(--text)]'
                : 'bg-[var(--surface)] border-[var(--red)]/70 text-[var(--red)]'
            }`}
          >
            {reconciled ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--neon)] shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="tabular-nums">
              Starting {startingCredits} + ledger ({signedLedgerSum}) = {actingBalance}{' '}
              {reconciled ? '(Reconciled)' : '(Mismatch)'}
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="ledger-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="ledger-heading" className="font-display text-xl font-bold text-[var(--text)]">
            Transaction Ledger
          </h2>
          <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
            {rows.length} entr{rows.length === 1 ? 'y' : 'ies'} · Newest first
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-10 text-center space-y-4">
            <EmptyStateIllustration variant="wallet" />
            <div className="space-y-1.5">
              <p className="font-display text-lg font-bold text-[var(--text)]">No transactions yet.</p>
              <p className="text-sm text-[var(--muted)]">
                Book a session or mark one completed as a mentor to see ledger entries here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('marketplace')}
              className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <>
            <div className="hidden md:block rounded-[18px] bg-[var(--card)] border border-[var(--border)] card-shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--muted)]">
                      <th scope="col" className="py-3 px-4">Date &amp; time</th>
                      <th scope="col" className="py-3 px-4">Type</th>
                      <th scope="col" className="py-3 px-4 text-right">Amount</th>
                      <th scope="col" className="py-3 px-4">Related session</th>
                      <th scope="col" className="py-3 px-4 text-right">Running balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ entry, runningBalance, offerTitle }) => (
                      <tr key={entry.id} className="ledger-row border-b border-[var(--border)] last:border-b-0">
                        <td className="py-3.5 px-4 text-[var(--muted)] tabular-nums whitespace-nowrap">{formatDateTime(entry.date)}</td>
                        <td className="py-3.5 px-4"><LedgerTypeBadge type={entry.type} /></td>
                        <td className="py-3.5 px-4 text-right"><AmountChip amount={entry.amount} /></td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[var(--text)]">{offerTitle}</div>
                          <div className="font-mono text-xs text-[var(--muted)]">{entry.bookingId}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-[var(--text)]">{runningBalance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <ul className="md:hidden space-y-3">
              {rows.map(({ entry, runningBalance, offerTitle }) => (
                <li key={entry.id} className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] card-shadow p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <LedgerTypeBadge type={entry.type} />
                    <AmountChip amount={entry.amount} />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-sm text-[var(--text)]">{offerTitle}</div>
                    <div className="font-mono text-xs text-[var(--muted)]">{entry.bookingId} · {formatDateTime(entry.date)}</div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
                    <span className="text-[var(--muted)]">Running balance</span>
                    <span className="font-mono font-bold tabular-nums text-sm text-[var(--text)]">{runningBalance} credits</span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
