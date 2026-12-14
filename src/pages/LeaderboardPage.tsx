import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Lock,
  Medal,
  Star,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  computeDailyQuests,
  computeLeagueBoard,
  type LeagueBadge,
  type LeagueBadgeId,
  type LeagueEntry,
  type LeagueLevelName,
  type LeagueMode,
  type LeagueQuest,
} from '../domain/leaderboard';
import { useSkillSwap } from '../store/useSkillSwapStore';

const LEVEL_RANK: Record<LeagueLevelName, number> = {
  Rookie: 0,
  Helper: 1,
  Pro: 2,
  Legend: 3,
};

const AVATAR_RING_COLORS = [
  { bg: 'bg-[var(--surface)]', ring: 'ring-[var(--neon)]' },
  { bg: 'bg-[var(--surface)]', ring: 'ring-[var(--cyan)]' },
  { bg: 'bg-[var(--surface)]', ring: 'ring-[var(--amber)]' },
  { bg: 'bg-[var(--surface)]', ring: 'ring-[var(--neon-hover)]' },
  { bg: 'bg-[var(--surface)]', ring: 'ring-[var(--text)]' },
] as const;

function getAvatarStyle(memberId: string, name: string) {
  const key = `${memberId}-${name}`;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return AVATAR_RING_COLORS[hash % AVATAR_RING_COLORS.length];
}

function getLevelTagClasses(level: LeagueLevelName): string {
  switch (level) {
    case 'Legend':
      return 'bg-[var(--neon)] text-[var(--ink-on-neon)] border border-[var(--neon-hover)]';
    case 'Pro':
      return 'bg-[var(--surface)] text-[var(--cyan)] border border-[var(--cyan)]/65';
    case 'Helper':
      return 'bg-[var(--surface)] text-[var(--neon)] border border-[var(--neon)]/55';
    default:
      return 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border-strong)]';
  }
}

function getBadgeIcon(id: LeagueBadgeId) {
  switch (id) {
    case 'first-session':
      return Award;
    case 'five-star':
      return Star;
    case 'on-a-roll':
      return Flame;
    case 'big-earner':
      return Trophy;
  }
}

function CrownSvg() {
  return (
    <svg
      viewBox="0 0 36 24"
      className="w-7 h-5 sm:w-9 sm:h-6 arcade-crown"
      aria-hidden="true"
    >
      <path
        d="M3 20 L6 6 L13 13 L18 3 L23 13 L30 6 L33 20 Z"
        fill="#F6C85F"
        stroke="#FDE49C"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="3" y="19" width="30" height="3.5" rx="1.5" fill="#B5781F" />
      <circle cx="18" cy="3.5" r="2.2" fill="#FEF2CA" />
    </svg>
  );
}

function CoinSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`${className} shrink-0`} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="#F6C85F" stroke="#FDE49C" strokeWidth="1.4" />
      <circle cx="10" cy="10" r="5.5" fill="none" stroke="#8F5A16" strokeWidth="1.1" strokeDasharray="2 1.5" />
      <text
        x="10"
        y="13"
        textAnchor="middle"
        fontSize="8"
        fontWeight="900"
        fontFamily="ui-monospace, monospace"
        fill="#182538"
      >
        C
      </text>
    </svg>
  );
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useCountUp(target: number, durationMs = 600): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setValue(Math.round(eased * target));
      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
}

function CountUpInt({ value }: { value: number }) {
  const animated = useCountUp(Math.round(value), 600);
  return <>{animated}</>;
}

function formatXpLabel(entry: LeagueEntry): string {
  if (entry.level.nextThreshold === null) {
    return `${entry.completedSessions} XP · Max level Legend`;
  }
  return `${entry.completedSessions} of ${entry.level.nextThreshold} XP to ${entry.level.nextName}`;
}

