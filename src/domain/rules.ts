import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_ACTIVE_BOOKINGS,
  MAX_COST,
  MAX_OFFERS,
  MAX_SLOTS_PER_OFFER,
  MAX_TITLE_LENGTH,
  MIN_COST,
  MIN_TITLE_LENGTH,
  TWO_HOURS_MS,
  type AppState,
  type Booking,
  type Category,
  type DurationMin,
  type LedgerEntry,
  type Level,
  type Offer,
  type RuleResult,
  type Slot,
} from './types';
import { getActiveBookingsCount, getMemberBalance, getOfferById } from './selectors';

const MINUTE_MS = 60 * 1000;
const DEFAULT_FALLBACK_DURATION_MINUTES = 60;
const DAYS_PER_TWO_YEARS = 2 * 365;
const HOURS_PER_DAY = 24;

function randomToken(now: number): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  }
  const timePart = Math.abs(Math.floor(now)).toString(36).slice(-4).toUpperCase();
  const randPart = Math.floor(Math.random() * 1679616).toString(36).padStart(4, '0').toUpperCase();
  return `${timePart}${randPart}`.slice(0, 6);
}

function nextBookingId(state: AppState, now: number): { id: string; nextCounter: number } {
  let counter = state.bookingCounter;
  const existing = new Set(state.bookings.map((b) => b.id));
  let candidate = `BK-${String(counter).padStart(4, '0')}-${randomToken(now)}`;
  while (existing.has(candidate)) {
    counter += 1;
    candidate = `BK-${String(counter).padStart(4, '0')}-${randomToken(now + counter)}`;
  }
  return { id: candidate, nextCounter: counter + 1 };
}

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 80;
}

function nextLedgerId(state: AppState, suffix: string): string {
  const existing = new Set(state.ledger.map((l) => l.id));
  let num = state.ledger.length + 1;
  let candidate = `LDG-${String(num).padStart(6, '0')}-${suffix}`;
  while (existing.has(candidate)) {
    num += 1;
    candidate = `LDG-${String(num).padStart(6, '0')}-${suffix}`;
  }
  return candidate;
}

export interface BookSlotInput {
  learnerId: string;
  offerId: string;
  slotId: string;
}

export interface BookSlotData {
  booking: Booking;
  newBalance: number;
  offerTitle: string;
}

/**
 * Attempts to book a slot for a learner using an immutable state transition.
 * Enforces member/offer validity, no self-booking, open future slot, max 3 active bookings,
 * no time overlaps, and sufficient credit balance before deducting cost into escrow.
 */
