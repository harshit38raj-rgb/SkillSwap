import {
  BOOKING_STATUSES,
  CATEGORIES,
  DURATIONS,
  LEDGER_TYPES,
  LEVELS,
  MAX_COST,
  MAX_OFFERS,
  MAX_SLOTS_PER_OFFER,
  MAX_TITLE_LENGTH,
  MIN_COST,
  SCHEMA_VERSION,
  STORAGE_KEY,
  type AppState,
  type Booking,
  type Category,
  type DurationMin,
  type LedgerEntry,
  type LedgerEntryType,
  type Level,
  type Member,
  type Offer,
  type Slot,
} from './types';
import { createSeedState } from './seed';
import { runIntegrityCheck } from './selectors';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLen = 200): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLen;
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isSafeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Number.isFinite(value);
}

function isValidMember(v: unknown): v is Member {
  if (!isRecord(v)) return false;
  return (
    isNonEmptyString(v.id, 64) &&
    isNonEmptyString(v.name, 64) &&
    isSafeInt(v.startingCredits) &&
    v.startingCredits >= 0 &&
    v.startingCredits <= 1000
  );
}

function isValidSlot(v: unknown): v is Slot {
  if (!isRecord(v)) return false;
  return (
    isNonEmptyString(v.id, 80) &&
    isIsoDateString(v.start) &&
    (v.bookingId === null || isNonEmptyString(v.bookingId, 64))
  );
}

function isValidOffer(v: unknown): v is Offer {
  if (!isRecord(v)) return false;
  if (!isNonEmptyString(v.id, 64)) return false;
  if (!isNonEmptyString(v.title, MAX_TITLE_LENGTH)) return false;
  if (!isNonEmptyString(v.mentorId, 64)) return false;
  if (!CATEGORIES.includes(v.category as Category)) return false;
  if (!LEVELS.includes(v.level as Level)) return false;
  if (!DURATIONS.includes(v.durationMin as DurationMin)) return false;
  if (!isSafeInt(v.cost) || v.cost < MIN_COST || v.cost > MAX_COST) return false;
  if (!Array.isArray(v.slots) || v.slots.length > MAX_SLOTS_PER_OFFER) return false;
  if (!v.slots.every(isValidSlot)) return false;
  if (!Array.isArray(v.ratings) || v.ratings.length > 500) return false;
  if (!v.ratings.every((r) => isSafeInt(r) && r >= 1 && r <= 5)) return false;
  return true;
}

function isValidBooking(v: unknown): v is Booking {
  if (!isRecord(v)) return false;
  if (!isNonEmptyString(v.id, 64)) return false;
  if (!isNonEmptyString(v.offerId, 64)) return false;
  if (!isNonEmptyString(v.slotId, 80)) return false;
  if (!isNonEmptyString(v.learnerId, 64)) return false;
  if (!isNonEmptyString(v.mentorId, 64)) return false;
  if (!isIsoDateString(v.start) || !isIsoDateString(v.end)) return false;
  if (!isSafeInt(v.cost) || v.cost < MIN_COST || v.cost > MAX_COST) return false;
  if (!BOOKING_STATUSES.includes(v.status as Booking['status'])) return false;
  if (v.rating !== null && !(isSafeInt(v.rating) && v.rating >= 1 && v.rating <= 5)) {
    return false;
  }
  if (!isIsoDateString(v.createdAt)) return false;
  return true;
}

function isValidLedgerEntry(v: unknown): v is LedgerEntry {
  if (!isRecord(v)) return false;
  if (!isNonEmptyString(v.id, 80)) return false;
  if (!isNonEmptyString(v.memberId, 64)) return false;
  if (!LEDGER_TYPES.includes(v.type as LedgerEntryType)) return false;
  if (!isSafeInt(v.amount) || Math.abs(v.amount) > 1000) return false;
  if (!isIsoDateString(v.date)) return false;
  if (!isNonEmptyString(v.bookingId, 64)) return false;
  if (typeof v.description !== 'string' || v.description.length > 200) return false;
  return true;
}

function hasDangerousKey(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value)) return value.some(hasDangerousKey);
  for (const key of Object.keys(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return true;
    if (hasDangerousKey((value as Record<string, unknown>)[key])) return true;
  }
  return false;
}

