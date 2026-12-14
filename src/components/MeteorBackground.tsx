import type { CSSProperties } from 'react';

interface MeteorSpec {
  id: number;
  top: string;
  left: string;
  length: number;
  thickness: number;
  duration: string;
  delay: string;
  opacity: number;
  tone: 'pink' | 'rose' | 'gold';
}

const METEORS: readonly MeteorSpec[] = [
  { id: 1, top: '-6%', left: '22%', length: 120, thickness: 2, duration: '4.6s', delay: '-0.8s', opacity: 0.78, tone: 'pink' },
  { id: 2, top: '-10%', left: '48%', length: 150, thickness: 2.5, duration: '5.4s', delay: '-2.7s', opacity: 0.85, tone: 'rose' },
  { id: 3, top: '-4%', left: '72%', length: 95, thickness: 1.5, duration: '3.9s', delay: '-1.5s', opacity: 0.7, tone: 'gold' },
  { id: 4, top: '-8%', left: '94%', length: 140, thickness: 2, duration: '5.1s', delay: '-4.1s', opacity: 0.82, tone: 'pink' },
  { id: 5, top: '8%', left: '106%', length: 165, thickness: 2.5, duration: '6.0s', delay: '-0.4s', opacity: 0.85, tone: 'rose' },
  { id: 6, top: '18%', left: '112%', length: 105, thickness: 1.5, duration: '4.3s', delay: '-3.2s', opacity: 0.68, tone: 'pink' },
  { id: 7, top: '30%', left: '108%', length: 135, thickness: 2, duration: '5.7s', delay: '-1.9s', opacity: 0.75, tone: 'gold' },
  { id: 8, top: '44%', left: '114%', length: 115, thickness: 2, duration: '4.8s', delay: '-3.8s', opacity: 0.72, tone: 'rose' },
  { id: 9, top: '58%', left: '106%', length: 145, thickness: 2.5, duration: '5.9s', delay: '-2.2s', opacity: 0.8, tone: 'pink' },
  { id: 10, top: '-12%', left: '35%', length: 85, thickness: 1.5, duration: '3.7s', delay: '-2.9s', opacity: 0.65, tone: 'gold' },
  { id: 11, top: '-5%', left: '61%', length: 130, thickness: 2, duration: '4.9s', delay: '-0.2s', opacity: 0.78, tone: 'pink' },
  { id: 12, top: '-9%', left: '84%', length: 110, thickness: 1.5, duration: '4.4s', delay: '-3.5s', opacity: 0.72, tone: 'rose' },
  { id: 13, top: '14%', left: '102%', length: 90, thickness: 1.5, duration: '4.1s', delay: '-5.0s', opacity: 0.66, tone: 'pink' },
  { id: 14, top: '24%', left: '116%', length: 155, thickness: 2.5, duration: '6.3s', delay: '-1.1s', opacity: 0.84, tone: 'rose' },
  { id: 15, top: '38%', left: '104%', length: 100, thickness: 1.5, duration: '4.5s', delay: '-4.6s', opacity: 0.68, tone: 'gold' },
  { id: 16, top: '52%', left: '110%', length: 125, thickness: 2, duration: '5.2s', delay: '-0.9s', opacity: 0.74, tone: 'pink' },
];

export function MeteorBackground() {
  return (
    <div
      aria-hidden="true"
      className="meteor-sky pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {METEORS.map((m) => {
        const style = {
          top: m.top,
          left: m.left,
          width: `${m.length}px`,
          height: `${m.thickness}px`,
          animationDuration: m.duration,
          animationDelay: m.delay,
          '--meteor-opacity': String(m.opacity),
        } as CSSProperties;

        return (
          <span
            key={m.id}
            style={style}
            className={`meteor-streak meteor-tone-${m.tone}`}
          />
        );
      })}
    </div>
  );
}
