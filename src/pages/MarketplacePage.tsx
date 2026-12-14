import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, FilterX, Search, Star, TrendingUp } from 'lucide-react';
import { EmptyStateIllustration } from '../components/EmptyStateIllustration';
import { Logo } from '../components/Logo';
import { HeroTiltScene } from '../components/HeroTiltScene';
import { SkillCard } from '../components/SkillCard';
import { SlotPickerModal } from '../components/SlotPickerModal';
import { filterAndSortOffers, getMentorLeaderboard, getRecommendedOffers } from '../domain/selectors';
import {
  CATEGORIES,
  LEVELS,
  ROLL_NUMBER_PLACEHOLDER,
  type Category,
  type Level,
  type Offer,
  type SortOption,
} from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';

interface DemoMemberCard {
  id: string;
  name: string;
  initial: string;
  role: string;
  credits: number;
  avatarClass: string;
}

const DEMO_MEMBER_CARDS: readonly DemoMemberCard[] = [
  { id: 'arjun', name: 'Arjun', initial: 'A', role: 'Guitar mentor', credits: 10, avatarClass: 'bg-[var(--surface)] border border-[var(--border)] text-[var(--neon)]' },
  { id: 'priya', name: 'Priya', initial: 'P', role: 'Web dev mentor', credits: 10, avatarClass: 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]' },
  { id: 'rohan', name: 'Rohan', initial: 'R', role: 'Math mentor', credits: 10, avatarClass: 'bg-[var(--surface)] border border-[var(--border)] text-[var(--neon-soft)]' },
  { id: 'sara', name: 'Sara', initial: 'S', role: 'Design mentor', credits: 10, avatarClass: 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]' },
  { id: 'meera', name: 'Meera', initial: 'M', role: 'Language mentor', credits: 10, avatarClass: 'bg-[var(--surface)] border border-[var(--border)] text-[var(--neon)]' },
];

const DEMO_MEMBER_STORAGE_KEY = 'currentMember';
const INITIAL_LIVE_CREDITS = 128;

