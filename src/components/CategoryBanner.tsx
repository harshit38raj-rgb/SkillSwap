import { useId } from 'react';
import { type Category } from '../domain/types';

const BANNER_TINTS: Record<Category, string> = {
  Programming: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
  Languages: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
  Music: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
  Design: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
  Academics: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
  Fitness: 'from-[#FFF0F4] via-[#FFE4EE] to-[#FFD6E8]',
};

function CategoryArtwork({ category }: { category: Category }) {
  const gradId = `cb-${category.toLowerCase()}-${useId().replace(/:/g, '')}`;
  switch (category) {
    case 'Programming':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="68%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#F6C85F" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F6C85F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Subtle circuit grid */}
          <path d="M0 118H320M40 0V150M280 0V150" stroke="#3B5576" strokeWidth="1" />
          {/* Terminal window */}
          <rect x="74" y="24" width="172" height="102" rx="14" fill="#1B2C42" stroke="#B5781F" strokeWidth="2" />
          <path d="M74 48H246" stroke="#3B5576" strokeWidth="1.5" />
          <circle cx="92" cy="36" r="4" fill="#FF8A94" fillOpacity="0.9" />
          <circle cx="106" cy="36" r="4" fill="#F49370" fillOpacity="0.9" />
          <circle cx="120" cy="36" r="4" fill="#8CCEA6" />
          {/* Code brackets & lines */}
          <path d="M126 68L108 86L126 104" stroke="#F6C85F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M194 68L212 86L194 104" stroke="#F6C85F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M168 62L152 110" stroke="#F7F1E8" strokeWidth="4.5" strokeLinecap="round" />
          {/* Floating node accent */}
          <rect x="262" y="34" width="28" height="28" rx="8" fill="#2A415E" stroke="#8CCEA6" strokeWidth="1.8" />
          <circle cx="276" cy="48" r="5" fill="#8CCEA6" />
          <circle cx="44" cy="96" r="14" fill="#2A415E" stroke="#F49370" strokeWidth="1.8" strokeDasharray="3 3" />
          <circle cx="44" cy="96" r="4" fill="#F49370" />
        </svg>
      );
    case 'Languages':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="35%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#8CCEA6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#8CCEA6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Stylized globe rings */}
          <circle cx="160" cy="75" r="52" fill="#1B2C42" stroke="#3B5576" strokeWidth="2" />
          <ellipse cx="160" cy="75" rx="26" ry="52" stroke="#59789F" strokeWidth="1.8" />
          <path d="M108 75H212M118 50H202M118 100H202" stroke="#3B5576" strokeWidth="1.6" />
          {/* Back speech bubble */}
          <rect x="176" y="30" width="96" height="54" rx="14" fill="#2A415E" stroke="#8CCEA6" strokeWidth="2" />
          <path d="M200 84L192 98L216 84" fill="#2A415E" stroke="#8CCEA6" strokeWidth="2" strokeLinejoin="round" />
          <text x="224" y="65" textAnchor="middle" fill="#8CCEA6" fontSize="22" fontWeight="700" fontFamily="sans-serif">あ</text>
          {/* Front speech bubble */}
          <rect x="48" y="62" width="104" height="54" rx="14" fill="#233751" stroke="#F6C85F" strokeWidth="2.2" />
          <path d="M128 116L138 130L114 116" fill="#233751" stroke="#F6C85F" strokeWidth="2.2" strokeLinejoin="round" />
          <text x="100" y="96" textAnchor="middle" fill="#F7F1E8" fontSize="19" fontWeight="700" fontFamily="sans-serif">Hola</text>
        </svg>
      );
    case 'Music':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="55%" cy="50%" r="58%">
              <stop offset="0%" stopColor="#F2845C" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F2845C" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Vinyl record */}
          <circle cx="222" cy="76" r="46" fill="#182538" stroke="#3B5576" strokeWidth="2" />
          <circle cx="222" cy="76" r="34" stroke="#B5781F" strokeWidth="1.5" strokeDasharray="6 4" />
          <circle cx="222" cy="76" r="16" fill="#F6C85F" />
          <circle cx="222" cy="76" r="5" fill="#182538" />
          {/* Waveform bars */}
          <rect x="44" y="62" width="8" height="28" rx="4" fill="#3B5576" />
          <rect x="60" y="48" width="8" height="56" rx="4" fill="#B5781F" />
          <rect x="76" y="34" width="8" height="84" rx="4" fill="#F6C85F" />
          <rect x="92" y="54" width="8" height="44" rx="4" fill="#F7F1E8" />
          <rect x="108" y="42" width="8" height="68" rx="4" fill="#F49370" />
          <rect x="124" y="60" width="8" height="32" rx="4" fill="#8CCEA6" />
          <rect x="140" y="68" width="8" height="16" rx="4" fill="#3B5576" />
          {/* Floating note */}
          <path d="M168 96V42L198 34V86" stroke="#F49370" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="160" cy="96" r="8" fill="#F49370" />
          <circle cx="190" cy="86" r="8" fill="#F49370" />
        </svg>
      );
    case 'Design':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#F6C85F" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#F6C85F" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Grid artboard */}
          <rect x="64" y="24" width="192" height="104" rx="12" fill="#1B2C42" stroke="#3B5576" strokeWidth="2" />
          <path d="M128 24V128M192 24V128M64 76H256" stroke="#3B5576" strokeWidth="1.2" strokeDasharray="4 4" />
          {/* Overlapping geometric forms */}
          <circle cx="122" cy="76" r="30" fill="#2A415E" stroke="#F6C85F" strokeWidth="2.4" />
          <rect x="136" y="42" width="64" height="64" rx="10" fill="#182538" fillOpacity="0.78" stroke="#F7F1E8" strokeWidth="2" />
          <path d="M188 106L218 46L238 106H188Z" fill="#F49370" fillOpacity="0.28" stroke="#F49370" strokeWidth="2" strokeLinejoin="round" />
          {/* Bezier handle & anchor dots */}
          <path d="M90 108C124 38 196 38 232 106" stroke="#8CCEA6" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="90" cy="108" r="5" fill="#182538" stroke="#8CCEA6" strokeWidth="2" />
          <circle cx="232" cy="106" r="5" fill="#182538" stroke="#8CCEA6" strokeWidth="2" />
          <rect x="155" y="37" width="8" height="8" fill="#F6C85F" />
        </svg>
      );
    case 'Academics':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="48%" cy="48%" r="58%">
              <stop offset="0%" stopColor="#8CCEA6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#8CCEA6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Open book */}
          <path d="M74 42C108 42 138 48 160 62V122C138 108 108 102 74 102V42Z" fill="#1B2C42" stroke="#F6C85F" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M246 42C212 42 182 48 160 62V122C182 108 212 102 246 102V42Z" fill="#2A415E" stroke="#F7F1E8" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Text lines */}
          <path d="M92 64H138M92 78H132M92 92H122" stroke="#F49370" strokeWidth="3" strokeLinecap="round" />
          <path d="M182 64H228M182 78H222M182 92H212" stroke="#8CCEA6" strokeWidth="3" strokeLinecap="round" />
          {/* Spark & vector axis above */}
          <path d="M160 18V40M149 29H171" stroke="#F6C85F" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="272" cy="44" r="14" fill="#233751" stroke="#F49370" strokeWidth="1.8" />
          <text x="272" y="49" textAnchor="middle" fill="#F49370" fontSize="13" fontWeight="700" fontFamily="monospace">Σ</text>
          <circle cx="48" cy="48" r="14" fill="#233751" stroke="#8CCEA6" strokeWidth="1.8" />
          <text x="48" y="53" textAnchor="middle" fill="#8CCEA6" fontSize="13" fontWeight="700" fontFamily="monospace">π</text>
        </svg>
      );
    case 'Fitness':
      return (
        <svg viewBox="0 0 320 150" fill="none" className="offer-banner-svg w-full h-full" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="58%">
              <stop offset="0%" stopColor="#8CCEA6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#8CCEA6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="150" fill={`url(#${gradId})`} />
          {/* Pulse line across */}
          <path d="M12 78H78L94 52L112 104L128 66L142 78H308" stroke="#F49370" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Dumbbell silhouette */}
          <rect x="86" y="48" width="18" height="54" rx="6" fill="#2A415E" stroke="#F6C85F" strokeWidth="2.4" />
          <rect x="64" y="58" width="16" height="34" rx="5" fill="#1B2C42" stroke="#F7F1E8" strokeWidth="2" />
          <rect x="216" y="48" width="18" height="54" rx="6" fill="#2A415E" stroke="#F6C85F" strokeWidth="2.4" />
          <rect x="240" y="58" width="16" height="34" rx="5" fill="#1B2C42" stroke="#F7F1E8" strokeWidth="2" />
          <rect x="104" y="69" width="112" height="12" rx="6" fill="#F6C85F" />
          {/* Energy rings */}
          <circle cx="160" cy="75" r="54" stroke="#3B5576" strokeWidth="1.5" strokeDasharray="5 5" />
          <circle cx="272" cy="34" r="6" fill="#F49370" />
          <circle cx="48" cy="112" r="5" fill="#8CCEA6" />
        </svg>
      );
  }
}

