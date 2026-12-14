export const SCHEMA_VERSION = 1 as const;
export const STORAGE_KEY = 'skillswap_v1' as const;

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const MAX_OFFERS = 100;
export const MAX_SLOTS_PER_OFFER = 20;
export const MIN_TITLE_LENGTH = 3;
export const MAX_TITLE_LENGTH = 60;
export const MIN_COST = 1;
export const MAX_COST = 5;
export const REFUND_WINDOW_HOURS = 2;
export const TWO_HOURS_MS = REFUND_WINDOW_HOURS * 60 * 60 * 1000;
export const ROLL_NUMBER_PLACEHOLDER = '2601010017';

export const CATEGORIES = [
  'Programming',
  'Languages',
  'Music',
  'Design',
  'Academics',
  'Fitness',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type Level = (typeof LEVELS)[number];

export const DURATIONS = [30, 60] as const;
export type DurationMin = (typeof DURATIONS)[number];

export const BOOKING_STATUSES = ['Booked', 'Completed', 'Cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const LEDGER_TYPES = ['booking', 'refund', 'earning', 'compensation'] as const;
export type LedgerEntryType = (typeof LEDGER_TYPES)[number];

export interface Member {
  id: string;
  name: string;
  startingCredits: number;
}

export interface Slot {
  id: string;
  start: string;
  bookingId: string | null;
}

export interface Offer {
  id: string;
  title: string;
  mentorId: string;
  category: Category;
  level: Level;
  durationMin: DurationMin;
  cost: number;
  slots: Slot[];
  ratings: number[];
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  start: string;
  end: string;
  cost: number;
  status: BookingStatus;
  rating: number | null;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  date: string;
  bookingId: string;
  description: string;
}

export interface AppState {
  schemaVersion: number;
  actingMemberId: string;
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  bookingCounter: number;
}

export type SortOption = 'cost-asc' | 'cost-desc' | 'rating-desc';

export interface MarketplaceFilters {
  search: string;
  category: Category | 'All';
  level: Level | 'All';
  sort: SortOption;
}

export type RouteKey = 'marketplace' | 'wallet' | 'sessions' | 'mentor' | 'leaderboard' | 'how-it-works';

export interface RuleSuccess<T = Record<string, never>> {
  ok: true;
  state: AppState;
  message: string;
  data?: T;
}

export interface RuleFailure {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>;
}

export type RuleResult<T = Record<string, never>> = RuleSuccess<T> | RuleFailure;
