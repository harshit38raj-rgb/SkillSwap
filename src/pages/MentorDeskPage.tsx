import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, Plus, Star, Trash2, User } from 'lucide-react';
import { CoinIcon, CreditPill } from '../components/CreditCoin';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { BookingStatusBadge } from '../components/StatusBadge';
import {
  formatDateShort,
  formatRating,
  formatTimeShort,
  getMemberName,
  getMentorBookings,
  getMentorOffers,
  getOfferById,
  getOpenSlotsCount,
  toDatetimeLocalValue,
} from '../domain/selectors';
import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_COST,
  MAX_SLOTS_PER_OFFER,
  MAX_TITLE_LENGTH,
  MIN_COST,
  type Category,
  type Level,
} from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';

function defaultSuggestedSlot(hoursAhead = 24): string {
  const nextHour = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  nextHour.setMinutes(0, 0, 0);
  return toDatetimeLocalValue(nextHour.getTime());
}

export function MentorDeskPage() {
  const { state, actingMemberId, clockNow, createOffer, completeBooking } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Programming');
  const [level, setLevel] = useState<Level>('Beginner');
  const [durationMin, setDurationMin] = useState<string>('60');
  const [cost, setCost] = useState<string>('2');
  const [slotInputs, setSlotInputs] = useState<string[]>([defaultSuggestedSlot(24)]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const completingRef = useRef<Set<string>>(new Set());

  const handleMarkCompleted = (bookingId: string) => {
    if (completingRef.current.has(bookingId)) return;
    completingRef.current.add(bookingId);
    completeBooking(bookingId);
    completingRef.current.delete(bookingId);
  };

  const myOffers = useMemo(() => getMentorOffers(state, actingMemberId), [state, actingMemberId]);
  const myBookings = useMemo(() => getMentorBookings(state, actingMemberId), [state, actingMemberId]);

  const addSlot = () => {
    if (slotInputs.length >= MAX_SLOTS_PER_OFFER) return;
    const last = slotInputs[slotInputs.length - 1];
    const baseMs = last && Number.isFinite(Date.parse(last)) ? Date.parse(last) : Date.now();
    setSlotInputs((prev) => [...prev, toDatetimeLocalValue(baseMs + 2 * 60 * 60 * 1000)]);
  };

  const removeSlot = (index: number) => {
    setSlotInputs((prev) => prev.filter((_, i) => i !== index));
    setFieldErrors((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!k.startsWith('slot-') && k !== 'slots') next[k] = v;
      }
      return next;
    });
  };

  const updateSlot = (index: number, value: string) => {
    setSlotInputs((prev) => prev.map((v, i) => (i === index ? value : v)));
    if (fieldErrors[`slot-${index}`] || fieldErrors.slots) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[`slot-${index}`];
        delete next.slots;
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormBannerError(null);
    const parsedDuration = /^-?\d+$/.test(durationMin.trim()) ? Number(durationMin.trim()) : NaN;
    const parsedCost = /^-?\d+(\.\d+)?$/.test(cost.trim()) ? Number(cost.trim()) : NaN;

    const result = createOffer({
      title,
      category,
      level,
      durationMin: parsedDuration,
      cost: parsedCost,
      slotStarts: slotInputs,
    });

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? { form: result.error });
      setFormBannerError(result.error);
      window.setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    setFieldErrors({});
    setFormBannerError(null);
    setTitle('');
    setCost('2');
    setDurationMin('60');
    setSlotInputs([defaultSuggestedSlot(26)]);
  };

  // Deduplicate identical messages in summary (e.g. promoted slot-0 error vs generic slots key)
  const errorEntries = Array.from(
    new Map(Object.entries(fieldErrors).map(([k, v]) => [v, k])).entries()
  ).map(([msg, key]) => [key, msg] as const);

  return (
    <div className="space-y-10">
      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text)]">
          Mentor Desk
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Publish new skill offers, manage open time slots, and mark started sessions completed to earn credits.
        </p>
      </div>

      <section aria-labelledby="create-offer-heading" className="rounded-[20px] bg-[var(--card)] border border-[var(--border)] card-shadow p-5 sm:p-7 space-y-6">
        <h2 id="create-offer-heading" className="font-display text-xl font-bold text-[var(--text)]">
          Create New Offer
        </h2>

        {(errorEntries.length > 0 || formBannerError) && (
          <div
            ref={errorSummaryRef}
            tabIndex={-1}
            role="alert"
            aria-labelledby="error-summary-title"
            className="rounded-xl bg-[var(--surface)] border border-[var(--red)]/70 border-l-4 border-l-[var(--red)] text-[var(--text)] p-4 space-y-2 outline-none"
          >
            <div id="error-summary-title" className="font-semibold text-sm flex items-center gap-2 text-[var(--red)]">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Please fix the following before publishing:
            </div>
            <ul className="list-disc pl-6 text-sm space-y-1">
              {errorEntries.length > 0 ? (
                errorEntries.map(([key, msg]) => <li key={key}>{msg}</li>)
              ) : (
                <li>{formBannerError}</li>
              )}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            <div className="sm:col-span-2 lg:col-span-6 space-y-1.5">
              <label htmlFor="offer-title" className="block text-sm font-semibold text-[var(--text)]">Skill title</label>
              <input
                id="offer-title"
                type="text"
                maxLength={MAX_TITLE_LENGTH}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) {
                    setFieldErrors((p) => {
                      const next = { ...p };
                      delete next.title;
                      return next;
                    });
                  }
                }}
                placeholder="e.g. Intro to CSS Grid"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'offer-title-error' : 'offer-title-hint'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)] placeholder:text-[var(--muted)]"
              />
              {fieldErrors.title ? (
                <p id="offer-title-error" role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.title}</p>
              ) : (
                <p id="offer-title-hint" className="text-xs text-[var(--muted)]">3–{MAX_TITLE_LENGTH} characters ({title.trim().length}/{MAX_TITLE_LENGTH})</p>
              )}
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="offer-category" className="block text-sm font-semibold text-[var(--text)]">Category</label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                aria-invalid={Boolean(fieldErrors.category)}
                aria-describedby={fieldErrors.category ? 'offer-category-error' : undefined}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {fieldErrors.category && <p id="offer-category-error" role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.category}</p>}
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="offer-level" className="block text-sm font-semibold text-[var(--text)]">Level</label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
                aria-invalid={Boolean(fieldErrors.level)}
                aria-describedby={fieldErrors.level ? 'offer-level-error' : undefined}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              {fieldErrors.level && <p id="offer-level-error" role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.level}</p>}
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="offer-duration" className="block text-sm font-semibold text-[var(--text)]">Duration (minutes)</label>
              <select
                id="offer-duration"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                aria-invalid={Boolean(fieldErrors.durationMin)}
                aria-describedby={fieldErrors.durationMin ? 'offer-duration-error' : undefined}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                {DURATIONS.map((d) => <option key={d} value={String(d)}>{d} minutes</option>)}
              </select>
              {fieldErrors.durationMin && <p id="offer-duration-error" role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.durationMin}</p>}
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label htmlFor="offer-cost" className="block text-sm font-semibold text-[var(--text)]">Credit cost ({MIN_COST}–{MAX_COST})</label>
              <input
                id="offer-cost"
                type="number"
                min={MIN_COST}
                max={MAX_COST}
                step={1}
                value={cost}
                onChange={(e) => {
                  setCost(e.target.value);
                  if (fieldErrors.cost) {
                    setFieldErrors((p) => {
                      const next = { ...p };
                      delete next.cost;
                      return next;
                    });
                  }
                }}
                aria-invalid={Boolean(fieldErrors.cost)}
                aria-describedby={fieldErrors.cost ? 'offer-cost-error' : 'offer-cost-hint'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-sm tabular-nums bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              />
              {fieldErrors.cost ? (
                <p id="offer-cost-error" role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.cost}</p>
              ) : (
                <p id="offer-cost-hint" className="text-xs text-[var(--muted)]">Whole credits only (integer {MIN_COST}–{MAX_COST})</p>
              )}
            </div>
          </div>

          <fieldset className="space-y-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm font-semibold text-[var(--text)]">
                Time slots ({slotInputs.length}/{MAX_SLOTS_PER_OFFER})
              </legend>
              <button
                type="button"
                onClick={addSlot}
                disabled={slotInputs.length >= MAX_SLOTS_PER_OFFER}
                className="btn-secondary min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add slot
              </button>
            </div>

            {fieldErrors.slots && slotInputs.length === 0 && (
              <p role="alert" className="text-xs font-semibold text-[var(--red)]">{fieldErrors.slots}</p>
            )}

            {slotInputs.length === 0 ? (
              <p className="text-sm text-[var(--muted)] italic">
                No time slots added yet. Click “Add slot” to propose a session time.
              </p>
            ) : (
              <div className="space-y-2.5">
                {slotInputs.map((val, idx) => {
                  const err = fieldErrors[`slot-${idx}`];
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <label htmlFor={`slot-input-${idx}`} className="sr-only">Slot {idx + 1} start date and time</label>
                        <input
                          id={`slot-input-${idx}`}
                          type="datetime-local"
                          value={val}
                          onChange={(e) => updateSlot(idx, e.target.value)}
                          aria-invalid={Boolean(err)}
                          aria-describedby={err ? `slot-error-${idx}` : undefined}
                          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
                        />
                        <button
                          type="button"
                          onClick={() => removeSlot(idx)}
                          aria-label={`Remove slot ${idx + 1}`}
                          className="btn-danger-outline min-h-[44px] min-w-[44px] inline-flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      {err && <p id={`slot-error-${idx}`} role="alert" className="text-xs font-semibold text-[var(--red)]">{err}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="pt-2">
            <button type="submit" className="btn-primary min-h-[46px] px-6 py-2.5 text-sm cursor-pointer">
              Publish Offer
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="mentor-bookings-heading" className="space-y-4">
        <h2 id="mentor-bookings-heading" className="font-display text-xl font-bold text-[var(--text)]">
          Bookings on My Offers ({myBookings.length})
        </h2>

        {myBookings.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-3 text-sm text-[var(--muted)]">
            <EmptyStateIllustration variant="mentor" />
            <p>No learners have booked your offers yet.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {myBookings.map((booking) => {
              const offer = getOfferById(state, booking.offerId);
              const learnerName = getMemberName(state, booking.learnerId);
              const started = clockNow >= Date.parse(booking.start);
              const isBooked = booking.status === 'Booked';

              return (
                <li
                  key={booking.id}
                  className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] card-shadow p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <BookingStatusBadge status={booking.status} />
                      <span className="font-mono text-xs font-semibold text-[var(--muted)]">{booking.id}</span>
                      {isBooked && started && (
                        <span className="text-xs font-semibold text-[var(--amber)]">Started · Ready to complete</span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[var(--text)]">
                      {offer?.title ?? 'Offer'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5" aria-hidden="true" />
                        Learner: {learnerName}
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
                  </div>
                  {isBooked && (
                    <button
                      type="button"
                      onClick={() => handleMarkCompleted(booking.id)}
                      className="btn-primary min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Mark Completed
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="my-offers-heading" className="space-y-4">
        <h2 id="my-offers-heading" className="font-display text-xl font-bold text-[var(--text)]">
          My Offers ({myOffers.length})
        </h2>

        {myOffers.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-8 text-center space-y-3 text-sm text-[var(--muted)]">
            <EmptyStateIllustration variant="mentor" />
            <p>You have not published any offers yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myOffers.map((offer) => {
              const openCount = getOpenSlotsCount(offer, clockNow);
              return (
                <article key={offer.id} className="interactive-card rounded-[18px] bg-[var(--card)] border border-[var(--border)] card-shadow p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--muted)]">
                        {offer.category} · {offer.level}
                      </div>
                      <h3 className="font-display text-base font-bold text-[var(--text)] mt-0.5">
                        {offer.title}
                      </h3>
                    </div>
                    <CreditPill cost={offer.cost} size="sm" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--muted)] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {offer.durationMin} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[var(--amber)] text-[var(--amber)]" aria-hidden="true" />
                      {formatRating(offer.ratings)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--neon)]">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {openCount} open / {offer.slots.length} total
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
