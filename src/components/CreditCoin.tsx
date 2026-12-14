import { useId } from 'react';

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const rimId = `coin-rim-${uid}`;
  const faceId = `coin-face-${uid}`;

  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE49C" />
          <stop offset="50%" stopColor="#F6C85F" />
          <stop offset="100%" stopColor="#B5781F" />
        </linearGradient>
        <radialGradient id={faceId} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FEF2CA" />
          <stop offset="52%" stopColor="#F6C85F" />
          <stop offset="100%" stopColor="#D98C36" />
        </radialGradient>
      </defs>
      <circle cx="14" cy="14" r="12.5" fill={`url(#${rimId})`} stroke="#8F5A16" strokeWidth="1.25" />
      <circle cx="14" cy="14" r="9.25" fill={`url(#${faceId})`} stroke="#8F5A16" strokeWidth="0.9" />
      <path
        d="M7.8 9.8a7.4 7.4 0 0 1 9.6-2.9"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M14 8.75v10.5M11.3 11.9c0-1.2 1.2-2.05 2.7-2.05s2.7.85 2.7 2.05c0 2.3-5.4 1.75-5.4 4.1 0 1.2 1.2 2.05 2.7 2.05s2.7-.85 2.7-2.05"
        fill="none"
        stroke="#182538"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CreditPill({
  cost,
  size = 'md',
  label,
}: {
  cost: number;
  size?: 'sm' | 'md';
  label?: string;
}) {
  const padding = size === 'sm' ? 'pl-1.5 pr-2.5 py-1 text-xs gap-1.5' : 'pl-1.5 pr-3 py-1 text-sm gap-1.5';
  const coinSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <span
      className={`credit-pill inline-flex items-center rounded-full font-bold tabular-nums whitespace-nowrap shrink-0 leading-none ${padding}`}
      aria-label={label ?? `${cost} credit${cost === 1 ? '' : 's'}`}
    >
      <CoinIcon className={`${coinSize} shrink-0`} />
      <span>{cost}</span>
      <span className="text-[11px] font-semibold opacity-90" aria-hidden="true">cr</span>
      <span className="sr-only">credit{cost === 1 ? '' : 's'}</span>
    </span>
  );
}
