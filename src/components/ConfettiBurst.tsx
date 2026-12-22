import type { CSSProperties } from 'react';

interface ConfettiPiece {
  left: string;
  color: string;
  size: string;
  delay: string;
  dur: string;
  drift: string;
  spin: string;
  round: boolean;
}

const COLORS = ['#fde047', '#fbbf24', '#f472b6', '#22d3ee', '#c084fc', '#f8fafc'];

// Deterministic particle list so renders stay pure and lightweight on mobile
const PIECES: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => {
  const seed = (i * 37 + 13) % 100;
  return {
    left: `${(i * 3.6 + (seed % 5)) % 98}%`,
    color: COLORS[i % COLORS.length],
    size: `${7 + (i % 4) * 2}px`,
    delay: `${(i % 7) * 0.07}s`,
    dur: `${1.8 + (i % 5) * 0.22}s`,
    drift: `${((i % 2 === 0 ? 1 : -1) * (18 + (seed % 42)))}px`,
    spin: `${(i % 2 === 0 ? 1 : -1) * (360 + (i % 4) * 140)}deg`,
    round: i % 3 === 0,
  };
});

interface ConfettiBurstProps {
  burstKey: number;
}

export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden"
    >
      {PIECES.map((p, idx) => {
        const style = {
          left: p.left,
          top: '-12px',
          width: p.size,
          height: p.round ? p.size : `calc(${p.size} * 1.6)`,
          backgroundColor: p.color,
          borderRadius: p.round ? '9999px' : '2px',
          '--delay': p.delay,
          '--dur': p.dur,
          '--drift': p.drift,
          '--spin': p.spin,
        } as CSSProperties;

        return (
          <span
            key={idx}
            className="animate-confetti absolute will-change-transform"
            style={style}
          />
        );
      })}
    </div>
  );
}
