import { useEffect, useRef } from 'react';

const MAX_TILT_DEG = 12;

export function HeroTiltScene() {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  useEffect(() => {
    const stage = stageRef.current;
    const card = cardRef.current;
    if (!stage || !card) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const finePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

    if (reduceMotion || !finePointer) return;

    const applyTransform = () => {
      rafRef.current = null;
      const { rx, ry, gx, gy, active } = targetRef.current;
      card.style.transform = active
        ? `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
        : 'rotateX(0deg) rotateY(0deg)';
      card.style.setProperty('--glare-x', `${gx.toFixed(1)}%`);
      card.style.setProperty('--glare-y', `${gy.toFixed(1)}%`);
      card.style.setProperty('--glare-opacity', active ? '1' : '0');
      // Opposite-shifting neon shadow for physical depth
      const sx = active ? -ry * 1.6 : 0;
      const sy = active ? rx * 1.6 : 14;
      card.style.filter = `drop-shadow(${sx.toFixed(1)}px ${sy.toFixed(1)}px 28px rgba(57, 255, 20, 0.22))`;
    };

    const schedule = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(applyTransform);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      targetRef.current = {
        rx: (0.5 - py) * 2 * MAX_TILT_DEG,
        ry: (px - 0.5) * 2 * MAX_TILT_DEG,
        gx: px * 100,
        gy: py * 100,
        active: true,
      };
      card.classList.add('is-tilting');
      schedule();
    };

    const handlePointerLeave = () => {
      targetRef.current = { rx: 0, ry: 0, gx: 50, gy: 50, active: false };
      card.classList.remove('is-tilting');
      schedule();
    };

    stage.addEventListener('pointermove', handlePointerMove, { passive: true });
    stage.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="hero-tilt-perspective relative w-full max-w-[300px] sm:max-w-[330px] aspect-square mx-auto lg:mx-0 shrink-0 select-none"
    >
      <div
        ref={cardRef}
        className="hero-tilt-card w-full h-full flex items-center justify-center rounded-[28px]"
      >
        {/* Background depth layer (0px): neon green glow ring & orbit */}
        <svg
          viewBox="0 0 320 320"
          fill="none"
          className="hero-layer-bg absolute inset-0 w-full h-full"
          focusable="false"
        >
          <defs>
            <radialGradient id="hero-ring-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#39FF14" stopOpacity="0.24" />
              <stop offset="68%" stopColor="#1F8F0B" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0A0A0A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="160" cy="160" r="142" fill="url(#hero-ring-glow)" />
          <circle cx="160" cy="160" r="122" stroke="#1F8F0B" strokeWidth="2.5" strokeDasharray="8 6" />
          <circle cx="160" cy="160" r="102" fill="#111413" stroke="#39FF14" strokeWidth="2" strokeOpacity="0.7" />
        </svg>

        {/* Middle depth layer (40px): original flat-vector student holding laptop */}
        <svg
          viewBox="0 0 320 320"
          fill="none"
          className="hero-layer-mid absolute inset-0 w-full h-full"
          focusable="false"
        >
          {/* Shoulders / hoodie */}
          <path
            d="M94 252C94 212 122 186 160 186C198 186 226 212 226 252V258H94V252Z"
            fill="#171B19"
            stroke="#F2FFF0"
            strokeWidth="2.4"
          />
          {/* Hoodie drawstring & neon seam */}
          <path d="M144 190L138 214M176 190L182 214" stroke="#39FF14" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M132 222L160 236L188 222" stroke="#1F8F0B" strokeWidth="2" strokeLinecap="round" />

          {/* Neck */}
          <rect x="148" y="168" width="24" height="24" rx="10" fill="#F2FFF0" />

          {/* Head & headphones */}
          <path d="M126 138C126 116 141 102 160 102C179 102 194 116 194 138" stroke="#39FF14" strokeWidth="6" strokeLinecap="round" />
          <rect x="119" y="132" width="12" height="24" rx="6" fill="#39FF14" stroke="#0A0A0A" strokeWidth="2" />
          <rect x="189" y="132" width="12" height="24" rx="6" fill="#39FF14" stroke="#0A0A0A" strokeWidth="2" />

          {/* Face silhouette */}
          <circle cx="160" cy="140" r="30" fill="#F2FFF0" />
          {/* Hair cap */}
          <path
            d="M130 134C130 112 144 104 162 104C178 104 190 114 190 132C176 122 148 122 130 134Z"
            fill="#0A0A0A"
          />
          {/* Friendly glasses & smile */}
          <rect x="140" y="134" width="16" height="12" rx="4" stroke="#0A0A0A" strokeWidth="2.4" fill="none" />
          <rect x="164" y="134" width="16" height="12" rx="4" stroke="#0A0A0A" strokeWidth="2.4" fill="none" />
          <path d="M156 140H164" stroke="#0A0A0A" strokeWidth="2.2" />
          <path d="M151 154C156 159 164 159 169 154" stroke="#0A0A0A" strokeWidth="2.4" strokeLinecap="round" />

          {/* Laptop */}
          <rect x="108" y="206" width="104" height="62" rx="10" fill="#0A0A0A" stroke="#39FF14" strokeWidth="2.8" />
          <rect x="116" y="214" width="88" height="44" rx="6" fill="#111413" stroke="#232A26" strokeWidth="1.5" />
          {/* Glowing SkillSwap emblem on lid */}
          <circle cx="160" cy="236" r="11" fill="#171B19" stroke="#39FF14" strokeWidth="2" />
          <path d="M164 232C162 229.5 157.5 229.5 156 232.5C154.5 235.5 165 236.5 163.5 239.5C162 242.5 157.5 242.5 155.5 240" stroke="#39FF14" strokeWidth="2.2" strokeLinecap="round" />
          {/* Laptop base */}
          <path d="M92 268H228C228 275 221 278 212 278H108C99 278 92 275 92 268Z" fill="#171B19" stroke="#F2FFF0" strokeWidth="2" />
        </svg>

        {/* Foreground floating depth layer (80px): coin, speech bubble, star, book, code brackets */}
        <svg
          viewBox="0 0 320 320"
          fill="none"
          className="hero-layer-float absolute inset-0 w-full h-full"
          focusable="false"
        >
          {/* Floating coin (top-left) */}
          <g transform="translate(26, 48)">
            <circle cx="28" cy="28" r="24" fill="#111413" stroke="#FBBF24" strokeWidth="2.8" />
            <circle cx="28" cy="28" r="17" stroke="#FBBF24" strokeWidth="1.4" strokeDasharray="3 2.5" />
            <path d="M28 19V37M23 23.5C23 21.3 25.2 20 28 20C30.8 20 33 21.3 33 23.5C33 27 23 27 23 31C23 33.2 25.2 34.5 28 34.5C30.8 34.5 33 33.2 33 31" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
          </g>

          {/* Floating code brackets (top-right) */}
          <g transform="translate(226, 38)">
            <rect x="0" y="0" width="68" height="44" rx="12" fill="#0A0A0A" stroke="#39FF14" strokeWidth="2.4" />
            <path d="M22 14L13 22L22 30M46 14L55 22L46 30M37 12L31 32" stroke="#39FF14" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {/* Floating speech bubble (left-mid) */}
          <g transform="translate(14, 152)">
            <rect x="0" y="0" width="64" height="42" rx="12" fill="#171B19" stroke="#22D3EE" strokeWidth="2.2" />
            <path d="M44 42L52 52L34 42" fill="#171B19" stroke="#22D3EE" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M16 17H48M16 26H38" stroke="#F2FFF0" strokeWidth="2.6" strokeLinecap="round" />
          </g>

          {/* Floating book (right-mid) */}
          <g transform="translate(242, 162)">
            <rect x="0" y="0" width="54" height="44" rx="10" fill="#111413" stroke="#F2FFF0" strokeWidth="2.2" />
            <path d="M27 6V38" stroke="#39FF14" strokeWidth="2" />
            <path d="M8 14H20M8 22H18M34 14H46M34 22H44" stroke="#A8B5AB" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Floating star (top-center) */}
          <path
            d="M160 22L164.6 33.4L177 34.4L167.5 42.4L170.5 54.4L160 47.8L149.5 54.4L152.5 42.4L143 34.4L155.4 33.4L160 22Z"
            fill="#39FF14"
            stroke="#0A0A0A"
            strokeWidth="1.6"
          />

          {/* Tiny floating diamond */}
          <rect x="266" y="108" width="12" height="12" rx="2" transform="rotate(45 272 114)" fill="#22D3EE" />
          <circle cx="52" cy="236" r="6" fill="#39FF14" />
        </svg>

        {/* Moving glare layer */}
        <div className="hero-glare absolute inset-0 rounded-[28px]" />
      </div>
    </div>
  );
}
