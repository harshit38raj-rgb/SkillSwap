import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Clock, List, Star, User } from 'lucide-react';
import { CoinIcon } from '../components/CreditCoin';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { ConfirmDialog, Modal } from '../components/Modal';
import { RatingRadioGroup } from '../components/RatingRadioGroup';
import { BookingStatusBadge } from '../components/StatusBadge';
import { getCancellationQuote } from '../domain/rules';
import { formatDateShort, formatTimeShort, getLearnerSessions, getMemberName, getOfferById } from '../domain/selectors';
import { type Booking, type BookingStatus } from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';

type SessionFilterTab = 'All' | BookingStatus;
const TABS: SessionFilterTab[] = ['All', 'Booked', 'Completed', 'Cancelled'];

export function MySessionsPage() {
  const { state, actingMemberId, clockNow, cancelBooking, rateBooking, navigate } = useSkillSwap();
  const [tab, setTab] = useState<SessionFilterTab>('All');
  const [viewMode, setViewMode] = useState<'list' | 'agenda'>('list');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [rateTarget, setRateTarget] = useState<Booking | null>(null);
  const [selectedRating, setSelectedRating] = useState<number | null>(5);
  const [rateError, setRateError] = useState<string | null>(null);
  const cancelLockRef = useRef(false);
  const rateLockRef = useRef(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Close dialogs safely if acting member switches mid-flow
  useEffect(() => {
    setCancelTarget(null);
    setRateTarget(null);
    setRateError(null);
    cancelLockRef.current = false;
    rateLockRef.current = false;
    setCancelBusy(false);
  }, [actingMemberId]);

  const allSessions = useMemo(() => getLearnerSessions(state, actingMemberId), [state, actingMemberId]);

  const counts = useMemo(() => {
    const map: Record<SessionFilterTab, number> = { All: allSessions.length, Booked: 0, Completed: 0, Cancelled: 0 };
    for (const s of allSessions) map[s.status] += 1;
    return map;
  }, [allSessions]);

  const visibleSessions = useMemo(
    () => (tab === 'All' ? allSessions : allSessions.filter((b) => b.status === tab)),
    [allSessions, tab]
  );

  const agendaGroups = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const s of visibleSessions) {
      const key = formatDateShort(s.start);
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [visibleSessions]);

  const cancelQuote = cancelTarget ? getCancellationQuote(cancelTarget, clockNow) : null;

  const renderSessionCard = (booking: Booking) => {
    const offer = getOfferById(state, booking.offerId);
    const mentorName = getMemberName(state, booking.mentorId);
    const canCancel = booking.status === 'Booked';
    const canRate = booking.status === 'Completed' && booking.rating === null;

    return (
      <li
        key={booking.id}
        className="rounded-[20px] bg-[var(--card)] border border-[var(--border)] card-shadow p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookingStatusBadge status={booking.status} />
            <span className="font-mono text-xs font-semibold text-[var(--muted)]">{booking.id}</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[var(--text)]">
            {offer?.title ?? 'Removed offer'}
          </h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              Mentor: {mentorName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {formatDateShort(booking.start)}, {formatTimeShort(booking.start)}–{formatTimeShort(booking.end)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)] tabular-nums">
              <CoinIcon className="w-4 h-4" />
              {booking.cost} credit{booking.cost === 1 ? '' : 's'}
            </span>
          </div>
          {booking.rating !== null && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--amber)]">
              <Star className="w-3.5 h-3.5 fill-[var(--amber)] text-[var(--amber)]" aria-hidden="true" />
              You rated this {booking.rating}/5
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelTarget(booking)}
              className="btn-danger-outline min-h-[44px] px-4 py-2 text-sm whitespace-nowrap cursor-pointer"
            >
              Cancel booking
            </button>
          )}
          {canRate && (
            <button
              type="button"
              onClick={() => {
                setRateTarget(booking);
                setSelectedRating(5);
                setRateError(null);
              }}
              className="btn-primary min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm whitespace-nowrap cursor-pointer"
            >
              <Star className="w-4 h-4" aria-hidden="true" />
              Rate session
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text)]">
            My Sessions
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Sessions you booked as a learner. Cancel 2+ hours before start for a full refund; late cancellations refund half (rounded down).
          </p>
        </div>

        <div role="group" aria-label="View mode" className="inline-flex rounded-xl p-1 bg-[var(--card)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold transition-colors ${viewMode === 'list' ? 'bg-[var(--neon)] text-[var(--bg)]' : 'text-[var(--muted)] hover:text-[var(--text)]'}`}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            aria-pressed={viewMode === 'agenda'}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold transition-colors ${viewMode === 'agenda' ? 'bg-[var(--neon)] text-[var(--bg)]' : 'text-[var(--muted)] hover:text-[var(--text)]'}`}
          >
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
            Agenda
          </button>
        </div>
      </div>

      <div role="tablist" aria-label="Filter sessions by status" className="flex flex-wrap gap-2">
        {TABS.map((t, index) => {
          const active = tab === t;
          return (
            <button
              key={t}
              id={`sessions-tab-${t.toLowerCase()}`}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="sessions-tabpanel"
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => {
                let nextIdx = -1;
                if (e.key === 'ArrowRight') nextIdx = (index + 1) % TABS.length;
                else if (e.key === 'ArrowLeft') nextIdx = (index - 1 + TABS.length) % TABS.length;
                else if (e.key === 'Home') nextIdx = 0;
                else if (e.key === 'End') nextIdx = TABS.length - 1;
                if (nextIdx >= 0) {
                  e.preventDefault();
                  setTab(TABS[nextIdx]);
                  tabRefs.current[nextIdx]?.focus();
                }
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors tabular-nums ${
                active ? 'bg-[var(--neon)] text-[var(--bg)] shadow-sm' : 'bg-[var(--card)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--neon)] hover:text-[var(--neon)]'
              }`}
            >
              {t} ({counts[t]})
            </button>
          );
        })}
      </div>

      <div
        id="sessions-tabpanel"
        role="tabpanel"
        aria-labelledby={`sessions-tab-${tab.toLowerCase()}`}
      >
        {visibleSessions.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-10 text-center space-y-4">
            <EmptyStateIllustration variant="sessions" />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-[var(--text)]">
                No {tab === 'All' ? '' : tab.toLowerCase() + ' '}sessions yet.
              </h2>
              <p className="text-sm text-[var(--muted)]">Visit the Marketplace to book a peer session with your time credits.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('marketplace')}
              className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <section aria-labelledby="sessions-list-heading">
            <h2 id="sessions-list-heading" className="sr-only">
              {tab} sessions list
            </h2>
            <ul className="space-y-4">{visibleSessions.map(renderSessionCard)}</ul>
          </section>
        ) : (
          <div className="space-y-6">
            {agendaGroups.map(([day, items]) => (
              <div key={day} className="space-y-3">
                <h2 className="font-display text-base font-bold text-[var(--text)] flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[var(--neon)]" aria-hidden="true" />
                  {day}
                </h2>
                <ul className="space-y-3">{items.map(renderSessionCard)}</ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={cancelTarget !== null}
        busy={cancelBusy}
        onClose={() => {
          setCancelTarget(null);
          cancelLockRef.current = false;
          setCancelBusy(false);
        }}
        onConfirm={() => {
          if (!cancelTarget || cancelLockRef.current) return;
          cancelLockRef.current = true;
          setCancelBusy(true);
          cancelBooking(cancelTarget.id);
          setCancelTarget(null);
          cancelLockRef.current = false;
          setCancelBusy(false);
        }}
        title="Cancel this booking?"
        tone="danger"
        confirmLabel={cancelQuote ? `Cancel & refund ${cancelQuote.refund} cr` : 'Cancel booking'}
        description={
          cancelTarget && cancelQuote ? (
            <div className="space-y-3">
              <p>
                Session: <strong>{getOfferById(state, cancelTarget.offerId)?.title}</strong> (<span className="font-mono">{cancelTarget.id}</span>)
              </p>
              <div className="rounded-xl bg-[var(--surface)] p-3.5 border border-[var(--border)] space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span>Session cost</span>
                  <span className="font-mono font-semibold">{cancelTarget.cost} cr</span>
                </div>
                <div className="flex justify-between text-[var(--neon)]">
                  <span>Your refund</span>
                  <span className="font-mono font-bold">+{cancelQuote.refund} cr</span>
                </div>
                {cancelQuote.compensation > 0 && (
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Mentor compensation (under 2h)</span>
                    <span className="font-mono font-bold">+{cancelQuote.compensation} cr</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">
                {cancelQuote.isFullRefund
                  ? 'Because this session starts at least 2 hours from now, you receive a full refund and the slot reopens.'
                  : 'Because this session starts in less than 2 hours (or has already started), you receive floor(cost × 0.5) and the mentor receives the remainder to conserve total credits.'}
              </p>
            </div>
          ) : null
        }
      />

      <Modal
        open={rateTarget !== null}
        onClose={() => {
          setRateTarget(null);
          setRateError(null);
          rateLockRef.current = false;
        }}
        title="Rate completed session"
        maxWidthClass="max-w-md"
      >
        {rateTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (rateLockRef.current) return;
              if (selectedRating === null) {
                setRateError('Please select a star rating from 1 to 5.');
                return;
              }
              rateLockRef.current = true;
              const res = rateBooking(rateTarget.id, selectedRating);
              if (res.ok) {
                setRateTarget(null);
                setRateError(null);
              } else {
                setRateError(res.error);
              }
              rateLockRef.current = false;
            }}
            className="space-y-5"
          >
            <p className="text-sm text-[var(--muted)]">
              How was <strong className="text-[var(--text)]">{getOfferById(state, rateTarget.offerId)?.title}</strong> with <strong className="text-[var(--text)]">{getMemberName(state, rateTarget.mentorId)}</strong>?
            </p>
            {rateError && (
              <div role="alert" className="rounded-xl bg-[var(--surface)] border border-[var(--red)]/70 border-l-4 border-l-[var(--red)] text-[var(--text)] px-4 py-3 text-sm font-medium">
                {rateError}
              </div>
            )}
            <RatingRadioGroup
              value={selectedRating}
              onChange={(val) => {
                setSelectedRating(val);
                setRateError(null);
              }}
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRateTarget(null);
                  setRateError(null);
                }}
                className="btn-secondary min-h-[44px] px-4 py-2 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer">
                Submit rating
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
