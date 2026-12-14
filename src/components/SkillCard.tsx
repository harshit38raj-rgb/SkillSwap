import { Calendar, Clock, Star } from 'lucide-react';
import { formatRating, getMemberName, getOpenSlotsCount } from '../domain/selectors';
import { type Offer } from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';
import { CategoryBanner } from './CategoryBanner';
import { CreditPill } from './CreditCoin';

const AVATAR_TONES = [
  'bg-[#1D3048] text-[var(--neon)] border-[var(--neon)]/45',
  'bg-[#1B3342] text-[var(--cyan)] border-[var(--cyan)]/45',
  'bg-[#2F2D3A] text-[var(--amber)] border-[var(--amber)]/45',
  'bg-[#233751] text-[var(--text)] border-[var(--border-strong)]',
] as const;

function getAvatarTone(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function SkillCard({ offer, onViewSlots }: { offer: Offer; onViewSlots: (offer: Offer) => void }) {
  const { state, actingMemberId, clockNow } = useSkillSwap();
  const mentorName = getMemberName(state, offer.mentorId);
  const mentorInitial = mentorName.slice(0, 1).toUpperCase();
  const openSlots = getOpenSlotsCount(offer, clockNow);
  const ratingText = formatRating(offer.ratings);
  const isOwnOffer = offer.mentorId === actingMemberId;
  const isFullyBooked = openSlots === 0;
  const disabledCard = isFullyBooked;

  return (
    <article
      className={`flex flex-col rounded-[18px] overflow-hidden bg-[var(--card)] border border-[var(--border)] card-shadow ${
        disabledCard ? 'offer-card-muted' : 'interactive-card'
      }`}
    >
      <CategoryBanner
        category={offer.category}
        fullyBooked={isFullyBooked}
        isOwnOffer={isOwnOffer}
      />

      <div className="p-5 flex-1 flex flex-col gap-4">
        {/* Title + Mentor row */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold leading-snug text-[var(--text)]">
            {offer.title}
          </h3>
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className={`w-8 h-8 rounded-full border flex items-center justify-center font-display text-xs font-bold shrink-0 ${getAvatarTone(mentorName)}`}
            >
              {mentorInitial}
            </span>
            <span className="text-sm font-medium text-[var(--text)] truncate">
              {mentorName}
            </span>
          </div>
        </div>

        {/* Meta row: level badge + duration */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="micro-chip inline-flex items-center rounded-lg bg-[var(--surface)] border border-[var(--border-strong)] px-2.5 py-1 text-[var(--muted)]">
            {offer.level}
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--muted)] tabular-nums">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {offer.durationMin} min
          </span>
        </div>

        {/* Footer row: coin pill left, rating middle, open slots right */}
        <div className="mt-auto pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
          <CreditPill cost={offer.cost} size="sm" />

          <span className="inline-flex items-center gap-1 tabular-nums text-[var(--text)] font-semibold">
            <Star
              className={`w-3.5 h-3.5 ${
                offer.ratings.length > 0 ? 'fill-[var(--amber)] text-[var(--amber)]' : 'text-[var(--muted)]'
              }`}
              aria-hidden="true"
            />
            <span>{ratingText}</span>
            {offer.ratings.length > 0 && (
              <span className="text-[var(--muted)] font-normal">({offer.ratings.length})</span>
            )}
          </span>

          {isFullyBooked ? (
            <span className="font-semibold text-[var(--red)] whitespace-nowrap">
              0 open
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--neon)] tabular-nums whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              {openSlots} open
            </span>
          )}
        </div>

        {/* Full-width action button */}
        <div className="pt-0.5">
          {isOwnOffer ? (
            <button
              type="button"
              disabled
              className="btn-primary w-full min-h-[44px] px-4 py-2.5 text-sm"
            >
              Your offer
            </button>
          ) : isFullyBooked ? (
            <button
              type="button"
              disabled
              className="btn-primary w-full min-h-[44px] px-4 py-2.5 text-sm"
            >
              Fully Booked
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onViewSlots(offer)}
              className="btn-primary w-full min-h-[44px] px-4 py-2.5 text-sm cursor-pointer"
            >
              View slots
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