function renderStarsText(avgRating: number | null): string {
  if (avgRating === null || !Number.isFinite(avgRating)) return 'New';
  const rounded = Math.max(1, Math.min(5, Math.round(avgRating)));
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

const SPARKLE_CONFETTI = [
  { left: '10%', delay: '0s', bg: '#F6C85F' },
  { left: '24%', delay: '0.12s', bg: '#8CCEA6' },
  { left: '38%', delay: '0.06s', bg: '#F49370' },
  { left: '54%', delay: '0.18s', bg: '#F7F1E8' },
  { left: '68%', delay: '0.08s', bg: '#F6C85F' },
  { left: '82%', delay: '0.15s', bg: '#8CCEA6' },
  { left: '92%', delay: '0.04s', bg: '#F49370' },
];

interface ProgressFeedback {
  kind: 'level-up' | 'rank-up' | 'rank-down';
  text: string;
  detail: string;
}

function BadgeTile({
  badge,
  isOpen,
  alignEdge,
  onToggle,
  onClose,
}: {
  badge: LeagueBadge;
  isOpen: boolean;
  alignEdge: 'left' | 'right';
  onToggle: () => void;
  onClose: () => void;
}) {
  const Icon = badge.earned ? getBadgeIcon(badge.id) : Lock;
  const tooltipId = `badge-tip-${badge.id}`;

  return (
    <div
      className="relative flex flex-col items-center text-center"
      onMouseEnter={() => {
        if (!isOpen) onToggle();
      }}
      onMouseLeave={onClose}
    >
      <button
        type="button"
        aria-describedby={isOpen ? tooltipId : undefined}
        aria-expanded={isOpen}
        aria-label={`${badge.label}: ${badge.earned ? 'Unlocked' : 'Locked'}. ${badge.requirement}`}
        onClick={onToggle}
        onFocus={() => {
          if (!isOpen) onToggle();
        }}
        onBlur={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          }
        }}
        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-transform min-w-[44px] min-h-[44px] ${
          badge.earned ? 'arcade-badge-unlocked' : 'arcade-badge-locked'
        }`}
      >
        <Icon className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
      </button>

      <span className="mt-2 text-xs font-bold text-[var(--text)] leading-tight">
        {badge.label}
      </span>
      <span
        className={`text-[11px] font-semibold mt-0.5 ${
          badge.earned ? 'text-[var(--neon-soft)]' : 'text-[var(--muted)]'
        }`}
      >
        {badge.earned ? 'Unlocked' : 'Locked'}
      </span>

      {isOpen && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`absolute bottom-full mb-2 z-30 w-44 max-w-[82vw] rounded-lg bg-[var(--bg)] border border-[var(--neon)] px-3 py-2 text-xs text-[var(--text)] shadow-xl pointer-events-none ${
            alignEdge === 'left'
              ? 'left-0 sm:left-1/2 sm:-translate-x-1/2'
              : 'right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2'
          }`}
        >
          <p className="font-bold text-[var(--neon-soft)]">{badge.label}</p>
          <p className="mt-0.5 text-[var(--muted)]">
            {badge.earned ? `Earned · ${badge.requirement}` : `Requires: ${badge.requirement}`}
          </p>
        </div>
      )}
    </div>
  );
}

function PodiumPedestal({
  entry,
  slotOrder,
  isActing,
  mode,
}: {
  entry: LeagueEntry;
  slotOrder: 'first' | 'second' | 'third';
  isActing: boolean;
  mode: LeagueMode;
}) {
  const avatar = getAvatarStyle(entry.memberId, entry.name);
  const pedestalClass =
    slotOrder === 'first'
      ? 'arcade-pedestal-1 arcade-rise-1 min-h-[176px] sm:min-h-[214px]'
      : slotOrder === 'second'
      ? 'arcade-pedestal-2 arcade-rise-2 min-h-[148px] sm:min-h-[176px]'
      : 'arcade-pedestal-3 arcade-rise-3 min-h-[132px] sm:min-h-[158px]';

  const medalColor =
    entry.rank === 1
      ? 'text-[var(--amber)]'
      : entry.rank === 2
      ? 'text-[var(--cyan)]'
      : 'text-[var(--neon)]';

  const orderClass =
    slotOrder === 'first' ? 'order-2' : slotOrder === 'second' ? 'order-1' : 'order-3';

  return (
    <div className={`flex flex-col items-center ${orderClass} min-w-0`}>
      <div className="mb-1 flex items-center justify-center h-6">
        {slotOrder === 'first' && <CrownSvg />}
      </div>

      <div
        className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-[var(--text)] font-bold text-base sm:text-xl ring-3 ${avatar.bg} ${avatar.ring} mb-2 shrink-0`}
      >
        {entry.name.slice(0, 1).toUpperCase()}
      </div>

      <div className="text-center w-full px-0.5 mb-2 min-w-0">
        <div className="flex items-center justify-center gap-1 min-w-0">
          <span
            title={entry.name}
            className="text-xs sm:text-sm font-extrabold text-[var(--text)] truncate"
          >
            {entry.name}
          </span>
          {isActing && (
            <span className="hidden sm:inline-flex arcade-pixel bg-[var(--neon)] text-[var(--bg)] px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 arcade-you-glow">
              YOU
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center justify-center gap-1 flex-wrap">
          <span
            className={`arcade-pixel inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${getLevelTagClasses(entry.level.name)}`}
          >
            LV {entry.level.name}
          </span>
          {entry.activeStreak >= 2 && (
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--neon-soft)]">
              <Flame className="w-3 h-3 text-[var(--neon)]" aria-hidden="true" />
              {entry.activeStreak}
            </span>
          )}
        </div>
      </div>

      <div
        className={`w-full rounded-t-xl px-1.5 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-between text-center ${pedestalClass}`}
      >
        <div className="flex items-center gap-1">
          <Medal className={`w-4 h-4 sm:w-5 sm:h-5 ${medalColor}`} aria-hidden="true" />
          <span className={`arcade-pixel text-xs sm:text-sm font-black ${medalColor}`}>
            #{entry.rank}
          </span>
        </div>

        <div className="my-1">
          <div className="arcade-pixel text-xl sm:text-3xl font-black text-[var(--text)] leading-none">
            <CountUpInt value={entry.completedSessions} />
          </div>
          <div className="hidden sm:block text-[11px] font-medium text-[var(--muted)] mt-1">
            {mode === 'mentors' ? 'sessions taught' : 'sessions learned'}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[var(--amber)] tabular-nums">
          <CoinSvg className="w-3.5 h-3.5" />
          <span>+{entry.creditsEarned}</span>
        </div>
      </div>
    </div>
  );
}

