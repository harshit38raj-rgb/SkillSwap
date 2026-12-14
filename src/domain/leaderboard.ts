import { getAverageRating } from './selectors';
import { type AppState } from './types';

export type LeagueMode = 'mentors' | 'learners';
export type LeagueLevelName = 'Rookie' | 'Helper' | 'Pro' | 'Legend';
export type LeagueBadgeId = 'first-session' | 'five-star' | 'on-a-roll' | 'big-earner';

export interface LeagueBadge {
  id: LeagueBadgeId;
  label: string;
  requirement: string;
  earned: boolean;
}

export interface LeagueLevelInfo {
  name: LeagueLevelName;
  min: number;
  max: number | null;
  nextName: LeagueLevelName | null;
  nextThreshold: number | null;
  remainingToNext: number;
  progressPercent: number;
  label: string;
}

export interface LeagueEntry {
  memberId: string;
  name: string;
  rank: number;
  completedSessions: number;
  creditsEarned: number;
  avgRating: number | null;
  ratingCount: number;
  activeStreak: number;
  level: LeagueLevelInfo;
  badges: LeagueBadge[];
}

export function getLevelInfo(completedSessions: number): LeagueLevelInfo {
  const xp = Math.max(0, Math.floor(completedSessions));
  if (xp <= 1) {
    const nextThreshold = 2;
    const remaining = nextThreshold - xp;
    return {
      name: 'Rookie',
      min: 0,
      max: 1,
      nextName: 'Helper',
      nextThreshold,
      remainingToNext: remaining,
      progressPercent: Math.round((xp / nextThreshold) * 100),
      label: `${remaining} more session${remaining === 1 ? '' : 's'} to Helper`,
    };
  }
  if (xp <= 4) {
    const nextThreshold = 5;
    const remaining = nextThreshold - xp;
    return {
      name: 'Helper',
      min: 2,
      max: 4,
      nextName: 'Pro',
      nextThreshold,
      remainingToNext: remaining,
      progressPercent: Math.round((xp / nextThreshold) * 100),
      label: `${remaining} more session${remaining === 1 ? '' : 's'} to Pro`,
    };
  }
  if (xp <= 9) {
    const nextThreshold = 10;
    const remaining = nextThreshold - xp;
    return {
      name: 'Pro',
      min: 5,
      max: 9,
      nextName: 'Legend',
      nextThreshold,
      remainingToNext: remaining,
      progressPercent: Math.round((xp / nextThreshold) * 100),
      label: `${remaining} more session${remaining === 1 ? '' : 's'} to Legend`,
    };
  }
  return {
    name: 'Legend',
    min: 10,
    max: null,
    nextName: null,
    nextThreshold: null,
    remainingToNext: 0,
    progressPercent: 100,
    label: 'Max level reached',
  };
}

function toLocalDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeActiveStreak(
  state: AppState,
  memberId: string,
  mode: LeagueMode,
  now: number
): number {
  if (!Number.isFinite(now)) return 0;

  const earningDateByBooking = new Map<string, string>();
  for (const entry of state.ledger) {
    if (entry.type === 'earning') {
      earningDateByBooking.set(entry.bookingId, entry.date);
    }
  }

  const activeDays = new Set<string>();
  for (const b of state.bookings) {
    if (b.status !== 'Completed') continue;
    const matches = mode === 'mentors' ? b.mentorId === memberId : b.learnerId === memberId;
    if (!matches) continue;
    const dateIso = earningDateByBooking.get(b.id) ?? b.start;
    const ms = Date.parse(dateIso);
    if (Number.isFinite(ms)) {
      activeDays.add(toLocalDayKey(ms));
    }
  }

  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);

  let streak = 0;
  while (activeDays.has(toLocalDayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function sameSortKeys(a: LeagueEntry, b: LeagueEntry): boolean {
  return (
    a.completedSessions === b.completedSessions &&
    a.avgRating === b.avgRating &&
    a.creditsEarned === b.creditsEarned
  );
}

/**
 * Pure read-only leaderboard selector for Mentor League.
 * Never mutates state, ledger, or bookings.
 */
export function computeLeagueBoard(
  state: AppState,
  mode: LeagueMode = 'mentors',
  now: number = Date.now()
): LeagueEntry[] {
  const entries: LeagueEntry[] = state.members.map((member) => {
    const completedSessions = state.bookings.filter((b) =>
      b.status === 'Completed' &&
      (mode === 'mentors' ? b.mentorId === member.id : b.learnerId === member.id)
    ).length;

    // Sum strictly 'earning' ledger entries per specification
    const creditsEarned = state.ledger
      .filter((l) => l.memberId === member.id && l.type === 'earning')
      .reduce((sum, l) => sum + l.amount, 0);

    // Mean rating across this member's offers (ignoring offers with no ratings)
    const offerRatings = state.offers
      .filter((o) => o.mentorId === member.id && o.ratings.length > 0)
      .flatMap((o) => o.ratings);
    const avgRating = getAverageRating(offerRatings);
    const ratingCount = offerRatings.length;

    const activeStreak = computeActiveStreak(state, member.id, mode, now);
    const level = getLevelInfo(completedSessions);

    const badges: LeagueBadge[] = [
      {
        id: 'first-session',
        label: 'First Session',
        requirement: '1+ completed session',
        earned: completedSessions >= 1,
      },
      {
        id: 'five-star',
        label: 'Five-Star',
        requirement: '4.5+ avg rating (2+ ratings)',
        earned: avgRating !== null && avgRating >= 4.5 && ratingCount >= 2,
      },
      {
        id: 'on-a-roll',
        label: 'On a Roll',
        requirement: '2+ day active streak',
        earned: activeStreak >= 2,
      },
      {
        id: 'big-earner',
        label: 'Big Earner',
        requirement: '10+ credits earned',
        earned: creditsEarned >= 10,
      },
    ];

    return {
      memberId: member.id,
      name: member.name,
      rank: 1,
      completedSessions,
      creditsEarned,
      avgRating,
      ratingCount,
      activeStreak,
      level,
      badges,
    };
  });

  entries.sort((a, b) => {
    if (b.completedSessions !== a.completedSessions) {
      return b.completedSessions - a.completedSessions;
    }
    const rA = a.avgRating ?? -1;
    const rB = b.avgRating ?? -1;
    if (rB !== rA) {
      return rB - rA;
    }
    if (b.creditsEarned !== a.creditsEarned) {
      return b.creditsEarned - a.creditsEarned;
    }
    return a.name.localeCompare(b.name);
  });

  for (let i = 0; i < entries.length; i += 1) {
    if (i > 0 && sameSortKeys(entries[i - 1], entries[i])) {
      entries[i].rank = entries[i - 1].rank;
    } else {
      entries[i].rank = i + 1;
    }
  }

  return entries;
}

export type LeagueQuestId = 'teach-session' | 'earn-rating' | 'book-new-category';

export interface LeagueQuest {
  id: LeagueQuestId;
  title: string;
  description: string;
  current: number;
  target: number;
  progressPercent: number;
  completed: boolean;
  xpLabel: string;
}

/**
 * Pure read-only cosmetic quest selector derived from real bookings and ratings.
 * Never mutates state, stores anything new, or grants credits.
 */
export function computeDailyQuests(
  state: AppState,
  memberId: string
): LeagueQuest[] {
  const taughtCompleted = state.bookings.filter(
    (b) => b.mentorId === memberId && b.status === 'Completed'
  ).length;

  const highRatingCount = state.offers
    .filter((o) => o.mentorId === memberId)
    .flatMap((o) => o.ratings)
    .filter((r) => r >= 4).length;

  const offerCategoryById = new Map<string, string>();
  for (const offer of state.offers) {
    offerCategoryById.set(offer.id, offer.category);
  }
  const bookedCategories = new Set<string>();
  for (const booking of state.bookings) {
    if (booking.learnerId !== memberId || booking.status === 'Cancelled') continue;
    const category = offerCategoryById.get(booking.offerId);
    if (category) bookedCategories.add(category);
  }

  const categoryTarget = 3;
  const catCurrent = Math.min(bookedCategories.size, categoryTarget);

  return [
    {
      id: 'teach-session',
      title: 'Teach 1 session',
      description: 'Complete 1 session as a mentor',
      current: Math.min(taughtCompleted, 1),
      target: 1,
      progressPercent: taughtCompleted >= 1 ? 100 : 0,
      completed: taughtCompleted >= 1,
      xpLabel: '+1 XP',
    },
    {
      id: 'earn-rating',
      title: 'Earn a 4+ star rating',
      description: 'Receive a 4 or 5 star offer rating',
      current: Math.min(highRatingCount, 1),
      target: 1,
      progressPercent: highRatingCount >= 1 ? 100 : 0,
      completed: highRatingCount >= 1,
      xpLabel: '+1 XP',
    },
    {
      id: 'book-new-category',
      title: 'Book a new category',
      description: `Learn across ${categoryTarget} distinct categories`,
      current: catCurrent,
      target: categoryTarget,
      progressPercent: Math.round((catCurrent / categoryTarget) * 100),
      completed: bookedCategories.size >= categoryTarget,
      xpLabel: '+2 XP',
    },
  ];
}

