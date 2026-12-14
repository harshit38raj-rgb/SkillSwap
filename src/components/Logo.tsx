interface LogoProps {
  variant?: 'full' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 'w-7 h-7', text: 'text-lg' },
  md: { icon: 'w-8 h-8 sm:w-9 sm:h-9', text: 'text-xl sm:text-2xl' },
  lg: { icon: 'w-12 h-12 sm:w-14 sm:h-14', text: 'text-3xl sm:text-4xl' },
} as const;

export function Logo({ variant = 'full', size = 'md', className = '' }: LogoProps) {
  const dims = SIZE_MAP[size];

  return (
    <span
      role="img"
      aria-label="Skill Swap logo"
      className={`logo-root inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className={`${dims.icon} shrink-0`}
      >
        {/* Outer coin ring */}
        <circle cx="32" cy="32" r="29.5" fill="#2B1420" stroke="#E03575" strokeWidth="2.4" />
        <circle
          cx="32"
          cy="32"
          r="20.5"
          fill="#3E1D2E"
          stroke="#F9A8C4"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          strokeOpacity="0.6"
        />

        {/* Rotating interlocking swap arrows around the coin */}
        <g className="logo-swap-arrows">
          {/* Upper swap arc (cream) + pink arrowhead */}
          <path
            d="M49.5 21C45.8 14.9 39.4 11 32 11C23.5 11 16.2 16 12.9 23.2"
            stroke="#FFF8FA"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M44.8 21.8L50.5 22L50.2 16.2"
            stroke="#F24C8C"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Lower swap arc (pink) + cream arrowhead */}
          <path
            d="M14.5 43C18.2 49.1 24.6 53 32 53C40.5 53 47.8 48 51.1 40.8"
            stroke="#F24C8C"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M19.2 42.2L13.5 42L13.8 47.8"
            stroke="#FFF8FA"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Crisp inner coin rim + two-tone S monogram */}
        <circle cx="32" cy="32" r="18" stroke="#F9A8C4" strokeWidth="1.6" strokeOpacity="0.7" />
        <path
          d="M38.2 25.2C37.4 22.8 35 21.5 32 21.5C28.4 21.5 25.8 23.4 25.8 26.2C25.8 29.1 28.5 30.5 32 31.8"
          stroke="#FFF8FA"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          d="M32 31.8C35.5 33.1 38.2 34.6 38.2 37.6C38.2 40.5 35.5 42.5 32 42.5C28.8 42.5 26.4 41.1 25.6 38.6"
          stroke="#F9A8C4"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        {/* Warm gold pivot dot */}
        <circle cx="32" cy="31.8" r="2.4" fill="#F59E0B" />
      </svg>

      {variant === 'full' && (
        <span className={`font-display ${dims.text} font-bold tracking-tight leading-none`}>
          <span className="text-[var(--text)]">Skill </span>
          <span className="text-[var(--neon)]">Swap</span>
        </span>
      )}
    </span>
  );
}
