import { useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Lock, Star } from 'lucide-react';
import { type BookSlotData } from '../domain/rules';
import { formatDateShort, formatRating, formatTimeShort, getMemberName, getUpcomingOrRecentSlots } from '../domain/selectors';
import { type Offer } from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';
import { CoinIcon, CreditPill } from './CreditCoin';
import { Modal } from './Modal';

export function SlotPickerModal({ offer, onClose }: { offer: Offer | null; onClose: () => void }) {
  const { state, actingBalance, actingMemberId, bookSlot, clockNow, navigate } = useSkillSwap();
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookSlotData | null>(null);
  const submittingRef = useRef(false);

  // Reset modal selection if the acting member or selected offer changes mid-modal
  useEffect(() => {
    setSelectedSlotId(null);
    setErrorMsg(null);
    setConfirmation(null);
    submittingRef.current = false;
    setIsSubmitting(false);
  }, [actingMemberId, offer?.id]);

  const handleClose = () => {
    setSelectedSlotId(null);
    setErrorMsg(null);
    submittingRef.current = false;
    setIsSubmitting(false);
    setConfirmation(null);
    onClose();
  };

  if (!offer) return null;

  const liveOffer = state.offers.find((o) => o.id === offer.id) ?? offer;
  const mentorName = getMemberName(state, liveOffer.mentorId);
  const slots = getUpcomingOrRecentSlots(liveOffer);
  const isOwnOffer = liveOffer.mentorId === actingMemberId;

  const handleConfirm = () => {
    if (!selectedSlotId || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorMsg(null);
    const result = bookSlot(liveOffer.id, selectedSlotId);
    if (result.ok && result.data) {
      setConfirmation(result.data);
      setSelectedSlotId(null);
    } else if (!result.ok) {
      setErrorMsg(result.error);
      setSelectedSlotId(null);
    }
    submittingRef.current = false;
    setIsSubmitting(false);
  };

  if (confirmation) {
    return (
      <Modal open={true} onClose={handleClose} title="Booking Confirmed!" maxWidthClass="max-w-md">
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--surface)] dark:bg-[var(--surface)] p-4 border border-[var(--neon)]/50">
            <CheckCircle2 className="w-8 h-8 text-[var(--neon)] dark:text-[var(--neon)] shrink-0 animate-check-pop" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-[var(--muted)] dark:text-[var(--muted)]">Booking ID</div>
              <div className="font-mono text-lg font-extrabold text-[var(--text)] dark:text-[var(--text)]">{confirmation.booking.id}</div>
            </div>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4 border-b border-[var(--border)] dark:border-[var(--border)] pb-2">
              <dt className="text-[var(--muted)] dark:text-[var(--muted)]">Skill</dt>
              <dd className="font-semibold text-right text-[var(--text)] dark:text-[var(--text)]">{confirmation.offerTitle}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border)] dark:border-[var(--border)] pb-2">
              <dt className="text-[var(--muted)] dark:text-[var(--muted)]">Time</dt>
              <dd className="font-semibold text-right text-[var(--text)] dark:text-[var(--text)]">
                {formatDateShort(confirmation.booking.start)}, {formatTimeShort(confirmation.booking.start)}–{formatTimeShort(confirmation.booking.end)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-[var(--border)] dark:border-[var(--border)] pb-2">
              <dt className="text-[var(--muted)] dark:text-[var(--muted)]">Cost held</dt>
              <dd className="font-mono font-semibold text-right text-[var(--neon-soft)] dark:text-[var(--neon-soft)]">
                −{confirmation.booking.cost} credit{confirmation.booking.cost === 1 ? '' : 's'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted)] dark:text-[var(--muted)]">New balance</dt>
              <dd className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--text)] dark:text-[var(--text)]">
                <CoinIcon className="w-4 h-4" />
                {confirmation.newBalance} credits
              </dd>
            </div>
          </dl>

          <p className="text-xs text-[var(--muted)] dark:text-[var(--muted)]">
            Credits are held in escrow until your mentor marks the session completed. Cancel at least 2 hours before start for a full refund.
          </p>

          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate('sessions');
              }}
              className="btn-secondary min-h-[44px] px-4 py-2 text-sm cursor-pointer"
            >
              View My Sessions
            </button>
            <button type="button" onClick={handleClose} className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer">
              Done
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={true} onClose={handleClose} title={liveOffer.title} maxWidthClass="max-w-lg">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[var(--muted)] dark:text-[var(--muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Mentor: <strong className="text-[var(--text)] dark:text-[var(--text)]">{mentorName}</strong></span>
            <span aria-hidden="true">·</span>
            <span>{liveOffer.level}</span>
            <span aria-hidden="true">·</span>
            <span>{liveOffer.durationMin} min</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[var(--amber)] text-[var(--amber)]" aria-hidden="true" />
              {formatRating(liveOffer.ratings)}
            </span>
          </div>
          <CreditPill cost={liveOffer.cost} />
        </div>

        <div className="text-xs font-medium text-[var(--muted)] dark:text-[var(--muted)] bg-[var(--surface)] dark:bg-[var(--surface)] px-3.5 py-2.5 rounded-xl border border-[var(--border)] dark:border-[var(--border)] flex items-center justify-between gap-2">
          <span>Your current balance</span>
          <span className="font-mono font-bold text-[var(--text)] dark:text-[var(--text)] inline-flex items-center gap-1.5">
            <CoinIcon className="w-4 h-4" />
            {actingBalance} credits
          </span>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-xl bg-[var(--surface)] border border-[var(--red)]/70 border-l-4 border-l-[var(--red)] text-[var(--text)] px-4 py-3 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-semibold text-[var(--text)] dark:text-[var(--text)] mb-1">Choose a time slot</legend>
          {slots.length === 0 ? (
            <p className="text-sm text-[var(--muted)] dark:text-[var(--muted)]">No time slots listed for this offer.</p>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => {
                const startMs = Date.parse(slot.start);
                const endIso = new Date(startMs + liveOffer.durationMin * 60_000).toISOString();
                const isTaken = slot.bookingId !== null;
                const isPast = startMs <= clockNow;
                const disabled = isTaken || isPast || isOwnOffer;
                const selected = selectedSlotId === slot.id;
                const statusText = isTaken ? 'Taken' : isPast ? 'Past' : null;

                return (
                  <label
                    key={slot.id}
                    className={`min-h-[52px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-colors ${
                      disabled
                        ? 'opacity-65 cursor-not-allowed bg-[var(--bg)] dark:bg-[var(--bg)] border-[var(--border)] dark:border-[var(--border)]'
                        : selected
                        ? 'cursor-pointer border-[var(--neon)] bg-[var(--card)] dark:border-[var(--neon)] dark:bg-[var(--card)]'
                        : 'cursor-pointer border-[var(--border)] dark:border-[var(--border)] bg-[var(--surface)] dark:bg-[var(--surface)] hover:border-[var(--neon)]/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="radio"
                        name="slot-choice"
                        value={slot.id}
                        checked={selected}
                        disabled={disabled}
                        onChange={() => {
                          setSelectedSlotId(slot.id);
                          setErrorMsg(null);
                        }}
                        className="w-4 h-4 accent-[#F6C85F] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--text)] dark:text-[var(--text)] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--neon)] dark:text-[var(--neon)] shrink-0" aria-hidden="true" />
                          <span>{formatDateShort(slot.start)}</span>
                        </div>
                        <div className="text-xs text-[var(--muted)] dark:text-[var(--muted)] flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{formatTimeShort(slot.start)} – {formatTimeShort(endIso)}</span>
                        </div>
                      </div>
                    </div>
                    {statusText ? (
                      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold bg-[var(--card)] text-[var(--muted)] border border-[var(--border)] dark:bg-[var(--card)] dark:text-[var(--muted)] shrink-0">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        {statusText}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[var(--neon-soft)] dark:text-[var(--neon-soft)] shrink-0">Open</span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[var(--border)] dark:border-[var(--border)]">
          <button
            type="button"
            onClick={handleClose}
            className="btn-secondary min-h-[44px] px-4 py-2 text-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selectedSlotId || isSubmitting || isOwnOffer}
            className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer"
          >
            {isSubmitting ? 'Booking…' : `Confirm booking (${liveOffer.cost} cr)`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