export function CategoryBanner({
  category,
  fullyBooked = false,
  isOwnOffer = false,
}: {
  category: Category;
  fullyBooked?: boolean;
  isOwnOffer?: boolean;
}) {
  return (
    <div
      className={`relative aspect-[16/7.5] w-full overflow-hidden border-b border-[var(--border)] bg-gradient-to-br ${BANNER_TINTS[category]}`}
    >
      <div className={`w-full h-full ${fullyBooked ? 'opacity-45 saturate-0' : ''}`}>
        <CategoryArtwork category={category} />
      </div>

      {/* Category chip positioned over banner */}
      <span className="micro-chip absolute top-3 left-3 inline-flex items-center rounded-full bg-white/95 backdrop-blur-sm border border-[var(--border-strong)] px-3 py-1 text-xs font-semibold text-[#1F1118]">
        {category}
      </span>

      {/* Optional status chips */}
      {fullyBooked ? (
        <span className="absolute top-3 right-3 inline-flex items-center rounded-full bg-white/95 border border-[var(--red)] px-3 py-1 text-xs font-bold text-[var(--red)]">
          Fully Booked
        </span>
      ) : isOwnOffer ? (
        <span className="absolute top-3 right-3 inline-flex items-center rounded-full bg-white/95 border border-[var(--cyan)] px-3 py-1 text-xs font-bold text-[var(--cyan)]">
          Your offer
        </span>
      ) : null}
    </div>
  );
}