function HighScoreRow({
  entry,
  isActing,
  isTooltipOpen,
  onOpenTooltip,
  onCloseTooltip,
}: {
  entry: LeagueEntry;
  isActing: boolean;
  isTooltipOpen: boolean;
  onOpenTooltip: () => void;
  onCloseTooltip: () => void;
}) {
  const avatar = getAvatarStyle(entry.memberId, entry.name);
  const tipId = `row-tip-${entry.memberId}`;
  const xpLabel = formatXpLabel(entry);
  const isMax = entry.level.nextThreshold === null;

  return (
    <li
      tabIndex={0}
      aria-describedby={isTooltipOpen ? tipId : undefined}
      onMouseEnter={onOpenTooltip}
      onMouseLeave={onCloseTooltip}
      onFocus={onOpenTooltip}
      onBlur={onCloseTooltip}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onCloseTooltip();
        }
      }}
      className={`relative rounded-xl p-3 sm:p-4 cursor-default ${
        isActing ? 'arcade-row arcade-row-you' : 'arcade-row'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 sm:w-[34%]">
          <span className="arcade-pixel text-sm sm:text-base font-black text-[var(--neon)] w-10 shrink-0">
            #{entry.rank}
          </span>
          <span
            aria-hidden="true"
            className={`w-9 h-9 rounded-full flex items-center justify-center text-[var(--text)] text-sm font-extrabold ring-2 shrink-0 ${avatar.bg} ${avatar.ring}`}
          >
            {entry.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                title={entry.name}
                className="font-bold text-sm sm:text-base text-[var(--text)] truncate"
              >
                {entry.name}
              </span>
              {isActing && (
                <span className="arcade-pixel bg-[var(--neon)] text-[var(--bg)] px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 arcade-you-glow">
                  YOU
                </span>
              )}
              {entry.activeStreak >= 2 && (
                <span
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--neon-soft)] shrink-0"
                  aria-label={`${entry.activeStreak} day streak`}
                >
                  <Flame className="w-3.5 h-3.5 text-[var(--neon)]" aria-hidden="true" />
                  {entry.activeStreak}
                </span>
              )}
            </div>
            <div className="mt-1">
              <span
                className={`arcade-pixel inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${getLevelTagClasses(entry.level.name)}`}
              >
                {entry.level.name}
              </span>
            </div>
          </div>
        </div>

        <div className="sm:flex-1 min-w-0">
          <div className="flex items-center justify-between text-[11px] font-semibold mb-1 gap-2">
            <span className="text-[var(--cyan)] truncate">{xpLabel}</span>
            <span className="text-[var(--muted)] tabular-nums shrink-0">
              {entry.completedSessions} XP
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`${entry.name} XP progress: ${xpLabel}`}
            aria-valuenow={isMax ? 10 : entry.completedSessions}
            aria-valuemin={0}
            aria-valuemax={entry.level.nextThreshold ?? 10}
            className="arcade-xp-track h-3 w-full rounded"
          >
            <div
              className={`h-full ${isMax ? 'arcade-xp-fill-max' : 'arcade-xp-fill'}`}
              style={{ width: `${entry.level.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:items-center sm:justify-end gap-2 sm:gap-5 text-center sm:text-right border-t sm:border-t-0 border-[var(--border)] pt-2.5 sm:pt-0 sm:w-[220px] shrink-0">
          <div>
            <div className="text-[11px] text-[var(--muted)] sm:sr-only">Sessions</div>
            <div className="arcade-pixel text-sm sm:text-base font-black text-[var(--text)]">
              <CountUpInt value={entry.completedSessions} />
            </div>
          </div>
          <div className="min-w-[68px]">
            <div className="text-[11px] text-[var(--muted)] sm:sr-only">Rating</div>
            <div className="text-xs sm:text-sm font-bold text-[var(--amber)] whitespace-nowrap">
              {entry.avgRating === null ? (
                <span className="text-[var(--muted)]">New</span>
              ) : (
                <span title={`${entry.avgRating.toFixed(1)} average rating`}>
                  <span aria-hidden="true">{renderStarsText(entry.avgRating)}</span>
                  <span className="sr-only">{entry.avgRating.toFixed(1)} out of 5 stars</span>
                </span>
              )}
            </div>
          </div>
          <div className="min-w-[54px]">
            <div className="text-[11px] text-[var(--muted)] sm:sr-only">Earned</div>
            <div className="inline-flex items-center gap-1 justify-center sm:justify-end text-xs sm:text-sm font-bold text-[var(--amber)] tabular-nums">
              <CoinSvg className="w-3.5 h-3.5" />
              <span>+{entry.creditsEarned}</span>
            </div>
          </div>
        </div>
      </div>

      {isTooltipOpen && (
        <div
          id={tipId}
          role="tooltip"
          className="hidden sm:flex items-center gap-4 absolute right-4 -top-11 z-30 rounded-lg bg-[var(--bg)] border border-[var(--neon)] px-3 py-1.5 text-xs text-[var(--text)] shadow-xl pointer-events-none whitespace-nowrap"
        >
          <span>
            <strong className="text-[var(--neon-soft)]">Completed:</strong> {entry.completedSessions}
          </span>
          <span>
            <strong className="text-[var(--neon-soft)]">Rating:</strong>{' '}
            {entry.avgRating === null ? 'New' : entry.avgRating.toFixed(1)}
          </span>
          <span>
            <strong className="text-[var(--neon-soft)]">Streak:</strong> {entry.activeStreak}d
          </span>
          <span>
            <strong className="text-[var(--neon-soft)]">Earned:</strong> +{entry.creditsEarned}
          </span>
        </div>
      )}
    </li>
  );
}

