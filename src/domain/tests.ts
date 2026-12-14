import { computeActiveStreak, computeDailyQuests, computeLeagueBoard, getLevelInfo } from './leaderboard';
import { bookSlot, cancelBooking, completeBooking, createOffer, rateBooking } from './rules';
import {
  filterAndSortOffers,
  formatRating,
  getAverageRating,
  getLearnerSessions,
  getMemberBalance,
  getMemberById,
  getMentorBookings,
  getMentorOffers,
  getOpenSlotsCount,
  runIntegrityCheck,
} from './selectors';
import { createSeedState } from './seed';
import { parseAndLoadState, validateAppState } from './storage';
import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_COST,
  MIN_COST,
  SCHEMA_VERSION,
  type AppState,
} from './types';

export interface SelfTestResult {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

function makeFreshState(now: number): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    actingMemberId: 'm1',
    members: [
      { id: 'm1', name: 'Arjun', startingCredits: 10 },
      { id: 'm2', name: 'Meera', startingCredits: 10 },
      { id: 'm3', name: 'Kabir', startingCredits: 10 },
    ],
    offers: [
      {
        id: 'o1',
        title: 'Python 101',
        mentorId: 'm2',
        category: 'Programming',
        level: 'Beginner',
        durationMin: 60,
        cost: 3,
        slots: [
          { id: 's1', start: new Date(now + 1 * HOUR).toISOString(), bookingId: null },
          { id: 's2', start: new Date(now + 5 * HOUR).toISOString(), bookingId: null },
          { id: 's3', start: new Date(now + 8 * HOUR).toISOString(), bookingId: null },
          { id: 's4', start: new Date(now + 12 * HOUR).toISOString(), bookingId: null },
          { id: 's5', start: new Date(now + 1.5 * HOUR).toISOString(), bookingId: null },
          { id: 's-b2b', start: new Date(now + 2 * HOUR).toISOString(), bookingId: null },
          { id: 's-past', start: new Date(now - 30 * MINUTE).toISOString(), bookingId: null },
        ],
        ratings: [4],
      },
      {
        id: 'o2',
        title: 'Expensive Design',
        mentorId: 'm2',
        category: 'Design',
        level: 'Advanced',
        durationMin: 60,
        cost: 5,
        slots: [
          { id: 'o2-s1', start: new Date(now + 20 * HOUR).toISOString(), bookingId: null },
          { id: 'o2-s2', start: new Date(now + 24 * HOUR).toISOString(), bookingId: null },
        ],
        ratings: [5],
      },
      {
        id: 'o3',
        title: 'Arjun Guitar',
        mentorId: 'm1',
        category: 'Music',
        level: 'Beginner',
        durationMin: 30,
        cost: 2,
        slots: [
          { id: 'o3-s1', start: new Date(now + 3 * HOUR).toISOString(), bookingId: null },
        ],
        ratings: [],
      },
      {
        id: 'o4',
        title: 'Full Workshop',
        mentorId: 'm3',
        category: 'Fitness',
        level: 'Beginner',
        durationMin: 30,
        cost: 2,
        slots: [
          { id: 'o4-s1', start: new Date(now + 6 * HOUR).toISOString(), bookingId: 'BK-FULL01' },
        ],
        ratings: [5],
      },
    ],
    bookings: [],
    ledger: [],
    bookingCounter: 1,
  };
}

function assertAllReconciled(state: AppState): boolean {
  return runIntegrityCheck(state).passed;
}