export function MarketplacePage() {
  const { state, actingMemberId, clockNow, pushToast, setActingMember } = useSkillSwap();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [level, setLevel] = useState<Level | 'All'>('All');
  const [sort, setSort] = useState<SortOption>('rating-desc');
  const [activeOffer, setActiveOffer] = useState<Offer | null>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Live Credits Counter state (fake demo data)
  const [liveCredits, setLiveCredits] = useState<number>(INITIAL_LIVE_CREDITS);
  const [counterPulse, setCounterPulse] = useState(false);

  // "Pick a demo member" selection state persisted under localStorage["currentMember"]
  const [selectedDemoMemberId, setSelectedDemoMemberId] = useState<string | null>(() => {
    try {
      const saved = window.localStorage.getItem(DEMO_MEMBER_STORAGE_KEY);
      if (saved === 'aarav') {
        window.localStorage.setItem(DEMO_MEMBER_STORAGE_KEY, 'arjun');
        return 'arjun';
      }
      return saved;
    } catch {
      return null;
    }
  });
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(searchInput), 200);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setLiveCredits(INITIAL_LIVE_CREDITS);
      return;
    }

    let rafId = 0;
    let bumpTimeoutId: number | null = null;
    let glowTimeoutId: number | null = null;
    let cancelled = false;
    let currentValue = INITIAL_LIVE_CREDITS;

    const scheduleNextBump = () => {
      const delayMs = 6000 + Math.floor(Math.random() * 4001); // 6–10 seconds
      bumpTimeoutId = window.setTimeout(() => {
        if (cancelled) return;
        const delta = 1 + Math.floor(Math.random() * 3); // +1 to +3 credits
        currentValue += delta;
        setLiveCredits(currentValue);
        setCounterPulse(true);
        glowTimeoutId = window.setTimeout(() => setCounterPulse(false), 900);
        scheduleNextBump();
      }, delayMs);
    };

    const durationMs = 1500;
    const startTime = performance.now();
    setLiveCredits(0);

    const step = (now: number) => {
      if (cancelled) return;
      const progress = Math.min((now - startTime) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setLiveCredits(Math.round(eased * INITIAL_LIVE_CREDITS));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentValue = INITIAL_LIVE_CREDITS;
        setLiveCredits(INITIAL_LIVE_CREDITS);
        scheduleNextBump();
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (bumpTimeoutId !== null) window.clearTimeout(bumpTimeoutId);
      if (glowTimeoutId !== null) window.clearTimeout(glowTimeoutId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) window.clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleSelectDemoMember = (member: DemoMemberCard) => {
    try {
      window.localStorage.setItem(DEMO_MEMBER_STORAGE_KEY, member.id);
    } catch {
      // Ignore storage write errors
    }
    setSelectedDemoMemberId(member.id);
    const matchingMember = state.members.find(
      (m) => m.name.toLowerCase() === member.name.toLowerCase()
    );
    if (matchingMember) {
      setActingMember(matchingMember.id, true);
    }
    pushToast('success', `Switched to ${member.name}. Opening marketplace...`);

    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
    }
    redirectTimerRef.current = window.setTimeout(() => {
      // Scroll smoothly into the Marketplace catalog in this single-page app
      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 800);
  };

  const filteredOffers = useMemo(
    () => filterAndSortOffers(state, { search: debouncedSearch, category, level, sort }),
    [state, debouncedSearch, category, level, sort]
  );

  const displayedOffers = useMemo(
    () => filteredOffers.slice(0, 6),
    [filteredOffers]
  );

  const recommendations = useMemo(
    () => getRecommendedOffers(state, actingMemberId, clockNow, 3),
    [state, actingMemberId, clockNow]
  );

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const hasFilters =
    searchInput.trim().length > 0 || category !== 'All' || level !== 'All' || sort !== 'rating-desc';

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('All');
    setLevel('All');
    setSort('rating-desc');
    searchRef.current?.focus();
  };

  const handleExploreClick = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => searchRef.current?.focus(), 350);
  };

  return (
    <div className="space-y-12">
      <section
        aria-label="Welcome to Skill Swap"
        className="hero-canvas relative overflow-hidden rounded-[20px] border border-[var(--border)] px-6 py-9 sm:px-10 sm:py-12"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#F2845C]/16 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#F6C85F]/12 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-10">
          <div className="max-w-xl space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full bg-[var(--card)] text-[var(--text)] border border-[var(--border-strong)] px-4 py-1.5 text-sm font-bold tracking-tight">
                Roll No: {ROLL_NUMBER_PLACEHOLDER}
              </div>

              {/* Fake demo data: simulated live credits counter for display only */}
              <div
                aria-live="polite"
                className={`live-counter-badge inline-flex items-center gap-2 rounded-full bg-[var(--card)] text-[var(--text)] border border-[var(--neon)]/45 px-4 py-1.5 text-sm font-bold tabular-nums ${
                  counterPulse ? 'live-counter-pulse' : ''
                }`}
              >
                <span className="live-dot" aria-hidden="true" />
                <span>
                  Credits swapped today:{' '}
                  <span id="creditCounter" className="font-extrabold text-[var(--neon)]">
                    {liveCredits}
                  </span>
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <Logo variant="icon" size="lg" />
                <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.04] text-balance">
                  <span className="text-[var(--text)]">Skill</span>
                  <span className="text-[var(--neon)]">Swap</span>
                </h1>
              </div>
              <p className="text-lg sm:text-[22px] text-[var(--text)] font-semibold leading-snug max-w-xl text-balance">
                Teach one hour. Learn one hour. Keep every credit honest.
              </p>
            </div>
            <p className="text-base text-[var(--muted)] leading-relaxed max-w-xl">
              Trade 30- and 60-minute peer sessions across campus using time credits instead of money. Every booking, refund, and earning is tracked in an open ledger.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleExploreClick}
                className="btn-primary min-h-[48px] px-7 py-3 text-base cursor-pointer"
              >
                Explore Marketplace
              </button>
              <div className="text-sm text-[var(--muted)] font-medium">
                {state.offers.length} peer offers · {state.members.length} demo members · 1 credit = 1 session unit
              </div>
            </div>
          </div>

          {/* Hero 3D interactive tilt hover image */}
          <div className="flex items-center justify-center lg:justify-end shrink-0 w-full lg:w-[46%] max-w-[520px]">
            <HeroTiltScene />
          </div>
        </div>
      </section>

      {/* "Pick a demo member" clickable card row */}
      <section aria-labelledby="pick-demo-member-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="pick-demo-member-heading" className="font-display text-2xl font-extrabold text-[var(--text)]">
            Pick a demo member
          </h2>
          <p className="text-sm text-[var(--muted)]">
            No sign-in needed. Choose a member and start testing instantly.
          </p>
        </div>

        <div className="demo-member-row" role="group" aria-label="Demo member cards">
          {DEMO_MEMBER_CARDS.map((member) => {
            const isSelected = selectedDemoMemberId === member.id;
            return (
              <button
                key={member.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectDemoMember(member)}
                className={`demo-member-card relative flex flex-col items-center text-center gap-2 p-4 rounded-[18px] border-2 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--neon)] bg-[var(--surface)] shadow-[0_0_24px_rgba(246,200,95,0.22)]'
                    : 'border-[var(--border)] bg-[var(--card)] card-shadow'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-[var(--neon)] text-[var(--ink-on-neon)] px-2 py-0.5 text-[11px] font-bold">
                    Selected
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-display font-extrabold text-lg shrink-0 ${member.avatarClass}`}
                >
                  {member.initial}
                </span>
                <span className="font-display font-bold text-base text-[var(--text)]">
                  {member.name}
                </span>
                <span className="text-xs font-medium text-[var(--muted)]">
                  {member.role}
                </span>
                <span className="credit-pill inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold mt-0.5">
                  {member.credits} credits
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {recommendations && (
        <section aria-label="Recommended for you" className="space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[var(--neon)]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[var(--text)]">
              Because you booked {recommendations.reasonCategory}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.offers.map((offer) => (
              <SkillCard key={`rec-${offer.id}`} offer={offer} onViewSlots={(o) => setActiveOffer(o)} />
            ))}
          </div>
        </section>
      )}

      <section ref={catalogRef} aria-labelledby="marketplace-heading" className="space-y-6 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 id="marketplace-heading" className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
              Skill Marketplace
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Browse open sessions from fellow students. Pick a slot to hold it in escrow.
            </p>
          </div>
          <p aria-live="polite" className="text-sm font-semibold text-[var(--muted)] tabular-nums">
            Showing {displayedOffers.length} of {filteredOffers.length} offers (max 6)
          </p>
        </div>

        <div className="rounded-[20px] bg-[var(--card)] border border-[var(--border)] card-shadow p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4 space-y-1.5">
              <label htmlFor="mp-search" className="block text-xs font-semibold text-[var(--text)]">
                Search skill or mentor
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  ref={searchRef}
                  id="mp-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="e.g. Python or Arjun"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)] placeholder:text-[var(--muted)]"
                />
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="mp-category" className="block text-xs font-semibold text-[var(--text)]">Category</label>
              <select
                id="mp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category | 'All')}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="mp-level" className="block text-xs font-semibold text-[var(--text)]">Level</label>
              <select
                id="mp-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Level | 'All')}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                <option value="All">All levels</option>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1.5">
              <label htmlFor="mp-sort" className="block text-xs font-semibold text-[var(--text)]">Sort by</label>
              <select
                id="mp-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-sm bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] focus:border-[var(--neon)]"
              >
                <option value="rating-desc">Rating: high to low</option>
                <option value="cost-asc">Cost: low to high</option>
                <option value="cost-desc">Cost: high to low</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={!hasFilters}
                className="btn-secondary w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm whitespace-nowrap cursor-pointer"
              >
                <FilterX className="w-4 h-4" aria-hidden="true" />
                Clear filters
              </button>
            </div>
          </div>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="rounded-[18px] bg-[var(--card)] border border-[var(--border)] p-10 text-center space-y-4">
            <EmptyStateIllustration variant="marketplace" />
            <div className="space-y-1.5">
              <p className="font-display text-lg font-bold text-[var(--text)]">No offers match your filters.</p>
              <p className="text-sm text-[var(--muted)]">Try broadening your search text or resetting the category and level filters.</p>
            </div>
            <button type="button" onClick={handleClearFilters} className="btn-primary min-h-[44px] px-5 py-2 text-sm cursor-pointer">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedOffers.map((offer) => (
              <SkillCard key={offer.id} offer={offer} onViewSlots={(o) => setActiveOffer(o)} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="leaderboard-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[var(--neon)]" aria-hidden="true" />
          <h2 id="leaderboard-heading" className="font-display text-xl font-bold text-[var(--text)]">
            Mentor Leaderboard
          </h2>
        </div>
        <div className="rounded-[20px] bg-[var(--card)] border border-[var(--border)] card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--muted)]">
                  <th scope="col" className="py-3 px-4">Rank</th>
                  <th scope="col" className="py-3 px-4">Mentor</th>
                  <th scope="col" className="py-3 px-4 text-right">Completed</th>
                  <th scope="col" className="py-3 px-4 text-right">Avg rating</th>
                  <th scope="col" className="py-3 px-4 text-right">Credits earned</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, idx) => (
                  <tr key={row.memberId} className="ledger-row border-b border-[var(--border)] last:border-b-0">
                    <td className="py-3 px-4 font-mono font-bold text-[var(--muted)] tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-[var(--text)]">{row.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--text)]">{row.completedSessions}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-[var(--text)]">
                      {row.averageRating === null ? (
                        'New'
                      ) : (
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Star className="w-3.5 h-3.5 fill-[var(--amber)] text-[var(--amber)]" aria-hidden="true" />
                          {row.averageRating.toFixed(1)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[var(--neon)]">+{row.totalEarned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <SlotPickerModal offer={activeOffer} onClose={() => setActiveOffer(null)} />
    </div>
  );
}
