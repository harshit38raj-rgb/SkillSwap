import {
  type AppState,
  type Booking,
  type Category,
  type LedgerEntry,
  type MarketplaceFilters,
  type Member,
  type Offer,
  type Slot,
} from './types';

/** Finds a member record by ID. */
export function getMemberById(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

/** Returns a member's display name or a fallback label if missing. */
export function getMemberName(state: AppState, memberId: string): string {
  return getMemberById(state, memberId)?.name ?? 'Unknown member';
}

/** Finds an offer by ID. */
export function getOfferById(state: AppState, offerId: string): Offer | undefined {
  return state.offers.find((o) => o.id === offerId);
}

/** Computes the net sum of all ledger entries for a member. */
export function getMemberLedgerSum(state: AppState, memberId: string): number {
  let sum = 0;
  for (const entry of state.ledger) {
    if (entry.memberId === memberId) sum += entry.amount;
  }
  return sum;
}

/** Derives a member's current balance strictly as startingCredits + ledgerSum. */
export function getMemberBalance(state: AppState, memberId: string): number {
  const member = getMemberById(state, memberId);
  if (!member) return 0;
  return member.startingCredits + getMemberLedgerSum(state, memberId);
}

/** Computes the arithmetic mean of a ratings array, or null if unrated. */
export function getAverageRating(ratings: readonly number[]): number | null {
  if (!ratings || ratings.length === 0) return null;
  let total = 0;
  for (let i = 0; i < ratings.length; i += 1) {
    total += ratings[i];
  }
  return total / ratings.length;
}

/** Formats an offer's ratings as a 1-decimal string or 'New' when unrated. */
export function formatRating(ratings: readonly number[]): string {
  const avg = getAverageRating(ratings);
  return avg === null ? 'New' : avg.toFixed(1);
}

/** Checks whether a slot is unbooked and strictly in the future relative to `now`. */
export function isSlotOpen(slot: Slot, now: number): boolean {
  if (slot.bookingId !== null) return false;
  const startMs = Date.parse(slot.start);
  return Number.isFinite(startMs) && startMs > now;
}

/** Counts how many slots on an offer are open at timestamp `now`. */
export function getOpenSlotsCount(offer: Offer, now: number): number {
  let count = 0;
  for (const slot of offer.slots) {
    if (isSlotOpen(slot, now)) count += 1;
  }
  return count;
}

/** Returns an offer's slots sorted chronologically ascending. */
export function getUpcomingOrRecentSlots(offer: Offer): Slot[] {
  return [...offer.slots].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** Counts a learner's currently active ('Booked') sessions. */
export function getActiveBookingsCount(state: AppState, learnerId: string): number {
  let count = 0;
  for (const b of state.bookings) {
    if (b.learnerId === learnerId && b.status === 'Booked') count += 1;
  }
  return count;
}

/**
 * Filters offers by search text (title or mentor), category, and level in a single pass,
 * caching each offer's average rating before sorting to avoid redundant O(N log N) recalculation.
 */
export function filterAndSortOffers(
  state: AppState,
  filters: MarketplaceFilters
): Offer[] {
  const q = filters.search.trim().toLowerCase();
  const memberNameById = new Map<string, string>();
  for (const member of state.members) {
    memberNameById.set(member.id, member.name.toLowerCase());
  }

  const matched: { offer: Offer; avgRating: number }[] = [];
  for (const offer of state.offers) {
    if (filters.category !== 'All' && offer.category !== filters.category) continue;
    if (filters.level !== 'All' && offer.level !== filters.level) continue;
    if (q.length > 0) {
      const mentorName = memberNameById.get(offer.mentorId) ?? '';
      if (!offer.title.toLowerCase().includes(q) && !mentorName.includes(q)) continue;
    }
    matched.push({
      offer,
      avgRating: getAverageRating(offer.ratings) ?? -1,
    });
  }

  matched.sort((a, b) => {
    if (filters.sort === 'cost-asc') {
      if (a.offer.cost !== b.offer.cost) return a.offer.cost - b.offer.cost;
      return a.offer.title.localeCompare(b.offer.title);
    }
    if (filters.sort === 'cost-desc') {
      if (a.offer.cost !== b.offer.cost) return b.offer.cost - a.offer.cost;
      return a.offer.title.localeCompare(b.offer.title);
    }
    if (a.avgRating !== b.avgRating) return b.avgRating - a.avgRating;
    if (a.offer.ratings.length !== b.offer.ratings.length) {
      return b.offer.ratings.length - a.offer.ratings.length;
    }
    return a.offer.title.localeCompare(b.offer.title);
  });

  return matched.map((item) => item.offer);
}

export interface LedgerRowWithBalance {
  entry: LedgerEntry;
  runningBalance: number;
  offerTitle: string;
}

/** Returns a member's ledger rows newest-first with exact chronological running balances. */
export function getMemberLedgerRows(
  state: AppState,
  memberId: string
): LedgerRowWithBalance[] {
  const member = getMemberById(state, memberId);
  if (!member) return [];

  const offerTitleById = new Map<string, string>();
  for (const offer of state.offers) {
    offerTitleById.set(offer.id, offer.title);
  }
  const offerTitleByBookingId = new Map<string, string>();
  for (const booking of state.bookings) {
    const title = offerTitleById.get(booking.offerId);
    if (title) offerTitleByBookingId.set(booking.id, title);
  }

  const memberEntries = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => {
      const diff = Date.parse(a.date) - Date.parse(b.date);
      if (diff !== 0) return diff;
      return a.id.localeCompare(b.id);
    });

  let running = member.startingCredits;
  const chronological: LedgerRowWithBalance[] = memberEntries.map((entry) => {
    running += entry.amount;
    return {
      entry,
      runningBalance: running,
      offerTitle: offerTitleByBookingId.get(entry.bookingId) ?? entry.description,
    };
  });

  return chronological.reverse();
}

/** Returns all bookings where the given member is the learner, sorted by start time ascending. */
export function getLearnerSessions(state: AppState, learnerId: string): Booking[] {
  return state.bookings
    .filter((b) => b.learnerId === learnerId)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** Returns all bookings on offers taught by the given mentor, sorted by start time ascending. */
export function getMentorBookings(state: AppState, mentorId: string): Booking[] {
  return state.bookings
    .filter((b) => b.mentorId === mentorId)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** Returns all offers published by the given mentor. */
export function getMentorOffers(state: AppState, mentorId: string): Offer[] {
  return state.offers.filter((o) => o.mentorId === mentorId);
}

export interface MemberIntegrityRow {
  memberId: string;
  name: string;
  startingCredits: number;
  ledgerSum: number;
  computedBalance: number;
  expectedBalance: number;
  nonNegative: boolean;
  reconciled: boolean;
}

export interface IntegrityReport {
  members: MemberIntegrityRow[];
  totalStartingCredits: number;
  totalMemberBalances: number;
  activeEscrowCredits: number;
  combinedCredits: number;
  allMembersReconciled: boolean;
  creditsConserved: boolean;
  noNegativeBalances: boolean;
  passed: boolean;
}

/** Verifies per-member ledger reconciliation, non-negative balances, and global credit conservation. */
export function runIntegrityCheck(state: AppState): IntegrityReport {
  const members: MemberIntegrityRow[] = state.members.map((m) => {
    const ledgerSum = getMemberLedgerSum(state, m.id);
    const computedBalance = getMemberBalance(state, m.id);
    const expectedBalance = m.startingCredits + ledgerSum;
    return {
      memberId: m.id,
      name: m.name,
      startingCredits: m.startingCredits,
      ledgerSum,
      computedBalance,
      expectedBalance,
      nonNegative: computedBalance >= 0,
      reconciled: computedBalance === expectedBalance,
    };
  });

  const totalStartingCredits = state.members.reduce((sum, m) => sum + m.startingCredits, 0);
  const totalMemberBalances = members.reduce((sum, r) => sum + r.computedBalance, 0);
  const activeEscrowCredits = state.bookings
    .filter((b) => b.status === 'Booked')
    .reduce((sum, b) => sum + b.cost, 0);
  const combinedCredits = totalMemberBalances + activeEscrowCredits;

  const allMembersReconciled = members.every((r) => r.reconciled);
  const noNegativeBalances = members.every((r) => r.nonNegative);
  const creditsConserved = combinedCredits === totalStartingCredits;

  return {
    members,
    totalStartingCredits,
    totalMemberBalances,
    activeEscrowCredits,
    combinedCredits,
    allMembersReconciled,
    creditsConserved,
    noNegativeBalances,
    passed: allMembersReconciled && creditsConserved && noNegativeBalances,
  };
}

/** Suggests up to `limit` unbooked open offers in the learner's most-booked category. */
export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  now: number,
  limit = 3
): { reasonCategory: Category; offers: Offer[] } | null {
  const memberBookings = state.bookings.filter(
    (b) => b.learnerId === memberId && b.status !== 'Cancelled'
  );
  if (memberBookings.length === 0) return null;

  const categoryCounts = new Map<Category, number>();
  for (const b of memberBookings) {
    const offer = getOfferById(state, b.offerId);
    if (!offer) continue;
    categoryCounts.set(offer.category, (categoryCounts.get(offer.category) ?? 0) + 1);
  }
  if (categoryCounts.size === 0) return null;

  let topCategory: Category | null = null;
  let topCount = 0;
  for (const [cat, count] of categoryCounts.entries()) {
    if (count > topCount) {
      topCategory = cat;
      topCount = count;
    }
  }
  if (!topCategory) return null;

  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));
  const candidates = state.offers
    .filter(
      (o) =>
        o.category === topCategory &&
        o.mentorId !== memberId &&
        !bookedOfferIds.has(o.id) &&
        getOpenSlotsCount(o, now) > 0
    )
    .sort((a, b) => (getAverageRating(b.ratings) ?? 0) - (getAverageRating(a.ratings) ?? 0))
    .slice(0, limit);

  if (candidates.length === 0) return null;
  return { reasonCategory: topCategory, offers: candidates };
}