export function runAllSelfTests(): SelfTestResult[] {
  const now = Date.parse('2026-12-14T10:00:00.000Z');
  const results: SelfTestResult[] = [];
  const check = (id: number, name: string, passed: boolean, detail: string) => {
    results.push({ id, name, passed, detail });
  };

  // 1. Seed marketplace shape & fields
  {
    const seed = createSeedState(now);
    const validOffers =
      seed.offers.length >= 12 &&
      seed.offers.every(
        (o) =>
          o.title.trim().length > 0 &&
          Boolean(getMemberById(seed, o.mentorId)) &&
          CATEGORIES.includes(o.category) &&
          LEVELS.includes(o.level) &&
          DURATIONS.includes(o.durationMin) &&
          Number.isInteger(o.cost) &&
          o.cost >= MIN_COST &&
          o.cost <= MAX_COST &&
          typeof formatRating(o.ratings) === 'string' &&
          getOpenSlotsCount(o, now) >= 0
      );
    const allStart10 = seed.members.every((m) => m.startingCredits === 10);
    check(
      1,
      'Marketplace has 12+ complete offers & every member starts with 10 cr',
      validOffers && allStart10 && assertAllReconciled(seed),
      `${seed.offers.length} offers valid, ${seed.members.length} members start at 10, conserved: ${assertAllReconciled(seed)}`
    );
  }

  // 2. Search, filters, both cost sorts, rating sort, and combined filter
  {
    const seed = createSeedState(now);
    const byTitle = filterAndSortOffers(seed, { search: 'python', category: 'All', level: 'All', sort: 'rating-desc' });
    const byMentor = filterAndSortOffers(seed, { search: 'ARJUN', category: 'All', level: 'All', sort: 'rating-desc' });
    const byCat = filterAndSortOffers(seed, { search: '', category: 'Music', level: 'All', sort: 'rating-desc' });
    const byLevel = filterAndSortOffers(seed, { search: '', category: 'All', level: 'Advanced', sort: 'rating-desc' });
    const costAsc = filterAndSortOffers(seed, { search: '', category: 'All', level: 'All', sort: 'cost-asc' });
    const costDesc = filterAndSortOffers(seed, { search: '', category: 'All', level: 'All', sort: 'cost-desc' });
    const ratingDesc = filterAndSortOffers(seed, { search: '', category: 'All', level: 'All', sort: 'rating-desc' });
    const combined = filterAndSortOffers(seed, { search: 'arjun', category: 'Programming', level: 'Intermediate', sort: 'rating-desc' });

    const ascOk = costAsc.every((o, i) => i === 0 || costAsc[i - 1].cost <= o.cost);
    const descOk = costDesc.every((o, i) => i === 0 || costDesc[i - 1].cost >= o.cost);
    const ratingOk = ratingDesc.every((o, i) => i === 0 || (getAverageRating(ratingDesc[i - 1].ratings) ?? -1) >= (getAverageRating(o.ratings) ?? -1));
    check(
      2,
      'Search (title & mentor), category, level, cost asc/desc, rating sort & combined',
      byTitle.length > 0 &&
        byMentor.length >= 2 &&
        byCat.every((o) => o.category === 'Music') &&
        byLevel.every((o) => o.level === 'Advanced') &&
        ascOk &&
        descOk &&
        ratingOk &&
        combined.length === 1 &&
        combined[0].id === 'off-02',
      `title:${byTitle.length}, mentor:${byMentor.length}, cat:${byCat.length}, lvl:${byLevel.length}, combined:${combined.length}`
    );
  }

  // 3. Fully booked offer & past slots excluded from open count
  {
    const seed = createSeedState(now);
    const fullOffer = seed.offers.find((o) => o.id === 'off-16');
    const openOnFull = fullOffer ? getOpenSlotsCount(fullOffer, now) : -1;
    const tryBookFull = fullOffer
      ? bookSlot(seed, { learnerId: 'mem-sana', offerId: fullOffer.id, slotId: fullOffer.slots[0].id }, now)
      : { ok: true as const };

    const s0 = makeFreshState(now);
    const o1 = s0.offers.find((o) => o.id === 'o1')!;
    const pastSlotExcluded = getOpenSlotsCount(o1, now) === 6; // 7 total minus 1 past
    check(
      3,
      'Fully booked offer has 0 open slots, past slots excluded',
      openOnFull === 0 && !tryBookFull.ok && pastSlotExcluded,
      `Full open=${openOnFull}, blocked=${!tryBookFull.ok}, pastExcluded=${pastSlotExcluded}`
    );
  }

  // 4. Standard booking deducts learner immediately, leaves mentor unchanged, creates ledger entry
  {
    const s0 = makeFreshState(now);
    const res = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now);
    const learnerBal = res.ok ? getMemberBalance(res.state, 'm1') : -1;
    const mentorBal = res.ok ? getMemberBalance(res.state, 'm2') : -1;
    const entry = res.ok ? res.state.ledger.find((l) => l.type === 'booking') : undefined;
    const bookedId = res.ok ? res.data?.booking.id : undefined;
    const validEntry = Boolean(entry && entry.amount === -3 && entry.date && entry.bookingId === bookedId);
    const slotTaken = res.ok && res.state.offers.find((o) => o.id === 'o1')?.slots.find((s) => s.id === 's2')?.bookingId === bookedId;
    const unchangedOriginal = getMemberBalance(s0, 'm1') === 10 && s0.bookings.length === 0;
    check(
      4,
      'Book 3-credit session -> learner 7, mentor 10, ledger entry, slot taken',
      res.ok && learnerBal === 7 && mentorBal === 10 && validEntry && slotTaken && unchangedOriginal && assertAllReconciled(res.state),
      res.ok ? `Learner=${learnerBal}, Mentor=${mentorBal}, ledger=${validEntry}, taken=${slotTaken}` : res.error
    );
  }

  // 5. Block 1: own offer
  {
    const s0 = makeFreshState(now);
    const res = bookSlot(s0, { learnerId: 'm1', offerId: 'o3', slotId: 'o3-s1' }, now);
    check(5, 'Block 1: Book your own offer -> rejected, state unchanged', !res.ok && res.error === 'You cannot book your own offer.' && s0.bookings.length === 0, !res.ok ? res.error : 'Allowed');
  }

  // 6. Block 2: slot taken / double submit same slot
  {
    const s0 = makeFreshState(now);
    const r1 = bookSlot(s0, { learnerId: 'm3', offerId: 'o1', slotId: 's2' }, now);
    const r2 = r1.ok ? bookSlot(r1.state, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now) : r1;
    const r3 = r1.ok ? bookSlot(r1.state, { learnerId: 'm3', offerId: 'o1', slotId: 's2' }, now) : r1;
    check(
      6,
      'Block 2: Slot taken & double submit of same slot -> rejected',
      r1.ok && !r2.ok && !r3.ok && r2.error === 'This slot is already taken. Please choose another.' && r1.state.bookings.length === 1 && assertAllReconciled(r1.state),
      !r2.ok ? `${r2.error} (bookings stayed ${r1.ok ? r1.state.bookings.length : -1})` : 'Allowed'
    );
  }

  // 7. Block 3: slot in the past
  {
    const s0 = makeFreshState(now);
    const res = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's-past' }, now);
    check(7, 'Block 3: Book slot in the past -> rejected', !res.ok && res.error === 'This slot is in the past and cannot be booked.', !res.ok ? res.error : 'Allowed');
  }

  // 8. Block 4: 3 active booking limit (cancelled & completed do not count)
  {
    const s0 = makeFreshState(now);
    s0.members[0] = { ...s0.members[0], startingCredits: 30 };
    const r1 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now);
    const r2 = r1.ok ? bookSlot(r1.state, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now) : r1;
    const r3 = r2.ok ? bookSlot(r2.state, { learnerId: 'm1', offerId: 'o1', slotId: 's3' }, now) : r2;
    const blocked4 = r3.ok ? bookSlot(r3.state, { learnerId: 'm1', offerId: 'o1', slotId: 's4' }, now) : r3;
    // Cancel one and complete another -> active count drops to 1, allowing new bookings
    const cancelled = r3.ok ? cancelBooking(r3.state, { bookingId: r3.data!.booking.id, actorId: 'm1' }, now) : r3;
    const completed = cancelled.ok && r1.ok ? completeBooking(cancelled.state, { bookingId: r1.data!.booking.id, actorId: 'm2' }, now + 2 * HOUR) : cancelled;
    const allowedAgain = completed.ok ? bookSlot(completed.state, { learnerId: 'm1', offerId: 'o1', slotId: 's4' }, now) : completed;
    check(
      8,
      'Block 4: 4th active booking blocked; Cancelled/Completed free capacity',
      r3.ok && !blocked4.ok && blocked4.error.includes('at most 3 active bookings') && allowedAgain.ok && assertAllReconciled(allowedAgain.state),
      !blocked4.ok && allowedAgain.ok ? `4th blocked, reopened after cancel+complete` : 'Failed'
    );
  }

  // 9. Block 5: overlapping time blocked, back-to-back (end === start) allowed
  {
    const s0 = makeFreshState(now);
    const r1 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now); // +1h to +2h
    const overlap = r1.ok ? bookSlot(r1.state, { learnerId: 'm1', offerId: 'o1', slotId: 's5' }, now) : r1; // +1.5h to +2.5h
    const backToBack = r1.ok ? bookSlot(r1.state, { learnerId: 'm1', offerId: 'o1', slotId: 's-b2b' }, now) : r1; // +2h to +3h
    check(
      9,
      'Block 5: Overlapping slot blocked; back-to-back (end === start) allowed',
      r1.ok && !overlap.ok && overlap.error.includes('Time clash') && backToBack.ok && assertAllReconciled(backToBack.state),
      !overlap.ok && backToBack.ok ? `Overlap blocked, back-to-back allowed` : 'Failed'
    );
  }

  // 10. Block 6: insufficient credits (5 cr with 4 cr) blocked; cost === balance allowed
  {
    const s0 = makeFreshState(now);
    s0.members[0] = { ...s0.members[0], startingCredits: 4 };
    const blocked5with4 = bookSlot(s0, { learnerId: 'm1', offerId: 'o2', slotId: 'o2-s1' }, now); // balance 4, cost 5 -> blocked
    s0.members[0] = { ...s0.members[0], startingCredits: 5 };
    const exactFit = bookSlot(s0, { learnerId: 'm1', offerId: 'o2', slotId: 'o2-s1' }, now); // balance 5, cost 5 -> 0
    const shortFunds = exactFit.ok ? bookSlot(exactFit.state, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now) : exactFit; // balance 0, cost 3
    check(
      10,
      'Block 6: 5-cr session with 4 cr blocked; cost === balance allowed (bal 0)',
      !blocked5with4.ok &&
        blocked5with4.error.includes('Not enough credits') &&
        exactFit.ok &&
        getMemberBalance(exactFit.state, 'm1') === 0 &&
        !shortFunds.ok &&
        shortFunds.error.includes('Not enough credits') &&
        assertAllReconciled(exactFit.state),
      !blocked5with4.ok && !shortFunds.ok ? `4-cr blocked; exact fit ok (bal 0)` : 'Failed'
    );
  }

  // 11. 50 consecutive unique booking IDs
  {
    const slots = Array.from({ length: 50 }, (_, i) => ({
      id: `bulk-s-${i}`,
      start: new Date(now + (i + 1) * 2 * HOUR).toISOString(),
      bookingId: null,
    }));
    const learners = Array.from({ length: 50 }, (_, i) => ({
      id: `L-${i}`,
      name: `Learner ${i}`,
      startingCredits: 10,
    }));
    let st: AppState = {
      schemaVersion: SCHEMA_VERSION,
      actingMemberId: 'L-0',
      members: [{ id: 'mentor-1', name: 'Mentor', startingCredits: 10 }, ...learners],
      offers: [
        { id: 'bulk-o', title: 'Bulk Session', mentorId: 'mentor-1', category: 'Academics', level: 'Beginner', durationMin: 60, cost: 2, slots, ratings: [] },
      ],
      bookings: [],
      ledger: [],
      bookingCounter: 1,
    };
    let ok = true;
    const ids = new Set<string>();
    for (let i = 0; i < 50; i += 1) {
      const r = bookSlot(st, { learnerId: `L-${i}`, offerId: 'bulk-o', slotId: `bulk-s-${i}` }, now);
      if (!r.ok || ids.has(r.data!.booking.id)) {
        ok = false;
        break;
      }
      ids.add(r.data!.booking.id);
      st = r.state;
    }
    check(
      11,
      '50 consecutive bookings generate 50 unique IDs & conserve credits',
      ok && ids.size === 50 && assertAllReconciled(st),
      `Unique IDs: ${ids.size}/50, conserved: ${assertAllReconciled(st)}`
    );
  }

  // 12. Cancellation 5h early & 2h boundary (5h, 2h, 2h-1ms, 2h+1ms)
  {
    const s0 = makeFreshState(now);
    const startMs = Date.parse(s0.offers[0].slots.find((s) => s.id === 's2')!.start);
    const booked = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now);
    const bid = booked.ok ? booked.data!.booking.id : '';
    const early5h = booked.ok ? cancelBooking(booked.state, { bookingId: bid, actorId: 'm1' }, startMs - 5 * HOUR) : booked;
    const exact2h = booked.ok ? cancelBooking(booked.state, { bookingId: bid, actorId: 'm1' }, startMs - 2 * HOUR) : booked;
    const under2h = booked.ok ? cancelBooking(booked.state, { bookingId: bid, actorId: 'm1' }, startMs - (2 * HOUR - 1)) : booked;
    const over2h = booked.ok ? cancelBooking(booked.state, { bookingId: bid, actorId: 'm1' }, startMs - (2 * HOUR + 1)) : booked;
    const slotReopened = early5h.ok && early5h.state.offers[0].slots.find((s) => s.id === 's2')?.bookingId === null;
    check(
      12,
      'Cancel boundary: 5h, 2h exact & 2h+1ms -> full refund (3); 2h-1ms -> partial (1)',
      early5h.ok && early5h.data?.refund === 3 && early5h.data?.compensation === 0 && slotReopened &&
        exact2h.ok && exact2h.data?.refund === 3 && exact2h.data?.compensation === 0 &&
        over2h.ok && over2h.data?.refund === 3 &&
        under2h.ok && under2h.data?.refund === 1 && under2h.data?.compensation === 2 &&
        assertAllReconciled(exact2h.state) && assertAllReconciled(under2h.state),
      `5h=${early5h.ok ? early5h.data?.refund : 'ERR'}, 2h=${exact2h.ok ? exact2h.data?.refund : 'ERR'}, 2h-1ms=${under2h.ok ? under2h.data?.refund : 'ERR'}`
    );
  }

  // 13. Late cancel floor(cost * 0.5) for costs 1, 2, 3, 4, 5
  {
    const expectedRefunds = [0, 1, 1, 2, 2];
    const details: string[] = [];
    let allOk = true;
    for (let cost = 1; cost <= 5; cost += 1) {
      const s0 = makeFreshState(now);
      s0.offers[0] = { ...s0.offers[0], cost };
      const b = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now);
      const c = b.ok ? cancelBooking(b.state, { bookingId: b.data!.booking.id, actorId: 'm1' }, now) : b;
      const expectedR = expectedRefunds[cost - 1];
      const expectedC = cost - expectedR;
      const pass = Boolean(
        c.ok &&
          c.data?.refund === expectedR &&
          c.data?.compensation === expectedC &&
          c.state.ledger.some((l) => l.type === 'refund' && l.amount === expectedR) &&
          assertAllReconciled(c.state)
      );
      if (!pass) allOk = false;
      details.push(`${cost}→${c.ok ? c.data?.refund : '?'}/${c.ok ? c.data?.compensation : '?'}`);
    }
    check(13, 'Late cancel floor(cost×0.5) for costs 1–5 (0,1,1,2,2) & conserved', allOk, details.join(', '));
  }

  // 14. Cancel after start follows <2h rule
  {
    const s0 = makeFreshState(now);
    const b = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now); // starts +1h, cost 3
    const c = b.ok ? cancelBooking(b.state, { bookingId: b.data!.booking.id, actorId: 'm1' }, now + 90 * MINUTE) : b;
    check(
      14,
      'Cancel after session start follows <2h partial refund rule',
      c.ok && c.data?.refund === 1 && c.data?.compensation === 2 && assertAllReconciled(c.state),
      c.ok ? `Refund=${c.data?.refund}, comp=${c.data?.compensation}` : c.error
    );
  }

  // 15. Cancel Completed, Cancel Cancelled (double cancel) -> rejected, no double refund
  {
    const s0 = makeFreshState(now);
    const b1 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now);
    const b1Id = b1.ok ? b1.data!.booking.id : '';
    const comp = b1.ok ? completeBooking(b1.state, { bookingId: b1Id, actorId: 'm2' }, now + 2 * HOUR) : b1;
    const cancelComp = comp.ok ? cancelBooking(comp.state, { bookingId: b1Id, actorId: 'm1' }, now + 2 * HOUR) : comp;

    const b2 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now);
    const b2Id = b2.ok ? b2.data!.booking.id : '';
    const c1 = b2.ok ? cancelBooking(b2.state, { bookingId: b2Id, actorId: 'm1' }, now) : b2;
    const c2 = c1.ok ? cancelBooking(c1.state, { bookingId: b2Id, actorId: 'm1' }, now) : c1;
    const refundCount = c1.ok ? c1.state.ledger.filter((l) => l.type === 'refund').length : 0;
    const conservedAfter = c1.ok ? assertAllReconciled(c1.state) : false;
    check(
      15,
      'Cancel Completed & double Cancel rejected (no double refund)',
      !cancelComp.ok && !c2.ok && refundCount === 1 && conservedAfter,
      `Completed blocked=${!cancelComp.ok}, 2nd cancel blocked=${!c2.ok}, refunds=${refundCount}`
    );
  }

  // 16. Complete rules: before start, after start, cancelled, double complete, non-owner
  {
    const s0 = makeFreshState(now);
    const b1 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's1' }, now); // +1h
    const b1Id = b1.ok ? b1.data!.booking.id : '';
    const early = b1.ok ? completeBooking(b1.state, { bookingId: b1Id, actorId: 'm2' }, now) : b1;
    const wrongMentor = b1.ok ? completeBooking(b1.state, { bookingId: b1Id, actorId: 'm3' }, now + 2 * HOUR) : b1;
    const okComp = b1.ok ? completeBooking(b1.state, { bookingId: b1Id, actorId: 'm2' }, now + 1 * HOUR) : b1;
    const doubleComp = okComp.ok ? completeBooking(okComp.state, { bookingId: b1Id, actorId: 'm2' }, now + 2 * HOUR) : okComp;
    const earningEntries = okComp.ok ? okComp.state.ledger.filter((l) => l.type === 'earning') : [];

    const b2 = bookSlot(s0, { learnerId: 'm1', offerId: 'o1', slotId: 's2' }, now);
    const b2Id = b2.ok ? b2.data!.booking.id : '';
    const canc = b2.ok ? cancelBooking(b2.state, { bookingId: b2Id, actorId: 'm1' }, now) : b2;
    const compCanc = canc.ok ? completeBooking(canc.state, { bookingId: b2Id, actorId: 'm2' }, now + 6 * HOUR) : canc;

    check(
      16,
      'Complete: early, non-owner, cancelled & double blocked; valid pays mentor +cost',
      !early.ok &&
        !wrongMentor.ok &&
        okComp.ok &&
        getMemberBalance(okComp.state, 'm2') === 13 &&
        earningEntries.length === 1 &&
        !doubleComp.ok &&
        !compCanc.ok &&
        assertAllReconciled(okComp.state),
      `early=${!early.ok}, nonOwner=${!wrongMentor.ok}, double=${!doubleComp.ok}, canc=${!compCanc.ok}, mentorBal=${okComp.ok ? getMemberBalance(okComp.state, 'm2') : -1}`
    );
  }

  // 17. Mentor bookings sorted by start time ascending
  {
    const seed = createSeedState(now);
    const mentorBookings = getMentorBookings(seed, 'mem-aarav');
    const sortedAsc = mentorBookings.every((b, i) => i === 0 || Date.parse(mentorBookings[i - 1].start) <= Date.parse(b.start));
    check(17, 'Mentor bookings sorted by start time ascending', sortedAsc, `${mentorBookings.length} bookings checked`);
  }

  // 18. Create offer rejects all invalid inputs
  {
    const s0 = makeFreshState(now);
    const future1 = new Date(now + 10 * HOUR).toISOString();
    const futureOverlap = new Date(now + 10.5 * HOUR).toISOString();
    const futureOk2 = new Date(now + 14 * HOUR).toISOString();
    const past = new Date(now - HOUR).toISOString();
    const base = { mentorId: 'm1', title: 'Valid Offer', category: 'Programming', level: 'Beginner', durationMin: 60, cost: 2, slotStarts: [future1] };

    const cases: [string, Record<string, unknown>][] = [
      ['empty', { title: '' }],
      ['whitespace', { title: '   ' }],
      ['no-cat', { category: '' }],
      ['no-lvl', { level: '' }],
      ['dur-45', { durationMin: 45 }],
      ['cost-0', { cost: 0 }],
      ['cost-6', { cost: 6 }],
      ['cost-2.5', { cost: 2.5 }],
      ['cost-abc', { cost: 'abc' }],
      ['cost-NaN', { cost: Number.NaN }],
      ['cost-neg', { cost: -2 }],
      ['no-slots', { slotStarts: [] }],
      ['past-slot', { slotStarts: [past] }],
      ['dup-slots', { slotStarts: [future1, future1] }],
      ['overlap-slots', { slotStarts: [future1, futureOverlap] }],
    ];
    const failed = cases.filter(([, patch]) => createOffer(s0, { ...base, ...patch }, now).ok).map(([n]) => n);
    const valid = createOffer(s0, { ...base, slotStarts: [future1, futureOk2] }, now);
    const appears = valid.ok && valid.state.offers.some((o) => o.title === 'Valid Offer');
    check(
      18,
      'Create offer rejects all 15 invalid inputs; valid offer persists in marketplace',
      failed.length === 0 && Boolean(valid.ok && appears),
      failed.length === 0 ? `All 15 invalid rejected; valid added` : `Unexpectedly allowed: ${failed.join(', ')}`
    );
  }

  // 19. Rating rules: only Completed, only learner, 1-5 integers, only once, offer avg updates in state
  {
    const s0 = makeFreshState(now);
    const bValid = bookSlot(s0, { learnerId: 'm3', offerId: 'o3', slotId: 'o3-s1' }, now);
    const bid = bValid.ok ? bValid.data!.booking.id : '';
    const rateBeforeComplete = bValid.ok ? rateBooking(bValid.state, { bookingId: bid, actorId: 'm3', rating: 5 }, now) : bValid;
    const comp = bValid.ok ? completeBooking(bValid.state, { bookingId: bid, actorId: 'm1' }, now + 4 * HOUR) : bValid;
    const rateNonLearner = comp.ok ? rateBooking(comp.state, { bookingId: bid, actorId: 'm1', rating: 5 }, now + 4 * HOUR) : comp;
    const badRatings: unknown[] = [0, 6, 2.5, 'five', Number.NaN];
    const badAccepted = comp.ok ? badRatings.filter((val) => rateBooking(comp.state, { bookingId: bid, actorId: 'm3', rating: val }, now).ok) : [];
    const r1 = comp.ok ? rateBooking(comp.state, { bookingId: bid, actorId: 'm3', rating: 5 }, now + 4 * HOUR) : comp;
    const r2 = r1.ok ? rateBooking(r1.state, { bookingId: bid, actorId: 'm3', rating: 4 }, now + 4 * HOUR) : r1;
    const updatedOfferAvg = r1.ok ? getAverageRating(r1.state.offers.find((o) => o.id === 'o3')?.ratings ?? []) : null;
    const avg54 = getAverageRating([5, 4]);
    const unratedText = formatRating([]);
    check(
      19,
      'Rating: Completed+learner only, 1–5 int, once, offer avg updates in state & "New"',
      !rateBeforeComplete.ok &&
        !rateNonLearner.ok &&
        badAccepted.length === 0 &&
        r1.ok &&
        !r2.ok &&
        updatedOfferAvg === 5 &&
        avg54 === 4.5 &&
        unratedText === 'New' &&
        !Number.isNaN(avg54),
      `offerAvg=${updatedOfferAvg}, avg([5,4])=${avg54}, empty="${unratedText}", badAccepted=${badAccepted.length}, 2ndBlocked=${!r2.ok}`
    );
  }

  // 20. Persistence round-trip, corrupt JSON, wrong schema version, empty storage, Reset Demo
  {
    const seed = createSeedState(now);
    const mutated = bookSlot(seed, { learnerId: 'mem-meera', offerId: 'off-01', slotId: 'off-01-s2' }, now);
    const serialized = JSON.stringify(mutated.ok ? mutated.state : seed);
    const roundTrip = parseAndLoadState(serialized, now);
    const corrupt = parseAndLoadState('{not valid json', now);
    const wrongSchema = parseAndLoadState(JSON.stringify({ ...seed, schemaVersion: 99 }), now);
    const empty = parseAndLoadState(null, now);
    const resetSeed = createSeedState(now);
    const resetMatchesSeed =
      JSON.stringify(resetSeed) === JSON.stringify(seed) &&
      mutated.ok &&
      resetSeed.bookings.length === seed.bookings.length &&
      resetSeed.bookings.length < mutated.state.bookings.length;
    check(
      20,
      'Persistence: round-trip exact, corrupt/wrong-schema/empty fallback & Reset Demo restores seed',
      !roundTrip.recoveredFromCorruption &&
        JSON.stringify(roundTrip.state) === serialized &&
        corrupt.recoveredFromCorruption &&
        validateAppState(corrupt.state) &&
        wrongSchema.recoveredFromCorruption &&
        validateAppState(wrongSchema.state) &&
        !empty.recoveredFromCorruption &&
        resetMatchesSeed,
      `roundTripExact=${JSON.stringify(roundTrip.state) === serialized}, corruptRecovered=${corrupt.recoveredFromCorruption}, resetRestored=${resetMatchesSeed}`
    );
  }

  // 21. Member switching selectors stay isolated & consistent
  {
    const seed = createSeedState(now);
    const arjunSessions = getLearnerSessions(seed, 'mem-aarav');
    const meeraSessions = getLearnerSessions(seed, 'mem-meera');
    const arjunOffers = getMentorOffers(seed, 'mem-aarav');
    const devOffers = getMentorOffers(seed, 'mem-dev');
    const distinctBalances = getMemberBalance(seed, 'mem-meera') !== getMemberBalance(seed, 'mem-dev');
    check(
      21,
      'Member switching yields distinct wallets, sessions & mentor offers',
      distinctBalances &&
        arjunSessions.every((b) => b.learnerId === 'mem-aarav') &&
        meeraSessions.every((b) => b.learnerId === 'mem-meera') &&
        arjunOffers.every((o) => o.mentorId === 'mem-aarav') &&
        devOffers.every((o) => o.mentorId === 'mem-dev') &&
        assertAllReconciled(seed),
      `Meera bal=${getMemberBalance(seed, 'mem-meera')}, Dev bal=${getMemberBalance(seed, 'mem-dev')}`
    );
  }

  // 22. Leaderboard ranking order & immutability
  {
    const seed = createSeedState(now);
    const snapshot = JSON.stringify({ bookings: seed.bookings, ledger: seed.ledger });
    const mentorBoard = computeLeagueBoard(seed, 'mentors', now);
    const learnerBoard = computeLeagueBoard(seed, 'learners', now);
    const nonZeroMentors = mentorBoard.filter((e) => e.completedSessions > 0).length;
    const nonZeroLearners = learnerBoard.filter((e) => e.completedSessions > 0).length;
    const unchanged = JSON.stringify({ bookings: seed.bookings, ledger: seed.ledger }) === snapshot;
    const sorted = mentorBoard.every((e, i) => i === 0 || mentorBoard[i - 1].completedSessions >= e.completedSessions);
    check(
      22,
      'Leaderboard: seed has 4+ scored mentors & learners; read-only (no mutation)',
      nonZeroMentors >= 4 && nonZeroLearners >= 4 && unchanged && sorted,
      `nonZeroMentors=${nonZeroMentors}, nonZeroLearners=${nonZeroLearners}, immutable=${unchanged}`
    );
  }

  // 23. Leaderboard tiebreakers (avgRating -> creditsEarned -> name) & shared ranks
  {
    const st: AppState = {
      schemaVersion: SCHEMA_VERSION,
      actingMemberId: 'a',
      members: [
        { id: 'a', name: 'Zara', startingCredits: 10 },
        { id: 'b', name: 'Bina', startingCredits: 10 },
        { id: 'c', name: 'Aman', startingCredits: 10 },
        { id: 'd', name: 'Dev', startingCredits: 10 },
      ],
      offers: [
        { id: 'oa', title: 'OA', mentorId: 'a', category: 'Music', level: 'Beginner', durationMin: 60, cost: 3, slots: [], ratings: [5] },
        { id: 'ob', title: 'OB', mentorId: 'b', category: 'Music', level: 'Beginner', durationMin: 60, cost: 3, slots: [], ratings: [5] },
        { id: 'oc', title: 'OC', mentorId: 'c', category: 'Music', level: 'Beginner', durationMin: 60, cost: 3, slots: [], ratings: [5] },
        { id: 'od', title: 'OD', mentorId: 'd', category: 'Music', level: 'Beginner', durationMin: 60, cost: 3, slots: [], ratings: [4] },
      ],
      bookings: [
        { id: 'BK-1', offerId: 'oa', slotId: 's1', learnerId: 'b', mentorId: 'a', start: new Date(now).toISOString(), end: new Date(now + HOUR).toISOString(), cost: 3, status: 'Completed', rating: 5, createdAt: new Date(now).toISOString() },
        { id: 'BK-2', offerId: 'ob', slotId: 's2', learnerId: 'a', mentorId: 'b', start: new Date(now).toISOString(), end: new Date(now + HOUR).toISOString(), cost: 3, status: 'Completed', rating: 5, createdAt: new Date(now).toISOString() },
        { id: 'BK-3', offerId: 'oc', slotId: 's3', learnerId: 'a', mentorId: 'c', start: new Date(now).toISOString(), end: new Date(now + HOUR).toISOString(), cost: 3, status: 'Completed', rating: 5, createdAt: new Date(now).toISOString() },
        { id: 'BK-4', offerId: 'od', slotId: 's4', learnerId: 'a', mentorId: 'd', start: new Date(now).toISOString(), end: new Date(now + HOUR).toISOString(), cost: 3, status: 'Completed', rating: 4, createdAt: new Date(now).toISOString() },
      ],
      ledger: [
        { id: 'L1', memberId: 'a', type: 'earning', amount: 5, date: new Date(now).toISOString(), bookingId: 'BK-1', description: 'e' },
        { id: 'L2', memberId: 'b', type: 'earning', amount: 3, date: new Date(now).toISOString(), bookingId: 'BK-2', description: 'e' },
        { id: 'L3', memberId: 'c', type: 'earning', amount: 3, date: new Date(now).toISOString(), bookingId: 'BK-3', description: 'e' },
        { id: 'L4', memberId: 'd', type: 'earning', amount: 9, date: new Date(now).toISOString(), bookingId: 'BK-4', description: 'e' },
      ],
      bookingCounter: 5,
    };
    const board = computeLeagueBoard(st, 'mentors', now);
    // Zara (#1: 1 comp, 5.0, 5 cr), Aman (#2 tied: 1 comp, 5.0, 3 cr), Bina (#2 tied: 1 comp, 5.0, 3 cr), Dev (#4: 1 comp, 4.0, 9 cr)
    const ok =
      board[0].name === 'Zara' && board[0].rank === 1 &&
      board[1].name === 'Aman' && board[1].rank === 2 &&
      board[2].name === 'Bina' && board[2].rank === 2 &&
      board[3].name === 'Dev' && board[3].rank === 4;
    check(
      23,
      'Leaderboard tiebreakers (rating→credits→name) & shared rank numbers',
      ok,
      board.map((b) => `#${b.rank} ${b.name}`).join(', ')
    );
  }

  // 24. Level thresholds (Rookie 0-1, Helper 2-4, Pro 5-9, Legend 10+)
  {
    const ok =
      getLevelInfo(0).name === 'Rookie' &&
      getLevelInfo(1).name === 'Rookie' &&
      getLevelInfo(2).name === 'Helper' &&
      getLevelInfo(4).name === 'Helper' &&
      getLevelInfo(5).name === 'Pro' &&
      getLevelInfo(9).name === 'Pro' &&
      getLevelInfo(10).name === 'Legend' &&
      getLevelInfo(14).name === 'Legend' &&
      getLevelInfo(3).label === '2 more sessions to Pro';
    check(24, 'Leaderboard level thresholds & XP label text', ok, `3→"${getLevelInfo(3).label}", 10→${getLevelInfo(10).name}`);
  }

  // 25. Active streak calculation (consecutive days ending today, 0 if gap or no session today)
  {
    const st = makeFreshState(now);
    const day0 = new Date(now).toISOString();
    const day1 = new Date(now - 24 * HOUR).toISOString();
    const day3 = new Date(now - 72 * HOUR).toISOString(); // gap on day2
    st.bookings = [
      { id: 'S1', offerId: 'o1', slotId: 'x1', learnerId: 'm1', mentorId: 'm2', start: day0, end: day0, cost: 2, status: 'Completed', rating: null, createdAt: day0 },
      { id: 'S2', offerId: 'o1', slotId: 'x2', learnerId: 'm1', mentorId: 'm2', start: day1, end: day1, cost: 2, status: 'Completed', rating: null, createdAt: day1 },
      { id: 'S3', offerId: 'o1', slotId: 'x3', learnerId: 'm1', mentorId: 'm2', start: day3, end: day3, cost: 2, status: 'Completed', rating: null, createdAt: day3 },
    ];
    st.ledger = [
      { id: 'E1', memberId: 'm2', type: 'earning', amount: 2, date: day0, bookingId: 'S1', description: '' },
      { id: 'E2', memberId: 'm2', type: 'earning', amount: 2, date: day1, bookingId: 'S2', description: '' },
      { id: 'E3', memberId: 'm2', type: 'earning', amount: 2, date: day3, bookingId: 'S3', description: '' },
    ];
    const streakWithToday = computeActiveStreak(st, 'm2', 'mentors', now);
    const streakWithoutToday = computeActiveStreak(st, 'm2', 'mentors', now + 24 * HOUR);
    check(
      25,
      'Leaderboard activeStreak counts consecutive days ending today (0 if gap)',
      streakWithToday === 2 && streakWithoutToday === 0,
      `endingToday=${streakWithToday}, tomorrowNoSession=${streakWithoutToday}`
    );
  }

  // 26. Leaderboard empty state (0 completed sessions)
  {
    const st = makeFreshState(now);
    st.offers = st.offers.map((o) => ({ ...o, ratings: [] }));
    const board = computeLeagueBoard(st, 'mentors', now);
    const noneCompleted = board.every((e) => e.completedSessions === 0 && e.rank === 1 && e.badges.every((b) => !b.earned));
    check(26, 'Leaderboard empty state when nobody has completed a session', noneCompleted, `${board.length} members at 0 completed`);
  }

  // 27. Leaderboard badges (First Session, Five-Star, On a Roll, Big Earner)
  {
    const st = makeFreshState(now);
    const day0 = new Date(now).toISOString();
    const day1 = new Date(now - 24 * HOUR).toISOString();
    st.offers[0] = { ...st.offers[0], ratings: [5, 5] };
    st.bookings = [
      { id: 'B1', offerId: 'o1', slotId: 'a', learnerId: 'm1', mentorId: 'm2', start: day0, end: day0, cost: 5, status: 'Completed', rating: 5, createdAt: day0 },
      { id: 'B2', offerId: 'o1', slotId: 'b', learnerId: 'm1', mentorId: 'm2', start: day1, end: day1, cost: 5, status: 'Completed', rating: 5, createdAt: day1 },
    ];
    st.ledger = [
      { id: 'L1', memberId: 'm2', type: 'earning', amount: 5, date: day0, bookingId: 'B1', description: '' },
      { id: 'L2', memberId: 'm2', type: 'earning', amount: 5, date: day1, bookingId: 'B2', description: '' },
    ];
    const m2 = computeLeagueBoard(st, 'mentors', now).find((e) => e.memberId === 'm2')!;
    const earnedIds = m2.badges.filter((b) => b.earned).map((b) => b.id);
    check(
      27,
      'Leaderboard unlocks all 4 cosmetic badges accurately',
      earnedIds.length === 4,
      `Earned: ${earnedIds.join(', ')}`
    );
  }

  // 28. Daily quests selector: progress values, completed states, and zero mutation
  {
    const st = makeFreshState(now);
    st.offers = [
      { ...st.offers[0], id: 'q1', mentorId: 'm2', category: 'Programming', ratings: [3] },
      { ...st.offers[1], id: 'q2', mentorId: 'm1', category: 'Music', ratings: [5] },
      { ...st.offers[2], id: 'q3', mentorId: 'm1', category: 'Design', ratings: [4] },
      { ...st.offers[3], id: 'q4', mentorId: 'm1', category: 'Languages', ratings: [4] },
    ];
    const day0 = new Date(now).toISOString();
    st.bookings = [
      // m2 teaches 1 completed session (unlocks Teach 1 session)
      { id: 'QB1', offerId: 'q1', slotId: 'a', learnerId: 'm3', mentorId: 'm2', start: day0, end: day0, cost: 2, status: 'Completed', rating: null, createdAt: day0 },
      // m2 books 2 non-cancelled distinct categories + 1 cancelled (should stay 2/3)
      { id: 'QB2', offerId: 'q2', slotId: 'b', learnerId: 'm2', mentorId: 'm1', start: day0, end: day0, cost: 2, status: 'Booked', rating: null, createdAt: day0 },
      { id: 'QB3', offerId: 'q3', slotId: 'c', learnerId: 'm2', mentorId: 'm1', start: day0, end: day0, cost: 2, status: 'Completed', rating: null, createdAt: day0 },
      { id: 'QB4', offerId: 'q4', slotId: 'd', learnerId: 'm2', mentorId: 'm1', start: day0, end: day0, cost: 2, status: 'Cancelled', rating: null, createdAt: day0 },
    ];
    const before = JSON.stringify(st);
    const quests = computeDailyQuests(st, 'm2');
    const unchanged = JSON.stringify(st) === before;
    const teachQ = quests.find((q) => q.id === 'teach-session')!;
    const ratingQ = quests.find((q) => q.id === 'earn-rating')!;
    const catQ = quests.find((q) => q.id === 'book-new-category')!;
    check(
      28,
      'Daily quests derive real progress, ignore cancelled, and never mutate state',
      unchanged &&
        teachQ.completed && teachQ.current === 1 && teachQ.progressPercent === 100 &&
        !ratingQ.completed && ratingQ.current === 0 && ratingQ.progressPercent === 0 &&
        !catQ.completed && catQ.current === 2 && catQ.target === 3 && catQ.progressPercent === 67,
      `teach=${teachQ.current}/${teachQ.target}, rating=${ratingQ.current}/${ratingQ.target}, cat=${catQ.current}/${catQ.target} (${catQ.progressPercent}%), immutable=${unchanged}`
    );
  }

  // 29. Quest completion at 3 categories & locked/unlocked badge states + tied rank check
  {
    const st = makeFreshState(now);
    const day0 = new Date(now).toISOString();
    st.offers = [
      { ...st.offers[0], id: 'b1', mentorId: 'm1', category: 'Programming', ratings: [5] }, // only 1 rating (<2, so Five-Star stays LOCKED)
      { ...st.offers[1], id: 'b2', mentorId: 'm2', category: 'Music', ratings: [5] },
      { ...st.offers[2], id: 'b3', mentorId: 'm3', category: 'Design', ratings: [4] },
    ];
    st.bookings = [
      { id: 'TB1', offerId: 'b1', slotId: 's1', learnerId: 'm3', mentorId: 'm1', start: day0, end: day0, cost: 2, status: 'Completed', rating: null, createdAt: day0 },
      { id: 'TB2', offerId: 'b2', slotId: 's2', learnerId: 'm3', mentorId: 'm2', start: day0, end: day0, cost: 2, status: 'Completed', rating: null, createdAt: day0 },
      { id: 'TB3', offerId: 'b3', slotId: 's3', learnerId: 'm3', mentorId: 'm1', start: day0, end: day0, cost: 2, status: 'Booked', rating: null, createdAt: day0 },
    ];
    st.ledger = [
      { id: 'TL1', memberId: 'm1', type: 'earning', amount: 2, date: day0, bookingId: 'TB1', description: '' },
      { id: 'TL2', memberId: 'm2', type: 'earning', amount: 2, date: day0, bookingId: 'TB2', description: '' },
    ];
    const board = computeLeagueBoard(st, 'mentors', now);
    const m1 = board.find((e) => e.memberId === 'm1')!;
    const m2 = board.find((e) => e.memberId === 'm2')!;
    const m3 = board.find((e) => e.memberId === 'm3')!;
    const m3CatQuest = computeDailyQuests(st, 'm3').find((q) => q.id === 'book-new-category')!;
    const m1First = m1.badges.find((b) => b.id === 'first-session')!.earned;
    const m1FiveStar = m1.badges.find((b) => b.id === 'five-star')!.earned;
    const m1Roll = m1.badges.find((b) => b.id === 'on-a-roll')!.earned;
    const m1Big = m1.badges.find((b) => b.id === 'big-earner')!.earned;
    check(
      29,
      'Quests complete at 3 categories, badges lock/unlock accurately, and ties share rank',
      m3CatQuest.completed &&
        m3CatQuest.current === 3 &&
        m1.rank === 1 &&
        m2.rank === 1 &&
        m3.rank === 3 &&
        m1First &&
        !m1FiveStar &&
        !m1Roll &&
        !m1Big,
      `m1Rank=${m1.rank}, m2Rank=${m2.rank}, m3Rank=${m3.rank}, catQuest=${m3CatQuest.current}/3, m1Earned=first:${m1First}`
    );
  }

  return results;
}
