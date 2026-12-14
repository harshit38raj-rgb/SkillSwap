import { useMemo, useState } from 'react';
import { CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';
import { runIntegrityCheck } from '../domain/selectors';
import { runAllSelfTests, type SelfTestResult } from '../domain/tests';
import { useSkillSwap } from '../store/useSkillSwapStore';

export function IntegrityPanel() {
  const { state } = useSkillSwap();
  const report = useMemo(() => runIntegrityCheck(state), [state]);
  const [testResults, setTestResults] = useState<SelfTestResult[] | null>(null);

  const passedCount = testResults ? testResults.filter((r) => r.passed).length : 0;

  return (
    <section
      aria-label="Credit integrity check and self-tests"
      className="rounded-[20px] bg-[var(--card)] dark:bg-[var(--card)] border border-[var(--border)] dark:border-[var(--border)] card-shadow p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-[var(--text)] dark:text-[var(--text)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--neon)] dark:text-[var(--neon)]" aria-hidden="true" />
            Credit Integrity Check
          </h2>
          <p className="text-sm text-[var(--muted)] dark:text-[var(--muted)]">
            Every member balance is derived from starting credits plus ledger entries, and active bookings hold credits in escrow until completed or cancelled.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border ${
              report.passed
                ? 'bg-[var(--surface)] text-[var(--neon)] border-[var(--neon)]/55'
                : 'bg-[var(--surface)] text-[var(--red)] border-[var(--red)]/70'
            }`}
          >
            {report.passed ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <XCircle className="w-4 h-4" aria-hidden="true" />
            )}
            {report.passed ? 'PASS · Conserved' : 'FAIL · Mismatch'}
          </span>

          <button
            type="button"
            onClick={() => setTestResults(runAllSelfTests())}
            className="btn-primary min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Run self-test
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-[var(--surface)] dark:bg-[var(--surface)] px-4 py-3 border border-[var(--border)] dark:border-[var(--border)]">
          <div className="text-xs font-medium text-[var(--muted)] dark:text-[var(--muted)]">
            Member balances sum
          </div>
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--text)] dark:text-[var(--text)]">
            {report.totalMemberBalances} credits
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface)] dark:bg-[var(--surface)] px-4 py-3 border border-[var(--border)] dark:border-[var(--border)]">
          <div className="text-xs font-medium text-[var(--muted)] dark:text-[var(--muted)]">
            Held in active bookings
          </div>
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--text)] dark:text-[var(--text)]">
            {report.activeEscrowCredits} credits
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface)] dark:bg-[var(--surface)] px-4 py-3 border border-[var(--border)] dark:border-[var(--border)]">
          <div className="text-xs font-medium text-[var(--muted)] dark:text-[var(--muted)]">
            Total conserved vs starting
          </div>
          <div className="font-mono text-lg font-bold tabular-nums text-[var(--neon-soft)] dark:text-[var(--neon-soft)]">
            {report.combinedCredits} / {report.totalStartingCredits}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)] dark:border-[var(--border)] text-xs font-semibold text-[var(--muted)] dark:text-[var(--muted)]">
              <th scope="col" className="py-2 pr-4">Member</th>
              <th scope="col" className="py-2 px-3 text-right">Starting</th>
              <th scope="col" className="py-2 px-3 text-right">Ledger</th>
              <th scope="col" className="py-2 px-3 text-right">Balance</th>
              <th scope="col" className="py-2 pl-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {report.members.map((row) => (
              <tr key={row.memberId} className="ledger-row border-b border-[var(--border)] last:border-b-0">
                <td className="py-2 pr-4 font-medium text-[var(--text)]">{row.name}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--muted)]">{row.startingCredits}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--muted)]">
                  {row.ledgerSum > 0 ? `+${row.ledgerSum}` : row.ledgerSum}
                </td>
                <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-[var(--text)]">{row.computedBalance}</td>
                <td className="py-2 pl-3 text-right">
                  {row.reconciled && row.nonNegative ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--neon)]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Pass
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--red)]">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Fail
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {testResults && (
        <div
          className="pt-4 border-t border-[var(--border)] dark:border-[var(--border)] space-y-3"
          role="region"
          aria-live="polite"
          aria-label="Self-test results"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[var(--text)] dark:text-[var(--text)]">
              Self-test results: {passedCount} / {testResults.length} passed
            </h3>
            <button
              type="button"
              onClick={() => setTestResults(null)}
              className="min-h-[44px] inline-flex items-center px-2 text-xs font-semibold text-[var(--neon)] dark:text-[var(--neon)] hover:underline rounded-lg"
            >
              Hide results
            </button>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {testResults.map((t) => (
              <li
                key={t.id}
                className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs border ${
                  t.passed
                    ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                    : 'bg-[var(--surface)] border-[var(--red)]/70 text-[var(--text)]'
                }`}
              >
                {t.passed ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--neon)]" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--red)]" aria-hidden="true" />
                )}
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold">
                    {t.id}. {t.name} — {t.passed ? 'PASS' : 'FAIL'}
                  </div>
                  <div className="opacity-90 break-words">{t.detail}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