function QuestCard({ quest }: { quest: LeagueQuest }) {
  return (
    <article
      className={`rounded-xl p-4 flex flex-col gap-3 border ${
        quest.completed
          ? 'bg-[var(--surface)] border-[var(--neon)]'
          : 'bg-[var(--bg)] border-[var(--border)]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--text)] flex items-center gap-1.5">
            {quest.completed ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--neon)] shrink-0" aria-hidden="true" />
            ) : (
              <Star className="w-4 h-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate" title={quest.title}>
              {quest.title}
            </span>
          </h3>
          <p className="text-xs text-[var(--muted)] mt-1">{quest.description}</p>
        </div>

        <span
          className={`arcade-pixel px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${
            quest.completed
              ? 'bg-[var(--neon)] text-[var(--bg)] arcade-xp-pop'
              : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
          }`}
        >
          {quest.completed ? `${quest.xpLabel} ✓` : quest.xpLabel}
        </span>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
          <span className={quest.completed ? 'text-[var(--neon-soft)]' : 'text-[var(--text)]'}>
            {quest.completed ? 'Completed' : `${quest.current} of ${quest.target}`}
          </span>
          <span className="text-[var(--muted)] tabular-nums">{quest.progressPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${quest.title}: ${quest.current} of ${quest.target}`}
          aria-valuenow={quest.current}
          aria-valuemin={0}
          aria-valuemax={quest.target}
          className="arcade-xp-track h-2.5 w-full rounded"
        >
          <div
            className={`h-full ${quest.completed ? 'bg-[var(--neon)]' : 'arcade-xp-fill'}`}
            style={{ width: `${quest.progressPercent}%` }}
          />
        </div>
      </div>
    </article>
  );
}