export interface MentorLeaderboardRow {
  memberId: string;
  name: string;
  completedSessions: number;
  averageRating: number | null;
  totalEarned: number;
}

/** Computes a summary mentor leaderboard sorted by completed sessions, average rating, and earned credits. */
export function getMentorLeaderboard(state: AppState): MentorLeaderboardRow[] {
  const completedByMentor = new Map<string, number>();
  for (const b of state.bookings) {
    if (b.status === 'Completed') {
      completedByMentor.set(b.mentorId, (completedByMentor.get(b.mentorId) ?? 0) + 1);
    }
  }

  const ratingsByMentor = new Map<string, number[]>();
  for (const o of state.offers) {
    if (o.ratings.length === 0) continue;
    const list = ratingsByMentor.get(o.mentorId);
    if (list) {
      list.push(...o.ratings);
    } else {
      ratingsByMentor.set(o.mentorId, [...o.ratings]);
    }
  }

  const earnedByMember = new Map<string, number>();
  for (const l of state.ledger) {
    if (l.type === 'earning' || l.type === 'compensation') {
      earnedByMember.set(l.memberId, (earnedByMember.get(l.memberId) ?? 0) + l.amount);
    }
  }

  return state.members
    .map((m) => ({
      memberId: m.id,
      name: m.name,
      completedSessions: completedByMentor.get(m.id) ?? 0,
      averageRating: getAverageRating(ratingsByMentor.get(m.id) ?? []),
      totalEarned: earnedByMember.get(m.id) ?? 0,
    }))
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      const rA = a.averageRating ?? -1;
      const rB = b.averageRating ?? -1;
      if (rB !== rA) return rB - rA;
      return b.totalEarned - a.totalEarned;
    });
}

/** Formats an ISO timestamp as a short localized date (e.g. 'Mon, Dec 14'). */
export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** Formats an ISO timestamp as a short localized time (e.g. '2:30 PM'). */
export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Invalid time';
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Formats an ISO timestamp as date and time combined. */
export function formatDateTime(iso: string): string {
  return `${formatDateShort(iso)}, ${formatTimeShort(iso)}`;
}

/** Formats an epoch millisecond timestamp for HTML datetime-local inputs. */
export function toDatetimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}
