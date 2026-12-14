import { useState } from 'react';
import { BriefcaseBusiness, CalendarClock, Moon, RotateCcw, Store, Trophy, Wallet, Workflow } from 'lucide-react';
import { ROLL_NUMBER_PLACEHOLDER, type RouteKey } from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';
import { CoinIcon } from './CreditCoin';
import { Logo } from './Logo';
import { ConfirmDialog } from './Modal';

const NAV_ITEMS: { key: RouteKey; label: string; icon: typeof Store }[] = [
  { key: 'marketplace', label: 'Marketplace', icon: Store },
  { key: 'wallet', label: 'Wallet', icon: Wallet },
  { key: 'sessions', label: 'My Sessions', icon: CalendarClock },
  { key: 'mentor', label: 'Mentor Desk', icon: BriefcaseBusiness },
  { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { key: 'how-it-works', label: 'How It Works', icon: Workflow },
];

export function HeaderAndNav() {
  const {
    state,
    route,
    navigate,
    actingMemberId,
    actingBalance,
    balancePulse,
    setActingMember,
    resetDemo,
    toggleTheme,
    pushToast,
  } = useSkillSwap();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleThemeClick = () => {
    toggleTheme();
    pushToast('info', 'Skill Swap high-contrast theme is active.');
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[var(--card)]/95 backdrop-blur-md border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo left (full on sm+, icon-only on very small mobile) */}
          <a
            href="#marketplace"
            onClick={(e) => {
              e.preventDefault();
              navigate('marketplace');
            }}
            className="inline-flex items-center min-h-[44px] rounded-xl shrink-0"
          >
            <span className="hidden min-[400px]:inline-flex">
              <Logo variant="full" size="sm" />
            </span>
            <span className="inline-flex min-[400px]:hidden">
              <Logo variant="icon" size="sm" />
            </span>
          </a>

          {/* Navigation center */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map(({ key, label }) => {
              const active = route === key;
              return (
                <a
                  key={key}
                  href={`#${key}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(key);
                  }}
                  className={`nav-tab-link min-h-[44px] inline-flex items-center px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--surface)] text-[#C92260]'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)]/60'
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </nav>

          {/* Controls right */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="acting-as-select"
                className="sr-only sm:not-sr-only text-xs font-semibold text-[var(--muted)] whitespace-nowrap"
              >
                Acting as
              </label>
              <select
                id="acting-as-select"
                value={actingMemberId}
                onChange={(e) => setActingMember(e.target.value)}
                className="min-h-[44px] max-w-[92px] sm:max-w-[132px] px-2.5 py-1.5 rounded-xl text-sm font-semibold bg-[var(--card)] text-[var(--text)] border border-[var(--border-strong)] cursor-pointer transition-colors hover:border-[var(--neon)]"
              >
                {state.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => navigate('wallet')}
              aria-label={`Wallet balance: ${actingBalance} credits. Open Wallet`}
              className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3 rounded-xl bg-[var(--card)] text-[#B45309] border border-[var(--amber)]/50 text-sm font-bold tabular-nums whitespace-nowrap hover:border-[var(--amber)] transition-colors"
            >
              <span key={balancePulse} className={balancePulse > 0 ? 'animate-coin-flip inline-flex' : 'inline-flex'}>
                <CoinIcon className="w-4 h-4" />
              </span>
              <span>{actingBalance}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="Reset demo data"
              title="Reset Demo"
              className="btn-secondary min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2 xl:px-3 text-xs whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Reset Demo</span>
            </button>

            <button
              type="button"
              onClick={handleThemeClick}
              aria-label="Skill Swap theme active"
              title="Skill Swap theme active"
              className="btn-secondary min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--neon)] shrink-0"
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Fixed mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--card)]/95 backdrop-blur-md border-t border-[var(--border)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex overflow-x-auto no-scrollbar sm:justify-center">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = route === key;
            return (
              <a
                key={key}
                href={`#${key}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(key);
                }}
                className={`min-h-[56px] shrink-0 flex flex-col items-center justify-center gap-0.5 px-3 min-w-[70px] sm:min-w-[92px] text-[11px] font-semibold whitespace-nowrap transition-colors border-t-2 ${
                  active
                    ? 'border-[var(--neon)] text-[#C92260] bg-[var(--surface)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)]/50'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{label}</span>
              </a>
            );
          })}
        </div>
      </nav>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetDemo();
          setConfirmResetOpen(false);
        }}
        title="Reset Demo Data?"
        description={
          <p>
            This will restore the original 5 demo members, {state.offers.length} skill offers, seeded bookings, and ledger entries (Roll No: {ROLL_NUMBER_PLACEHOLDER}). Any bookings, ratings, or offers you created will be replaced.
          </p>
        }
        confirmLabel="Reset Demo"
        tone="danger"
      />
    </>
  );
}