export function LeaderboardPage() {
  const { state, actingMemberId, clockNow, navigate } = useSkillSwap();
  const [mode, setMode] = useState<LeagueMode>('mentors');
  const [openBadgeId, setOpenBadgeId] = useState<LeagueBadgeId | null>(null);
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ProgressFeedback | null>(null);
  const shownChangeKeysRef = useRef<Set<string>>(new Set());

  const board = useMemo(
    () => computeLeagueBoard(state, mode, clockNow),
    [state, mode, clockNow]
  );

  const quests = useMemo(
    () => computeDailyQuests(state, actingMemberId),
    [state, actingMemberId]
  );

  const actingEntry = board.find((e) => e.memberId === actingMemberId) ?? null;
  const hasAnyCompleted = board.some((e) => e.completedSessions > 0);
  const top3 = board.slice(0, 3);
  const restRows = board.slice(3);

  // Compare acting member's level/rank against sessionStorage to trigger one-time feedback banner
  useEffect(() => {
    if (!actingEntry) return;
    const storageKey = `skillswap_league_prev_${actingMemberId}_${mode}`;
    let prev: { level: LeagueLevelName; rank: number } | null = null;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed === 'object' &&
          'level' in parsed &&
          'rank' in parsed &&
          typeof (parsed as { level: unknown }).level === 'string' &&
          typeof (parsed as { rank: unknown }).rank === 'number' &&
          (parsed as { level: string }).level in LEVEL_RANK
        ) {
          prev = {
            level: (parsed as { level: LeagueLevelName }).level,
            rank: (parsed as { rank: number }).rank,
          };
        }
      }
    } catch {
      prev = null;
    }

    const changeSig = `${storageKey}:${prev?.level ?? 'none'}:${prev?.rank ?? 'none'}->${actingEntry.level.name}:${actingEntry.rank}`;
    if (prev && !shownChangeKeysRef.current.has(changeSig)) {
      if (LEVEL_RANK[actingEntry.level.name] > LEVEL_RANK[prev.level]) {
        shownChangeKeysRef.current.add(changeSig);
        setFeedback({
          kind: 'level-up',
          text: 'LEVEL UP!',
          detail: `${actingEntry.name} reached Level ${actingEntry.level.name} (${actingEntry.completedSessions} XP).`,
        });
      } else if (actingEntry.rank !== prev.rank) {
        const delta = prev.rank - actingEntry.rank;
        shownChangeKeysRef.current.add(changeSig);
        setFeedback({
          kind: delta > 0 ? 'rank-up' : 'rank-down',
          text: delta > 0 ? `▲ Rank +${delta}` : `▼ Rank ${delta}`,
          detail: `Now Rank #${actingEntry.rank} in ${mode === 'mentors' ? 'Top Mentors' : 'Top Learners'}.`,
        });
      }
    }

    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ level: actingEntry.level.name, rank: actingEntry.rank })
      );
    } catch {
      // Ignore sessionStorage errors
    }
  }, [actingEntry, actingMemberId, mode]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 6000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return (
    <div className="arcade-screen arcade-grid-overlay rounded-[24px] p-4 sm:p-6 lg:p-8 space-y-7 relative overflow-hidden">
      {/* Level-up / rank-change sparkle banner (live region, auto-dismisses after 6s) */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`relative overflow-hidden rounded-xl px-4 py-3 flex items-center justify-between gap-3 border-2 ${
            feedback.kind === 'level-up'
              ? 'bg-[var(--surface)] border-[var(--neon)] text-[var(--text)]'
              : feedback.kind === 'rank-up'
              ? 'bg-[var(--surface)] border-[var(--neon-soft)] text-[var(--text)]'
              : 'bg-[var(--surface)] border-[var(--neon-deep)] text-[var(--text)]'
          }`}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {SPARKLE_CONFETTI.map((piece, idx) => (
              <span
                key={idx}
                className="league-confetti-piece"
                style={{ left: piece.left, animationDelay: piece.delay, backgroundColor: piece.bg }}
              />
            ))}
          </div>
          <div className="relative flex flex-wrap items-center gap-2 min-w-0">
            <span className="arcade-pixel text-sm sm:text-base font-black text-[var(--neon)]">
              {feedback.text}
            </span>
            <span className="text-xs sm:text-sm font-medium">{feedback.detail}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss announcement"
            className="relative min-h-[44px] min-w-[44px] rounded-lg inline-flex items-center justify-center hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 1. Header Banner */}
      <header className="space-y-5 border-b border-[var(--border)] pb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-[var(--amber)] shrink-0" aria-hidden="true" />
              <h1 className="arcade-pixel text-2xl sm:text-4xl font-black text-[var(--text)] leading-tight">
                Mentor League
              </h1>
              <span className="arcade-pixel bg-[var(--neon)] text-[var(--ink-on-neon)] px-2.5 py-1 rounded text-[11px] font-black shrink-0">
                Season 1
              </span>
            </div>
            <p className="text-sm text-[var(--muted)] max-w-xl">
              Cosmetic arcade standings computed live from completed sessions, offer ratings, and earning ledger entries. Zero impact on credits or rules.
            </p>
          </div>

          {actingEntry && (
            <div className="arcade-panel rounded-xl px-4 py-3 flex flex-col gap-1 shrink-0 min-w-0 sm:min-w-[260px]">
              <div className="arcade-pixel text-[11px] font-black text-[var(--neon)]">
                YOU · Rank #{actingEntry.rank}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold text-base text-[var(--text)] truncate" title={actingEntry.name}>
                  {actingEntry.name}
                </span>
                <span
                  className={`arcade-pixel px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${getLevelTagClasses(actingEntry.level.name)}`}
                >
                  {actingEntry.level.name}
                </span>
              </div>
              <div className="text-xs font-semibold text-[var(--cyan)] tabular-nums">
                {actingEntry.completedSessions} XP · {actingEntry.completedSessions}{' '}
                {mode === 'mentors' ? 'taught' : 'learned'} ·{' '}
                <span className="text-[var(--amber)]">+{actingEntry.creditsEarned} cr earned</span>
              </div>
            </div>
          )}
        </div>

        <div
          role="group"
          aria-label="Leaderboard ranking mode"
          className="flex flex-wrap gap-2.5"
        >
          <button
            type="button"
            aria-pressed={mode === 'mentors'}
            onClick={() => setMode('mentors')}
            className={`arcade-pixel min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-lg text-xs sm:text-sm font-black transition-transform active:translate-y-0.5 whitespace-nowrap ${
              mode === 'mentors' ? 'arcade-btn-active' : 'arcade-btn-idle'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
            Top Mentors
          </button>
          <button
            type="button"
            aria-pressed={mode === 'learners'}
            onClick={() => setMode('learners')}
            className={`arcade-pixel min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-lg text-xs sm:text-sm font-black transition-transform active:translate-y-0.5 whitespace-nowrap ${
              mode === 'learners' ? 'arcade-btn-active' : 'arcade-btn-idle'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            Top Learners
          </button>
        </div>
      </header>

      {/* Screen-reader single source of truth for full 1..N standings */}
      {hasAnyCompleted && (
        <ol className="sr-only" aria-label={`Complete ${mode === 'mentors' ? 'mentor' : 'learner'} rankings`}>
          {board.map((entry) => (
            <li key={entry.memberId}>
              {`Rank ${entry.rank}, ${entry.name}, Level ${entry.level.name}, ${entry.completedSessions} ${
                entry.completedSessions === 1 ? 'session' : 'sessions'
              }, ${
                entry.avgRating === null ? 'New rating' : `${entry.avgRating.toFixed(1)} average rating`
              }, ${entry.creditsEarned} credits earned`}
              {entry.activeStreak >= 2 ? `, ${entry.activeStreak} day streak` : ''}
              {entry.memberId === actingMemberId ? ', You' : ''}
            </li>
          ))}
        </ol>
      )}

      {/* Empty State or Podium + High Scores */}
      {!hasAnyCompleted ? (
        <section
          aria-labelledby="insert-coin-heading"
          className="arcade-panel rounded-2xl px-5 py-10 sm:py-12 text-center space-y-4"
        >
          <div className="flex justify-center">
            <CoinSvg className="w-14 h-14" />
          </div>
          <h2
            id="insert-coin-heading"
            className="arcade-pixel text-xl sm:text-2xl font-black text-[var(--neon)]"
          >
            Insert Coin to Start
          </h2>
          <p className="text-sm sm:text-base text-[var(--muted)] max-w-md mx-auto">
            Teach your first session to enter the league
          </p>
          <button
            type="button"
            onClick={() => navigate('mentor')}
            className="arcade-pixel arcade-btn-active min-h-[44px] inline-flex items-center justify-center px-6 rounded-lg text-xs sm:text-sm font-black"
          >
            Go to Mentor Desk
          </button>
        </section>
      ) : (
        <>
          {/* 2. Podium (always 3 columns, decorative visually; sr-only <ol> above covers all ranks) */}
          <section aria-label="Top 3 podium" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="arcade-pixel text-sm sm:text-base font-black text-[var(--neon)]">
                Top 3 Podium
              </h2>
              <span className="text-xs text-[var(--muted)]">
                {mode === 'mentors' ? 'Mentor League' : 'Learner League'}
              </span>
            </div>

            <div
              aria-hidden="true"
              className={`grid gap-2 sm:gap-4 items-end pt-3 ${
                top3.length === 1
                  ? 'grid-cols-1 max-w-[200px] mx-auto'
                  : top3.length === 2
                  ? 'grid-cols-2 max-w-[420px] mx-auto'
                  : 'grid-cols-3'
              }`}
            >
              {top3[0] && (
                <PodiumPedestal
                  entry={top3[0]}
                  slotOrder="first"
                  isActing={top3[0].memberId === actingMemberId}
                  mode={mode}
                />
              )}
              {top3[1] && (
                <PodiumPedestal
                  entry={top3[1]}
                  slotOrder="second"
                  isActing={top3[1].memberId === actingMemberId}
                  mode={mode}
                />
              )}
              {top3[2] && (
                <PodiumPedestal
                  entry={top3[2]}
                  slotOrder="third"
                  isActing={top3[2].memberId === actingMemberId}
                  mode={mode}
                />
              )}
            </div>
          </section>

          {/* 3. Player List ("HIGH SCORES" — rows 4 and below) */}
          <section aria-labelledby="high-scores-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="high-scores-heading"
                className="arcade-pixel text-sm sm:text-base font-black text-[var(--text)]"
              >
                High Scores
              </h2>
              <span className="text-xs text-[var(--muted)]">
                {restRows.length > 0 ? 'Ranks 4 and below' : 'All active players shown on podium'}
              </span>
            </div>

            {restRows.length === 0 ? (
              <div className="arcade-panel rounded-xl px-4 py-6 text-center text-sm text-[var(--muted)]">
                Everyone is currently on the podium above.
              </div>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="hidden sm:flex items-center justify-between px-4 text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider"
                >
                  <span className="w-[34%]">Rank &amp; Player</span>
                  <span className="flex-1">XP Progress</span>
                  <span className="w-[220px] flex justify-end gap-5">
                    <span>Sessions</span>
                    <span className="min-w-[68px] text-right">Rating</span>
                    <span className="min-w-[54px] text-right">Coins</span>
                  </span>
                </div>

                <ol start={4} className="space-y-2.5">
                  {restRows.map((entry) => (
                    <HighScoreRow
                      key={entry.memberId}
                      entry={entry}
                      isActing={entry.memberId === actingMemberId}
                      isTooltipOpen={openRowId === entry.memberId}
                      onOpenTooltip={() => setOpenRowId(entry.memberId)}
                      onCloseTooltip={() =>
                        setOpenRowId((cur) => (cur === entry.memberId ? null : cur))
                      }
                    />
                  ))}
                </ol>
              </>
            )}
          </section>
        </>
      )}

      {/* 4. Quest Panel ("DAILY QUESTS" — cosmetic, derived from real bookings & ratings) */}
      <section aria-labelledby="quests-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="quests-heading"
            className="arcade-pixel text-sm sm:text-base font-black text-[var(--text)]"
          >
            Daily Quests
          </h2>
          <span className="text-xs text-[var(--muted)]">
            Cosmetic only · no credits awarded
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {quests.map((quest) => (
            <QuestCard key={quest.id} quest={quest} />
          ))}
        </div>
      </section>

      {/* 5. Badge Shelf (acting member's unlocked & locked badges) */}
      {actingEntry && (
        <section aria-labelledby="badges-heading" className="arcade-panel rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="badges-heading"
              className="arcade-pixel text-sm sm:text-base font-black text-[var(--neon-soft)]"
            >
              Badge Shelf
            </h2>
            <span className="text-xs text-[var(--muted)]">
              {actingEntry.name} ·{' '}
              {actingEntry.badges.filter((b) => b.earned).length} of {actingEntry.badges.length}{' '}
              unlocked (focus or tap a badge for details)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
            {actingEntry.badges.map((badge, idx) => (
              <BadgeTile
                key={badge.id}
                badge={badge}
                isOpen={openBadgeId === badge.id}
                alignEdge={idx % 2 === 0 ? 'left' : 'right'}
                onToggle={() =>
                  setOpenBadgeId((cur) => (cur === badge.id ? null : badge.id))
                }
                onClose={() =>
                  setOpenBadgeId((cur) => (cur === badge.id ? null : cur))
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
