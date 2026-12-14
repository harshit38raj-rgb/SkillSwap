type EmptyVariant = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export function EmptyStateIllustration({ variant }: { variant: EmptyVariant }) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      className="w-28 h-[84px] mx-auto"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="10" y="14" width="100" height="62" rx="16" fill="#233751" stroke="#3B5576" strokeWidth="2" />
      <circle cx="60" cy="45" r="22" fill="#2A415E" stroke="#B5781F" strokeWidth="2" strokeDasharray="4 3" />

      {variant === 'marketplace' && (
        <>
          <circle cx="57" cy="42" r="10" stroke="#F6C85F" strokeWidth="2.8" />
          <path d="M64 49L72 57" stroke="#F7F1E8" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {variant === 'wallet' && (
        <>
          <circle cx="60" cy="45" r="11" fill="#182538" stroke="#F49370" strokeWidth="2.5" />
          <path d="M60 39V51M55 45H65" stroke="#F6C85F" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {variant === 'sessions' && (
        <>
          <rect x="47" y="34" width="26" height="24" rx="5" stroke="#F6C85F" strokeWidth="2.4" />
          <path d="M47 41H73M54 31V36M66 31V36" stroke="#F7F1E8" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="60" cy="49" r="3" fill="#8CCEA6" />
        </>
      )}

      {variant === 'mentor' && (
        <>
          <path d="M50 53L65 38L70 43L55 58H50V53Z" stroke="#F6C85F" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M62 35L68 31L73 36L69 42" stroke="#F7F1E8" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
