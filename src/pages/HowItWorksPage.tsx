import { useId, useState, type ReactNode } from 'react';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { type RouteKey } from '../domain/types';
import { useSkillSwap } from '../store/useSkillSwapStore';

function DiagramCard({
  heading,
  caption,
  steps,
  tryRoute,
  tryLabel,
  extraControl,
  children,
}: {
  heading: string;
  caption: string;
  steps: string[];
  tryRoute: RouteKey;
  tryLabel: string;
  extraControl?: ReactNode;
  children: (ids: { titleId: string; descId: string }) => ReactNode;
}) {
  const headingId = useId();
  const titleId = useId();
  const descId = useId();
  const { navigate } = useSkillSwap();

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-[22px] bg-[var(--card)] border border-[var(--border)] card-shadow p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2
            id={headingId}
            className="font-display text-lg sm:text-xl font-extrabold text-[var(--text)]"
          >
            {heading}
          </h2>
          <p className="text-sm text-[var(--muted)] max-w-2xl">
            {caption}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {extraControl}
          <a
            href={`#${tryRoute}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(tryRoute);
            }}
            className="btn-secondary min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap"
          >
            <span>{tryLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-3 sm:p-4 overflow-hidden">
        {children({ titleId, descId })}
      </div>

      <ol className="sr-only">
        {steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

/* a) Session Lifecycle (with interactive "Next step" cycler + hover/focus highlight) */
function LifecycleDiagram({
  titleId,
  descId,
  activeStage,
  onSelectStage,
}: {
  titleId: string;
  descId: string;
  activeStage: number;
  onSelectStage: (stage: number) => void;
}) {
  const isBooked = activeStage === 0;
  const isCompleted = activeStage === 1;
  const isCancelled = activeStage === 2;
  const markerId = useId().replace(/:/g, '');

  const arrowCompleteColor = isBooked || isCompleted ? '#F6C85F' : '#59789F';
  const arrowCancelColor = isBooked || isCancelled ? '#F49370' : '#59789F';

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox="0 0 640 245"
      className="w-full h-auto max-w-full block"
    >
      <title id={titleId}>Session lifecycle state diagram</title>
      <desc id={descId}>
        Booked transitions to Completed when the mentor marks complete after start time, or to Cancelled when the learner cancels. Both Completed and Cancelled are final states.
      </desc>
      <defs>
        <marker id={`${markerId}-g`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#F6C85F" />
        </marker>
        <marker id={`${markerId}-r`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#F49370" />
        </marker>
        <marker id={`${markerId}-m`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#59789F" />
        </marker>
      </defs>

      {/* Arrows */}
      <path
        d="M210 105 C270 105, 290 62, 375 62"
        fill="none"
        stroke={arrowCompleteColor}
        strokeWidth={isBooked || isCompleted ? 3.5 : 2}
        markerEnd={`url(#${markerId}-${isBooked || isCompleted ? 'g' : 'm'})`}
      />
      <text x="292" y="34" textAnchor="middle" fill="#FDE49C" fontSize="11.5" fontWeight="700">
        Mentor marks complete
      </text>
      <text x="292" y="49" textAnchor="middle" fill="#B9C7D8" fontSize="10.5">
        (after start time)
      </text>

      <path
        d="M210 140 C270 140, 290 183, 375 183"
        fill="none"
        stroke={arrowCancelColor}
        strokeWidth={isBooked || isCancelled ? 3.5 : 2}
        markerEnd={`url(#${markerId}-${isBooked || isCancelled ? 'r' : 'm'})`}
      />
      <text x="292" y="210" textAnchor="middle" fill="#F49370" fontSize="11.5" fontWeight="700">
        Learner cancels
      </text>
      <text x="292" y="225" textAnchor="middle" fill="#B9C7D8" fontSize="10.5">
        (2h refund rule applies)
      </text>

      {/* Booked node */}
      <g
        className="diagram-node"
        tabIndex={0}
        onMouseEnter={() => onSelectStage(0)}
        onFocus={() => onSelectStage(0)}
      >
        <rect
          x="26"
          y="82"
          width="184"
          height="80"
          rx="18"
          fill="#2A415E"
          stroke={isBooked ? '#8CCEA6' : '#3B5576'}
          strokeWidth={isBooked ? 4 : 2}
        />
        <circle cx="52" cy="111" r="11" fill="#8CCEA6" />
        <text x="52" y="115" textAnchor="middle" fill="#182538" fontSize="11" fontWeight="800">1</text>
        <text x="72" y="116" fill="#F7F1E8" fontSize="16" fontWeight="800">Booked</text>
        <text x="42" y="142" fill="#B9C7D8" fontSize="11.5" fontWeight="600">Credits held in escrow</text>
      </g>

      {/* Completed final node */}
      <g
        className="diagram-node"
        tabIndex={0}
        onMouseEnter={() => onSelectStage(1)}
        onFocus={() => onSelectStage(1)}
      >
        <rect
          x="382"
          y="22"
          width="232"
          height="80"
          rx="18"
          fill="#2A415E"
          stroke={isCompleted ? '#F6C85F' : '#B5781F'}
          strokeWidth={isCompleted ? 4 : 2}
        />
        <rect x="389" y="29" width="218" height="66" rx="13" fill="none" stroke="#B5781F" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="406" y="57" fill="#F6C85F" fontSize="15.5" fontWeight="800">✓ Completed</text>
        <text x="406" y="79" fill="#F7F1E8" fontSize="11.5" fontWeight="600">Final state · Mentor +cost</text>
      </g>

      {/* Cancelled final node */}
      <g
        className="diagram-node"
        tabIndex={0}
        onMouseEnter={() => onSelectStage(2)}
        onFocus={() => onSelectStage(2)}
      >
        <rect
          x="382"
          y="143"
          width="232"
          height="80"
          rx="18"
          fill="#2A415E"
          stroke={isCancelled ? '#FF8A94' : '#59789F'}
          strokeWidth={isCancelled ? 4 : 2}
        />
        <rect x="389" y="150" width="218" height="66" rx="13" fill="none" stroke="#59789F" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x="406" y="178" fill="#FF8A94" fontSize="15.5" fontWeight="800">✕ Cancelled</text>
        <text x="406" y="200" fill="#B9C7D8" fontSize="11.5" fontWeight="600">Final state · Slot reopens</text>
      </g>
    </svg>
  );
}

/* b) Credit Flow */
function CreditFlowDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  const [focus, setFocus] = useState<'none' | 'book' | 'complete' | 'cancel'>('none');
  const markerId = useId().replace(/:/g, '');
  return (
    <>
      <svg
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        viewBox="0 0 640 245"
        className="w-full h-auto max-w-full hidden sm:block"
      >
        <title id={titleId}>Credit escrow flow diagram</title>
        <desc id={descId}>
          Learner wallet pays minus cost into escrow on booking. Completing pays plus cost to mentor. Cancelling refunds the learner with the 2-hour split.
        </desc>
        <defs>
          <marker id={`${markerId}-i`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L10 5 L0 9 z" fill="#B9C7D8" />
          </marker>
          <marker id={`${markerId}-g`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L10 5 L0 9 z" fill="#F6C85F" />
          </marker>
          <marker id={`${markerId}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1 L10 5 L0 9 z" fill="#F49370" />
          </marker>
        </defs>

        {/* Main forward arrows */}
        <line x1="176" y1="68" x2="232" y2="68" stroke="#B9C7D8" strokeWidth={focus === 'book' ? 4 : 2.5} markerEnd={`url(#${markerId}-i)`} />
        <text x="204" y="54" textAnchor="middle" fill="#FF8A94" fontSize="10.5" fontWeight="700">Book: −cost</text>

        <line x1="408" y1="68" x2="464" y2="68" stroke="#F6C85F" strokeWidth={focus === 'complete' ? 4 : 2.5} markerEnd={`url(#${markerId}-g)`} />
        <text x="436" y="54" textAnchor="middle" fill="#FDE49C" fontSize="10.5" fontWeight="700">Complete</text>

        {/* Cancel branch */}
        <path
          d="M320 108 L320 156 L112 156 L112 114"
          fill="none"
          stroke="#F49370"
          strokeWidth={focus === 'cancel' ? 4 : 2.5}
          strokeDasharray="6 4"
          markerEnd={`url(#${markerId}-a)`}
        />
        <rect x="148" y="138" width="166" height="34" rx="10" fill="#2A415E" stroke="#F49370" strokeWidth="1.5" />
        <text x="231" y="159" textAnchor="middle" fill="#F7F1E8" fontSize="11" fontWeight="700">Cancel → refund learner</text>

        {/* 2-hour split note */}
        <rect x="148" y="184" width="382" height="44" rx="12" fill="#1B2C42" stroke="#3B5576" strokeWidth="1.5" />
        <text x="339" y="203" textAnchor="middle" fill="#F7F1E8" fontSize="11" fontWeight="700">
          2-hour split: ≥ 2h before start = full refund (+cost)
        </text>
        <text x="339" y="219" textAnchor="middle" fill="#B9C7D8" fontSize="10.5" fontWeight="600">
          &lt; 2h = floor(cost × 0.5) to learner · remainder to mentor
        </text>

        {/* Nodes */}
        <g className="diagram-node" tabIndex={0} onMouseEnter={() => setFocus('book')} onFocus={() => setFocus('book')} onMouseLeave={() => setFocus('none')}>
          <rect x="20" y="30" width="156" height="76" rx="16" fill="#2A415E" stroke={focus === 'book' ? '#8CCEA6' : '#3B5576'} strokeWidth={focus === 'book' ? 3.5 : 2} />
          <text x="98" y="62" textAnchor="middle" fill="#F7F1E8" fontSize="14" fontWeight="800">1. Learner Wallet</text>
          <text x="98" y="83" textAnchor="middle" fill="#FF8A94" fontSize="11.5" fontWeight="700">Debited −cost</text>
        </g>

        <g className="diagram-node" tabIndex={0} onMouseEnter={() => setFocus('cancel')} onFocus={() => setFocus('cancel')} onMouseLeave={() => setFocus('none')}>
          <rect x="238" y="30" width="170" height="76" rx="16" fill="#2A415E" stroke={focus === 'cancel' ? '#8CCEA6' : '#59789F'} strokeWidth={focus === 'cancel' ? 3.5 : 2} />
          <text x="323" y="62" textAnchor="middle" fill="#F7F1E8" fontSize="14" fontWeight="800">2. Held in Booking</text>
          <text x="323" y="83" textAnchor="middle" fill="#8CCEA6" fontSize="11.5" fontWeight="600">Protected escrow</text>
        </g>

        <g className="diagram-node" tabIndex={0} onMouseEnter={() => setFocus('complete')} onFocus={() => setFocus('complete')} onMouseLeave={() => setFocus('none')}>
          <rect x="468" y="30" width="152" height="76" rx="16" fill="#2A415E" stroke="#F6C85F" strokeWidth={focus === 'complete' ? 3.5 : 2} />
          <text x="544" y="62" textAnchor="middle" fill="#F6C85F" fontSize="14" fontWeight="800">3. Mentor Wallet</text>
          <text x="544" y="83" textAnchor="middle" fill="#F7F1E8" fontSize="11.5" fontWeight="600">Credited +cost</text>
        </g>
      </svg>

      {/* Mobile vertical stack */}
      <div className="sm:hidden space-y-2 text-center text-xs font-bold">
        <div className="rounded-xl bg-[var(--card)] text-[var(--text)] border-2 border-[var(--border)] p-3">1. Learner Wallet (−cost on book)</div>
        <div aria-hidden="true" className="text-[var(--muted)]">↓</div>
        <div className="rounded-xl bg-[var(--card)] text-[var(--text)] border-2 border-[var(--border)] p-3">2. Held in Booking (Escrow)</div>
        <div aria-hidden="true" className="text-[var(--neon)]">↓ Complete</div>
        <div className="rounded-xl bg-[var(--card)] text-[var(--neon-soft)] border-2 border-[var(--neon)] p-3">3. Mentor Wallet (+cost)</div>
        <div className="rounded-xl bg-[var(--bg)] text-[var(--muted)] border border-dashed border-[var(--border)] p-3">
          Cancel branch: ≥2h full refund · &lt;2h floor(cost × 0.5) refund + remainder to mentor
        </div>
      </div>
    </>
  );
}

/* c) 2-Hour Cancellation Rule Timeline */
function CancelTimelineDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox="0 0 640 190"
      className="w-full h-auto max-w-full block"
    >
      <title id={titleId}>Two-hour cancellation rule timeline</title>
      <desc id={descId}>
        Cancelling 2 hours or more before start gives a full refund. Less than 2 hours gives 50 percent rounded down. Cost 3 refunds 3 or 1.
      </desc>

      {/* Full refund zone */}
      <rect x="28" y="54" width="286" height="44" rx="12" fill="#2A415E" stroke="#F6C85F" strokeWidth="2" />
      <text x="171" y="74" textAnchor="middle" fill="#F6C85F" fontSize="13.5" fontWeight="800">✓ Full refund</text>
      <text x="171" y="90" textAnchor="middle" fill="#F7F1E8" fontSize="11" fontWeight="600">Cost 3 → refund 3 cr</text>

      {/* Partial refund zone */}
      <rect x="318" y="54" width="256" height="44" rx="12" fill="#2A415E" stroke="#F49370" strokeWidth="2" />
      <text x="446" y="74" textAnchor="middle" fill="#F49370" fontSize="13" fontWeight="800">½ 50% refund, rounded down</text>
      <text x="446" y="90" textAnchor="middle" fill="#B9C7D8" fontSize="11" fontWeight="600">Cost 3 → refund 1 cr (+2 mentor)</text>

      {/* Baseline timeline */}
      <line x1="28" y1="126" x2="608" y2="126" stroke="#B9C7D8" strokeWidth="3" strokeLinecap="round" />

      {/* 2h marker */}
      <line x1="316" y1="36" x2="316" y2="138" stroke="#F6C85F" strokeWidth="3" strokeDasharray="5 3" />
      <circle cx="316" cy="126" r="7" fill="#F6C85F" />
      <text x="316" y="26" textAnchor="middle" fill="#FDE49C" fontSize="12" fontWeight="800">2h before start</text>
      <text x="316" y="156" textAnchor="middle" fill="#B9C7D8" fontSize="10.5" fontWeight="600">Exact boundary = Full</text>

      {/* Start marker */}
      <line x1="576" y1="36" x2="576" y2="138" stroke="#F49370" strokeWidth="3" />
      <circle cx="576" cy="126" r="7" fill="#F49370" />
      <text x="576" y="26" textAnchor="middle" fill="#F7F1E8" fontSize="12" fontWeight="800">Session start</text>
      <text x="576" y="156" textAnchor="middle" fill="#B9C7D8" fontSize="10.5" fontWeight="600">After start = &lt;2h rule</text>

      {/* Example pill */}
      <rect x="170" y="164" width="300" height="22" rx="11" fill="#1B2C42" stroke="#3B5576" />
      <text x="320" y="179" textAnchor="middle" fill="#F7F1E8" fontSize="11" fontWeight="700">
        Worked example: cost 3 → refund 3 (≥2h) or 1 (&lt;2h)
      </text>
    </svg>
  );
}

/* d) Booking Checks Vertical Decision Flow */
function BookingChecksDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  const checks = [
    '1. Own offer?',
    '2. Slot taken?',
    '3. In the past?',
    '4. 3 active bookings?',
    '5. Time overlap?',
    '6. Enough credits?',
  ];
  const [hovered, setHovered] = useState<number | null>(null);
  const markerId = useId().replace(/:/g, '');

  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox="0 0 560 448"
      className="w-full h-auto max-w-[560px] mx-auto block"
    >
      <title id={titleId}>Six ordered booking checks decision flow</title>
      <desc id={descId}>
        Checks run in order: own offer, slot taken, in the past, 3 active bookings, time overlap, enough credits. Each failure exits to Blocked. Passing all 6 reaches Booked.
      </desc>
      <defs>
        <marker id={`${markerId}-d`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#B9C7D8" />
        </marker>
        <marker id={`${markerId}-r`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#FF8A94" />
        </marker>
      </defs>

      {checks.map((label, i) => {
        const y = 14 + i * 62;
        const active = hovered === i;
        return (
          <g
            key={label}
            className="diagram-node"
            tabIndex={0}
            onMouseEnter={() => setHovered(i)}
            onFocus={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
          >
            <rect
              x="22"
              y={y}
              width="270"
              height="40"
              rx="12"
              fill={active ? '#1B2C42' : '#2A415E'}
              stroke={active ? '#F6C85F' : '#59789F'}
              strokeWidth={active ? 3 : 1.75}
            />
            <text x="157" y={y + 25} textAnchor="middle" fill="#F7F1E8" fontSize="13.5" fontWeight="700">
              {label}
            </text>

            {/* Yes -> Blocked */}
            <line x1="292" y1={y + 20} x2="366" y2={y + 20} stroke="#FF8A94" strokeWidth={active ? 3.2 : 2} markerEnd={`url(#${markerId}-r)`} />
            <text x="328" y={y + 13} textAnchor="middle" fill="#FF8A94" fontSize="10.5" fontWeight="700">Yes</text>
            <rect x="374" y={y + 3} width="160" height="34" rx="10" fill="#2A415E" stroke="#FF8A94" strokeWidth="1.8" />
            <text x="454" y={y + 24} textAnchor="middle" fill="#FF8A94" fontSize="12.5" fontWeight="800">
              ✕ Blocked
            </text>

            {/* No -> next */}
            <line x1="157" y1={y + 40} x2="157" y2={y + 60} stroke="#B9C7D8" strokeWidth={active ? 3.2 : 2} markerEnd={`url(#${markerId}-d)`} />
            <text x="174" y={y + 54} fill="#B9C7D8" fontSize="10" fontWeight="700">No</text>
          </g>
        );
      })}

      {/* Final success node */}
      <rect x="22" y="388" width="270" height="46" rx="14" fill="#F6C85F" stroke="#FDE49C" strokeWidth="2.5" />
      <text x="157" y="416" textAnchor="middle" fill="#182538" fontSize="15" fontWeight="800">
        Booked ✓
      </text>
    </svg>
  );
}

/* e) Ledger Identity Equation */
function LedgerIdentityDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  const parts = [
    { label: 'Starting', val: '10', bg: '#2A415E', fg: '#F7F1E8', border: '#59789F' },
    { label: 'Bookings (−)', val: '−3', bg: '#2A415E', fg: '#FF8A94', border: '#FF8A94' },
    { label: 'Refunds (+)', val: '+3', bg: '#2A415E', fg: '#8CCEA6', border: '#8CCEA6' },
    { label: 'Earnings (+)', val: '+4', bg: '#2A415E', fg: '#F6C85F', border: '#B5781F' },
    { label: 'Balance', val: '14', bg: '#F6C85F', fg: '#182538', border: '#FDE49C' },
  ];

  return (
    <>
      <svg
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        viewBox="0 0 640 132"
        className="w-full h-auto max-w-full hidden sm:block"
      >
        <title id={titleId}>Ledger balance identity equation</title>
        <desc id={descId}>
          Starting 10 plus bookings minus plus refunds plus plus earnings plus equals Balance. Example: 10 minus 3 plus 3 plus 4 equals 14.
        </desc>
        {parts.map((p, idx) => {
          const x = 14 + idx * 126;
          return (
            <g key={p.label}>
              <rect x={x} y="18" width="106" height="92" rx="16" fill={p.bg} stroke={p.border} strokeWidth="2" />
              <text x={x + 53} y="52" textAnchor="middle" fill={p.fg} fontSize="12" fontWeight="700">{p.label}</text>
              <text x={x + 53} y="88" textAnchor="middle" fill={p.fg} fontSize="24" fontWeight="800">{p.val}</text>
              {idx < 3 && (
                <text x={x + 116} y="72" textAnchor="middle" fill="#B9C7D8" fontSize="20" fontWeight="800">+</text>
              )}
              {idx === 3 && (
                <text x={x + 116} y="72" textAnchor="middle" fill="#F7F1E8" fontSize="20" fontWeight="800">=</text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Mobile vertical stack */}
      <div className="sm:hidden grid grid-cols-1 gap-2 text-center">
        {parts.map((p, idx) => (
          <div
            key={p.label}
            className="rounded-xl px-3 py-2.5 flex items-center justify-between font-bold text-sm border"
            style={{ backgroundColor: p.bg, color: p.fg, borderColor: p.border }}
          >
            <span>{idx === 4 ? '= ' : idx > 0 ? '+ ' : ''}{p.label}</span>
            <span className="font-mono text-base">{p.val}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* f) Whole Journey Swimlane */
function SwimlaneDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  const steps = [
    { num: '1', label: 'Pick member', lane: 'both' },
    { num: '2', label: 'Browse', lane: 'learner' },
    { num: '3', label: 'Book', lane: 'learner' },
    { num: '4', label: 'Manage', lane: 'both' },
    { num: '5', label: 'Teach & complete', lane: 'mentor' },
    { num: '6', label: 'Rate', lane: 'learner' },
  ];

  return (
    <>
      <svg
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        viewBox="0 0 680 206"
        className="w-full h-auto max-w-full hidden sm:block"
      >
        <title id={titleId}>Learner and mentor journey swimlane</title>
        <desc id={descId}>
          Two lanes showing Learner and Mentor steps: 1 Pick member, 2 Browse, 3 Book, 4 Manage, 5 Teach and complete, 6 Rate.
        </desc>

        {/* Lanes */}
        <rect x="8" y="16" width="664" height="82" rx="14" fill="#1B2C42" stroke="#3B5576" strokeWidth="1.5" />
        <rect x="8" y="108" width="664" height="82" rx="14" fill="#2A415E" stroke="#3B5576" strokeWidth="1.5" />
        <text x="22" y="61" fill="#8CCEA6" fontSize="12" fontWeight="800">LEARNER</text>
        <text x="22" y="153" fill="#F6C85F" fontSize="12" fontWeight="800">MENTOR</text>

        {steps.map((s, idx) => {
          const x = 96 + idx * 95;
          const yTop = 33;
          const yBot = 125;
          const showLearner = s.lane === 'learner' || s.lane === 'both';
          const showMentor = s.lane === 'mentor' || s.lane === 'both';
          return (
            <g key={s.num}>
              {showLearner && (
                <>
                  <rect x={x} y={yTop} width="84" height="48" rx="11" fill="#2A415E" stroke="#8CCEA6" strokeWidth="1.6" />
                  <text x={x + 42} y={yTop + 20} textAnchor="middle" fill="#8CCEA6" fontSize="11" fontWeight="800">{s.num}</text>
                  <text x={x + 42} y={yTop + 36} textAnchor="middle" fill="#F7F1E8" fontSize="9.5" fontWeight="700">{s.label}</text>
                </>
              )}
              {showMentor && (
                <>
                  <rect x={x} y={yBot} width="84" height="48" rx="11" fill="#1B2C42" stroke="#F6C85F" strokeWidth="1.8" />
                  <text x={x + 42} y={yBot + 20} textAnchor="middle" fill="#FDE49C" fontSize="11" fontWeight="800">{s.num}</text>
                  <text x={x + 42} y={yBot + 36} textAnchor="middle" fill="#F7F1E8" fontSize="9.5" fontWeight="700">{s.label}</text>
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Mobile stacked list */}
      <ol className="sm:hidden space-y-2 text-xs font-semibold">
        {steps.map((s) => (
          <li key={s.num} className="rounded-xl bg-[var(--card)] border border-[var(--border)] p-3 flex items-center justify-between gap-2">
            <span className="text-[var(--text)]">{s.num}. {s.label}</span>
            <span className="rounded-full px-2 py-0.5 text-[11px] bg-[var(--surface)] text-[var(--cyan)] border border-[var(--border-strong)]">
              {s.lane === 'both' ? 'Both' : s.lane === 'learner' ? 'Learner' : 'Mentor'}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

/* g) Leaderboard Scoring */
function ScoringDiagram({ titleId, descId }: { titleId: string; descId: string }) {
  const markerId = useId().replace(/:/g, '');
  return (
    <svg
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      viewBox="0 0 640 198"
      className="w-full h-auto max-w-full block"
    >
      <title id={titleId}>Leaderboard scoring and level thresholds diagram</title>
      <desc id={descId}>
        Completed sessions determine rank, with tiebreakers avg rating, credits earned, and name. Cosmetic levels are Rookie 0 to 1, Helper 2 to 4, Pro 5 to 9, and Legend 10 plus.
      </desc>
      <defs>
        <marker id={`${markerId}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L10 5 L0 9 z" fill="#F6C85F" />
        </marker>
      </defs>

      <rect x="20" y="20" width="166" height="62" rx="14" fill="#2A415E" stroke="#59789F" strokeWidth="2" />
      <text x="103" y="47" textAnchor="middle" fill="#F7F1E8" fontSize="13" fontWeight="800">Completed sessions</text>
      <text x="103" y="66" textAnchor="middle" fill="#B9C7D8" fontSize="11" fontWeight="600">Primary rank key (DESC)</text>

      <line x1="186" y1="51" x2="232" y2="51" stroke="#F6C85F" strokeWidth="2.5" markerEnd={`url(#${markerId}-a)`} />

      <rect x="238" y="20" width="234" height="62" rx="14" fill="#2A415E" stroke="#59789F" strokeWidth="2" />
      <text x="355" y="44" textAnchor="middle" fill="#F7F1E8" fontSize="12" fontWeight="800">Tiebreakers in order</text>
      <text x="355" y="64" textAnchor="middle" fill="#B9C7D8" fontSize="11" fontWeight="600">Avg rating → Credits → Name</text>

      <line x1="472" y1="51" x2="510" y2="51" stroke="#F6C85F" strokeWidth="2.5" markerEnd={`url(#${markerId}-a)`} />

      <rect x="516" y="20" width="104" height="62" rx="14" fill="#F49370" stroke="#FDE49C" strokeWidth="2" />
      <text x="568" y="48" textAnchor="middle" fill="#182538" fontSize="14" fontWeight="800">Rank #</text>
      <text x="568" y="66" textAnchor="middle" fill="#182538" fontSize="10.5" fontWeight="700">Ties shared</text>

      {/* Level thresholds bar */}
      <text x="22" y="114" fill="#F7F1E8" fontSize="12" fontWeight="800">Cosmetic Level Thresholds (1 completed session = 1 XP)</text>
      <rect x="20" y="128" width="142" height="50" rx="12" fill="#1B2C42" stroke="#59789F" strokeWidth="1.5" />
      <text x="91" y="150" textAnchor="middle" fill="#F7F1E8" fontSize="12.5" fontWeight="800">Rookie</text>
      <text x="91" y="167" textAnchor="middle" fill="#B9C7D8" fontSize="11" fontWeight="600">0–1 sessions</text>

      <rect x="172" y="128" width="142" height="50" rx="12" fill="#2A415E" stroke="#8CCEA6" strokeWidth="1.5" />
      <text x="243" y="150" textAnchor="middle" fill="#8CCEA6" fontSize="12.5" fontWeight="800">Helper</text>
      <text x="243" y="167" textAnchor="middle" fill="#B9C7D8" fontSize="11" fontWeight="600">2–4 sessions</text>

      <rect x="324" y="128" width="142" height="50" rx="12" fill="#2A415E" stroke="#F49370" strokeWidth="1.5" />
      <text x="395" y="150" textAnchor="middle" fill="#F49370" fontSize="12.5" fontWeight="800">Pro</text>
      <text x="395" y="167" textAnchor="middle" fill="#F7F1E8" fontSize="11" fontWeight="600">5–9 sessions</text>

      <rect x="476" y="128" width="144" height="50" rx="12" fill="#F6C85F" stroke="#FDE49C" strokeWidth="1.5" />
      <text x="548" y="150" textAnchor="middle" fill="#182538" fontSize="12.5" fontWeight="800">Legend</text>
      <text x="548" y="167" textAnchor="middle" fill="#182538" fontSize="11" fontWeight="600">10+ sessions</text>
    </svg>
  );
}

export function HowItWorksPage() {
  const [lifecycleStage, setLifecycleStage] = useState<number>(0);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text)]">
          How It Works
        </h1>
        <p className="text-sm text-[var(--muted)] max-w-2xl">
          Visual walkthrough of Skill Swap’s booking checks, escrow ledger, cancellation rules, and Mentor League scoring.
        </p>
      </div>

      {/* a) Session Lifecycle */}
      <DiagramCard
        heading="a) Session Lifecycle"
        caption="Every booked session ends as Completed or Cancelled. Both are final states."
        steps={[
          'Booked: learner credits are held in escrow.',
          'Completed (final): mentor marks complete after start time and earns credits.',
          'Cancelled (final): learner cancels; 2-hour refund rule applies and slot reopens.',
        ]}
        tryRoute="sessions"
        tryLabel="Try it live"
        extraControl={
          <button
            type="button"
            onClick={() => setLifecycleStage((prev) => (prev + 1) % 3)}
            className="btn-primary min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" aria-hidden="true" />
            Next step ({lifecycleStage + 1}/3)
          </button>
        }
      >
        {({ titleId, descId }) => (
          <LifecycleDiagram
            titleId={titleId}
            descId={descId}
            activeStage={lifecycleStage}
            onSelectStage={setLifecycleStage}
          />
        )}
      </DiagramCard>

      {/* b) Credit Flow */}
      <DiagramCard
        heading="b) Credit Flow"
        caption="Credits sit safely in booking escrow until completion or cancellation."
        steps={[
          'Learner wallet is debited minus cost when booking.',
          'Credits are held in booking escrow.',
          'Completing sends plus cost to mentor wallet.',
          'Cancelling refunds learner based on the 2-hour split.',
        ]}
        tryRoute="wallet"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <CreditFlowDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>

      {/* c) 2-hour Cancellation Rule */}
      <DiagramCard
        heading="c) 2-Hour Cancellation Rule"
        caption="Cancel two hours early for a full refund, or get half rounded down."
        steps={[
          '2 hours or more before start: full refund to learner.',
          'Under 2 hours or after start: floor of cost times 0.5 refunded, remainder to mentor.',
          'Example: cost 3 refunds 3 credits early or 1 credit late.',
        ]}
        tryRoute="sessions"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <CancelTimelineDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>

      {/* d) Booking Checks */}
      <DiagramCard
        heading="d) Booking Checks"
        caption="Six ordered checks run before any booking is accepted."
        steps={[
          'Check 1: Own offer? If yes, Blocked.',
          'Check 2: Slot taken? If yes, Blocked.',
          'Check 3: In the past? If yes, Blocked.',
          'Check 4: 3 active bookings? If yes, Blocked.',
          'Check 5: Time overlap? If yes, Blocked.',
          'Check 6: Enough credits? If yes, Blocked.',
          'Pass all six: Booked confirmed.',
        ]}
        tryRoute="marketplace"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <BookingChecksDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>

      {/* e) Ledger Identity */}
      <DiagramCard
        heading="e) Ledger Identity"
        caption="Balances are never stored; they equal starting credits plus ledger entries."
        steps={[
          'Start with 10 credits.',
          'Add bookings (negative), refunds (positive), and earnings (positive).',
          'Mini example: 10 minus 3 plus 3 plus 4 equals balance 14.',
        ]}
        tryRoute="wallet"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <LedgerIdentityDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>

      {/* f) The Whole Journey */}
      <DiagramCard
        heading="f) The Whole Journey"
        caption="How learners and mentors move through six shared steps."
        steps={[
          'Step 1: Pick member (both).',
          'Step 2: Browse marketplace (learner).',
          'Step 3: Book a slot (learner).',
          'Step 4: Manage upcoming bookings (both).',
          'Step 5: Teach and mark complete (mentor).',
          'Step 6: Rate completed session (learner).',
        ]}
        tryRoute="marketplace"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <SwimlaneDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>

      {/* g) Leaderboard Scoring */}
      <DiagramCard
        heading="g) Leaderboard Scoring"
        caption="Completed sessions rank members with cosmetic levels and tiebreakers."
        steps={[
          'Primary key: completed sessions descending.',
          'Tiebreakers: average rating, credits earned, then name.',
          'Tied members share the same rank number.',
          'Levels: Rookie 0–1, Helper 2–4, Pro 5–9, Legend 10+.',
        ]}
        tryRoute="leaderboard"
        tryLabel="Try it live"
      >
        {({ titleId, descId }) => <ScoringDiagram titleId={titleId} descId={descId} />}
      </DiagramCard>
    </div>
  );
}