export function bookSlot(
  state: AppState,
  input: BookSlotInput,
  now: number
): RuleResult<BookSlotData> {
  if (!Number.isFinite(now)) return { ok: false, error: 'Invalid timestamp.' };
  if (!input || !isValidId(input.learnerId) || !isValidId(input.offerId) || !isValidId(input.slotId)) {
    return { ok: false, error: 'Invalid booking request.' };
  }
  const learner = state.members.find((m) => m.id === input.learnerId);
  if (!learner) return { ok: false, error: 'Selected member does not exist.' };
  const offer = getOfferById(state, input.offerId);
  if (!offer) return { ok: false, error: 'Offer not found.' };

  if (offer.mentorId === input.learnerId) {
    return { ok: false, error: 'You cannot book your own offer.' };
  }

  const slot = offer.slots.find((s) => s.id === input.slotId);
  if (!slot || slot.bookingId !== null) {
    return { ok: false, error: 'This slot is already taken. Please choose another.' };
  }

  const startMs = Date.parse(slot.start);
  if (!Number.isFinite(startMs) || startMs <= now) {
    return { ok: false, error: 'This slot is in the past and cannot be booked.' };
  }

  if (getActiveBookingsCount(state, input.learnerId) >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: 'Booking limit reached: you can hold at most 3 active bookings.',
    };
  }

  const endMs = startMs + offer.durationMin * MINUTE_MS;
  const hasClash = state.bookings.some((b) => {
    if (b.learnerId !== input.learnerId || b.status !== 'Booked') return false;
    const existingStart = Date.parse(b.start);
    const existingEnd = Date.parse(b.end);
    if (!Number.isFinite(existingStart) || !Number.isFinite(existingEnd)) return false;
    return startMs < existingEnd && existingStart < endMs;
  });
  if (hasClash) {
    return {
      ok: false,
      error: 'Time clash: you already have a session that overlaps this time.',
    };
  }

  const balance = getMemberBalance(state, input.learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits: this session costs ${offer.cost}, you have ${balance}.`,
    };
  }

  const { id: bookingId, nextCounter } = nextBookingId(state, now);
  const nowIso = new Date(now).toISOString();
  const booking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: input.learnerId,
    mentorId: offer.mentorId,
    start: slot.start,
    end: new Date(endMs).toISOString(),
    cost: offer.cost,
    status: 'Booked',
    rating: null,
    createdAt: nowIso,
  };

  const ledgerEntry: LedgerEntry = {
    id: nextLedgerId(state, 'B'),
    memberId: input.learnerId,
    type: 'booking',
    amount: -offer.cost,
    date: nowIso,
    bookingId,
    description: `Booked ${offer.title}`,
  };

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id !== offer.id
        ? o
        : {
            ...o,
            slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId } : s)),
          }
    ),
    bookings: [...state.bookings, booking],
    ledger: [...state.ledger, ledgerEntry],
    bookingCounter: nextCounter,
  };

  const newBalance = getMemberBalance(nextState, input.learnerId);
  return {
    ok: true,
    state: nextState,
    message: `Booked ${offer.title} (${bookingId}). New balance: ${newBalance} credits.`,
    data: { booking, newBalance, offerTitle: offer.title },
  };
}

export interface CancelBookingInput {
  bookingId: string;
  actorId: string;
}

export interface CancelBookingData {
  bookingId: string;
  refund: number;
  compensation: number;
}

/**
 * Computes the refund and mentor compensation for cancelling a booking at timestamp `now`.
 * Grants a full refund when cancelled at least REFUND_WINDOW_HOURS (2h) before start,
 * otherwise floor(cost * 0.5) to the learner and the remainder to the mentor.
 */
export function getCancellationQuote(
  booking: Booking,
  now: number
): { refund: number; compensation: number; isFullRefund: boolean } {
  const startMs = Date.parse(booking.start);
  const isFullRefund = Number.isFinite(startMs) && startMs - now >= TWO_HOURS_MS;
  const refund = isFullRefund ? booking.cost : Math.floor(booking.cost * 0.5);
  return { refund, compensation: booking.cost - refund, isFullRefund };
}

/**
 * Cancels an active Booked session for the owning learner, reopens the slot,
 * and records refund (and late-cancellation compensation if applicable) ledger entries.
 */
export function cancelBooking(
  state: AppState,
  input: CancelBookingInput,
  now: number
): RuleResult<CancelBookingData> {
  if (!Number.isFinite(now)) return { ok: false, error: 'Invalid timestamp.' };
  if (!input || !isValidId(input.bookingId) || !isValidId(input.actorId)) {
    return { ok: false, error: 'Invalid cancellation request.' };
  }
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) return { ok: false, error: 'Booking not found.' };
  if (booking.learnerId !== input.actorId) {
    return { ok: false, error: 'Only the learner can cancel this booking.' };
  }
  if (booking.status !== 'Booked') {
    return { ok: false, error: 'Only Booked sessions can be cancelled.' };
  }

  const offer = getOfferById(state, booking.offerId);
  const title = offer?.title ?? 'session';
  const { refund, compensation } = getCancellationQuote(booking, now);
  const nowIso = new Date(now).toISOString();

  const refundId = nextLedgerId(state, 'R');
  const newEntries: LedgerEntry[] = [
    {
      id: refundId,
      memberId: booking.learnerId,
      type: 'refund',
      amount: refund,
      date: nowIso,
      bookingId: booking.id,
      description:
        compensation > 0
          ? `Late cancellation refund for ${title}`
          : `Cancellation refund for ${title}`,
    },
  ];
  if (compensation > 0) {
    const tempState = { ...state, ledger: [...state.ledger, ...newEntries] };
    newEntries.push({
      id: nextLedgerId(tempState, 'C'),
      memberId: booking.mentorId,
      type: 'compensation',
      amount: compensation,
      date: nowIso,
      bookingId: booking.id,
      description: `Late cancellation compensation for ${title}`,
    });
  }

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id !== booking.offerId
        ? o
        : {
            ...o,
            slots: o.slots.map((s) =>
              s.id === booking.slotId && s.bookingId === booking.id
                ? { ...s, bookingId: null }
                : s
            ),
          }
    ),
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, status: 'Cancelled' as const } : b
    ),
    ledger: [...state.ledger, ...newEntries],
  };

  return {
    ok: true,
    state: nextState,
    message:
      compensation > 0
        ? `Session cancelled. Refunded ${refund} credit${refund === 1 ? '' : 's'} (mentor compensated ${compensation}).`
        : `Session cancelled. Full refund of ${refund} credit${refund === 1 ? '' : 's'} applied.`,
    data: { bookingId: booking.id, refund, compensation },
  };
}

export interface CompleteBookingInput {
  bookingId: string;
  actorId: string;
}

export interface CompleteBookingData {
  bookingId: string;
  earned: number;
}

/**
 * Marks a started Booked session as Completed for the offer's mentor and credits
 * their ledger with an earning entry equal to the booking cost.
 */
export function completeBooking(
  state: AppState,
  input: CompleteBookingInput,
  now: number
): RuleResult<CompleteBookingData> {
  if (!Number.isFinite(now)) return { ok: false, error: 'Invalid timestamp.' };
  if (!input || !isValidId(input.bookingId) || !isValidId(input.actorId)) {
    return { ok: false, error: 'Invalid completion request.' };
  }
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) return { ok: false, error: 'Booking not found.' };
  if (booking.mentorId !== input.actorId) {
    return { ok: false, error: "Only the offer's mentor can mark this session completed." };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'A cancelled session cannot be completed.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already completed.' };
  }
  const startMs = Date.parse(booking.start);
  if (!Number.isFinite(startMs) || now < startMs) {
    return { ok: false, error: 'You can mark a session completed only after it starts.' };
  }

  const offer = getOfferById(state, booking.offerId);
  const title = offer?.title ?? 'session';
  const nowIso = new Date(now).toISOString();

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === booking.id ? { ...b, status: 'Completed' as const } : b
    ),
    ledger: [
      ...state.ledger,
      {
        id: nextLedgerId(state, 'E'),
        memberId: booking.mentorId,
        type: 'earning',
        amount: booking.cost,
        date: nowIso,
        bookingId: booking.id,
        description: `Completed ${title}`,
      },
    ],
  };

  return {
    ok: true,
    state: nextState,
    message: `Session marked completed. You earned +${booking.cost} credit${booking.cost === 1 ? '' : 's'}.`,
    data: { bookingId: booking.id, earned: booking.cost },
  };
}

export interface RateBookingInput {
  bookingId: string;
  actorId: string;
  rating: unknown;
}

export interface RateBookingData {
  bookingId: string;
  rating: number;
}

/**
 * Records a 1-to-5 integer star rating from the learner on a Completed booking once,
 * appending the rating to the offer's ratings list.
 */
export function rateBooking(
  state: AppState,
  input: RateBookingInput,
  _now: number
): RuleResult<RateBookingData> {
  if (!input || !isValidId(input.bookingId) || !isValidId(input.actorId)) {
    return { ok: false, error: 'Invalid rating request.' };
  }
  const booking = state.bookings.find((b) => b.id === input.bookingId);
  if (!booking) return { ok: false, error: 'Booking not found.' };
  if (booking.learnerId !== input.actorId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'Only completed sessions can be rated.' };
  }
  if (booking.rating !== null) {
    return { ok: false, error: 'You have already rated this session.' };
  }
  if (
    typeof input.rating !== 'number' ||
    !Number.isInteger(input.rating) ||
    !Number.isFinite(input.rating) ||
    input.rating < 1 ||
    input.rating > 5
  ) {
    return { ok: false, error: 'Please select a star rating from 1 to 5.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      offers: state.offers.map((o) =>
        o.id === booking.offerId
          ? { ...o, ratings: [...o.ratings, input.rating as number] }
          : o
      ),
      bookings: state.bookings.map((b) =>
        b.id === booking.id ? { ...b, rating: input.rating as number } : b
      ),
    },
    message: `Thanks for rating this session ${input.rating}/5!`,
    data: { bookingId: booking.id, rating: input.rating },
  };
}

export interface CreateOfferInput {
  mentorId: string;
  title: unknown;
  category: unknown;
  level: unknown;
  durationMin: unknown;
  cost: unknown;
  slotStarts: unknown;
}

export interface CreateOfferData {
  offer: Offer;
}

const MAX_FUTURE_SLOT_MS = DAYS_PER_TWO_YEARS * HOURS_PER_DAY * 60 * MINUTE_MS;
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;

/**
 * Validates and publishes a new skill offer for a mentor with at least one non-overlapping future slot.
 */
export function createOffer(
  state: AppState,
  input: CreateOfferInput,
  now: number
): RuleResult<CreateOfferData> {
  if (!Number.isFinite(now)) return { ok: false, error: 'Invalid timestamp.' };
  if (!input || !isValidId(input.mentorId)) {
    return { ok: false, error: 'Invalid mentor identifier.' };
  }
  const fieldErrors: Record<string, string> = {};

  if (!state.members.some((m) => m.id === input.mentorId)) {
    return { ok: false, error: 'Mentor member does not exist.' };
  }
  if (state.offers.length >= MAX_OFFERS) {
    return { ok: false, error: `Offer limit reached (${MAX_OFFERS} offers maximum).` };
  }

  const rawTitle = typeof input.title === 'string' ? input.title.trim() : '';
  if (rawTitle.length < MIN_TITLE_LENGTH) {
    fieldErrors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters.`;
  } else if (rawTitle.length > MAX_TITLE_LENGTH) {
    fieldErrors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  } else if (CONTROL_CHARS_RE.test(rawTitle)) {
    fieldErrors.title = 'Title cannot contain control characters.';
  }

  if (typeof input.category !== 'string' || !CATEGORIES.includes(input.category as Category)) {
    fieldErrors.category = 'Choose a valid category.';
  }
  if (typeof input.level !== 'string' || !LEVELS.includes(input.level as Level)) {
    fieldErrors.level = 'Choose a valid level.';
  }
  if (
    typeof input.durationMin !== 'number' ||
    !Number.isInteger(input.durationMin) ||
    !Number.isFinite(input.durationMin) ||
    !DURATIONS.includes(input.durationMin as DurationMin)
  ) {
    fieldErrors.durationMin = 'Duration must be exactly 30 or 60 minutes.';
  }
  if (
    typeof input.cost !== 'number' ||
    !Number.isInteger(input.cost) ||
    !Number.isFinite(input.cost) ||
    input.cost < MIN_COST ||
    input.cost > MAX_COST
  ) {
    fieldErrors.cost = `Cost must be a whole number from ${MIN_COST} to ${MAX_COST}.`;
  }

  const rawSlots = Array.isArray(input.slotStarts) ? input.slotStarts : [];
  if (rawSlots.length === 0) {
    fieldErrors.slots = 'Add at least one time slot.';
  } else if (rawSlots.length > MAX_SLOTS_PER_OFFER) {
    fieldErrors.slots = `You can add at most ${MAX_SLOTS_PER_OFFER} time slots per offer.`;
  } else {
    const durationMs =
      typeof input.durationMin === 'number' && DURATIONS.includes(input.durationMin as DurationMin)
        ? input.durationMin * MINUTE_MS
        : DEFAULT_FALLBACK_DURATION_MINUTES * MINUTE_MS;

    const parsedRanges: { index: number; start: number; end: number }[] = [];
    for (let i = 0; i < rawSlots.length; i += 1) {
      const value = rawSlots[i];
      if (typeof value !== 'string' || value.trim().length === 0) {
        fieldErrors[`slot-${i}`] = 'Enter a date and time for this slot.';
        continue;
      }
      const startMs = Date.parse(value);
      if (!Number.isFinite(startMs)) {
        fieldErrors[`slot-${i}`] = 'Enter a valid date and time.';
        continue;
      }
      if (startMs <= now) {
        fieldErrors[`slot-${i}`] = 'Slot time must be in the future.';
        continue;
      }
      if (startMs > now + MAX_FUTURE_SLOT_MS) {
        fieldErrors[`slot-${i}`] = 'Slot time must be within the next 2 years.';
        continue;
      }
      parsedRanges.push({ index: i, start: startMs, end: startMs + durationMs });
    }

    for (let i = 0; i < parsedRanges.length; i += 1) {
      for (let j = i + 1; j < parsedRanges.length; j += 1) {
        const a = parsedRanges[i];
        const b = parsedRanges[j];
        if (a.start === b.start) {
          fieldErrors[`slot-${b.index}`] = 'Duplicate time slot. Choose a different time.';
          if (!fieldErrors.slots) fieldErrors.slots = 'Remove duplicate time slots.';
        } else if (a.start < b.end && b.start < a.end) {
          fieldErrors[`slot-${b.index}`] = 'This slot overlaps with another slot in this offer.';
          if (!fieldErrors.slots) fieldErrors.slots = 'Slots in the same offer cannot overlap.';
        }
      }
    }

    if (!fieldErrors.slots) {
      const firstSlotErr = Object.entries(fieldErrors).find(([k]) => k.startsWith('slot-'));
      if (firstSlotErr) fieldErrors.slots = firstSlotErr[1];
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: Object.values(fieldErrors)[0], fieldErrors };
  }

  const existingOfferIds = new Set(state.offers.map((o) => o.id));
  let idx = state.offers.length + 1;
  let offerId = `off-${String(idx).padStart(2, '0')}`;
  while (existingOfferIds.has(offerId)) {
    idx += 1;
    offerId = `off-${String(idx).padStart(2, '0')}`;
  }

  const slotList: Slot[] = (rawSlots as string[])
    .map((s) => new Date(Date.parse(s)).toISOString())
    .sort((a, b) => Date.parse(a) - Date.parse(b))
    .map((iso, i) => ({
      id: `${offerId}-s${i + 1}-${now.toString(36).slice(-4)}`,
      start: iso,
      bookingId: null,
    }));

  const newOffer: Offer = {
    id: offerId,
    title: rawTitle,
    mentorId: input.mentorId,
    category: input.category as Category,
    level: input.level as Level,
    durationMin: input.durationMin as DurationMin,
    cost: input.cost as number,
    slots: slotList,
    ratings: [],
  };

  return {
    ok: true,
    state: { ...state, offers: [newOffer, ...state.offers] },
    message: `Published "${newOffer.title}" with ${slotList.length} time slot${slotList.length === 1 ? '' : 's'}.`,
    data: { offer: newOffer },
  };
}