/** Validates an untrusted parsed payload against the full AppState schema and accounting invariants. */
export function validateAppState(raw: unknown): raw is AppState {
  if (!isRecord(raw) || hasDangerousKey(raw)) return false;
  if (raw.schemaVersion !== SCHEMA_VERSION) return false;
  if (!isNonEmptyString(raw.actingMemberId, 64)) return false;
  if (!Array.isArray(raw.members) || raw.members.length === 0 || raw.members.length > 50) {
    return false;
  }
  if (!raw.members.every(isValidMember)) return false;

  const memberIds = new Set(raw.members.map((m) => m.id));
  if (memberIds.size !== raw.members.length) return false;
  if (!memberIds.has(raw.actingMemberId)) return false;

  if (!Array.isArray(raw.offers) || raw.offers.length > MAX_OFFERS) return false;
  if (!raw.offers.every(isValidOffer)) return false;

  if (!Array.isArray(raw.bookings) || raw.bookings.length > 2000) return false;
  if (!raw.bookings.every(isValidBooking)) return false;

  if (!Array.isArray(raw.ledger) || raw.ledger.length > 5000) return false;
  if (!raw.ledger.every(isValidLedgerEntry)) return false;

  if (!isSafeInt(raw.bookingCounter) || raw.bookingCounter < 0) return false;

  const offerIds = new Set<string>();
  for (const offer of raw.offers) {
    if (!memberIds.has(offer.mentorId)) return false;
    if (offerIds.has(offer.id)) return false;
    offerIds.add(offer.id);
    const slotIds = new Set<string>();
    for (const slot of offer.slots) {
      if (slotIds.has(slot.id)) return false;
      slotIds.add(slot.id);
    }
  }

  const bookingMap = new Map<string, Booking>();
  for (const booking of raw.bookings) {
    if (!memberIds.has(booking.learnerId) || !memberIds.has(booking.mentorId)) return false;
    if (!offerIds.has(booking.offerId)) return false;
    if (bookingMap.has(booking.id)) return false;
    if (Date.parse(booking.start) >= Date.parse(booking.end)) return false;
    bookingMap.set(booking.id, booking);
  }

  for (const offer of raw.offers) {
    for (const slot of offer.slots) {
      if (slot.bookingId !== null) {
        const linked = bookingMap.get(slot.bookingId);
        if (!linked || linked.offerId !== offer.id || linked.slotId !== slot.id) return false;
      }
    }
  }

  for (const booking of raw.bookings) {
    if (booking.status === 'Booked') {
      const offer = raw.offers.find((o) => o.id === booking.offerId);
      const slot = offer?.slots.find((s) => s.id === booking.slotId);
      if (!slot || slot.bookingId !== booking.id) return false;
    }
  }

  const ledgerIds = new Set<string>();
  for (const entry of raw.ledger) {
    if (!memberIds.has(entry.memberId)) return false;
    if (!bookingMap.has(entry.bookingId)) return false;
    if (ledgerIds.has(entry.id)) return false;
    ledgerIds.add(entry.id);
  }

  // Enforce accounting integrity: no negative balances, exact ledger reconciliation, credit conservation
  const report = runIntegrityCheck(raw as unknown as AppState);
  if (!report.passed) return false;

  return true;
}

export interface LoadResult {
  state: AppState;
  recoveredFromCorruption: boolean;
}

/** Parses a serialized AppState string safely, falling back to seed state on invalid JSON or schema errors. */
export function parseAndLoadState(raw: string | null, now: number): LoadResult {
  if (!raw) {
    return { state: createSeedState(now), recoveredFromCorruption: false };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!validateAppState(parsed)) {
      return { state: createSeedState(now), recoveredFromCorruption: true };
    }
    const migrated: AppState = {
      ...parsed,
      members: parsed.members.map((m) =>
        m.name.toLowerCase() === 'aarav' ? { ...m, name: 'Arjun' } : m
      ),
    };
    return { state: migrated, recoveredFromCorruption: false };
  } catch {
    return { state: createSeedState(now), recoveredFromCorruption: true };
  }
}

/** Loads and validates persisted state from browser localStorage, recovering safely if corrupted. */
export function loadAppState(now: number): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parseAndLoadState(raw, now);
  } catch {
    return { state: createSeedState(now), recoveredFromCorruption: true };
  }
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

/** Serializes and writes the entire AppState in a single localStorage call, reporting quota errors cleanly. */
export function saveAppState(state: AppState): SaveResult {
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage is full. Your latest change could not be saved locally. Try resetting demo data or freeing browser storage.'
        : 'Could not save changes to browser storage.',
    };
  }
}
