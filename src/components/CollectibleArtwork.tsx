import { useId, useState, type PointerEvent } from 'react';
import {
  formatMedallionSerialLabel,
  getAssetUrl,
  getSeriesDisplayName,
  TIER_CONFIG,
  type CollectibleItem,
  type Tier,
} from '../data/collectibles';

interface CollectibleArtworkProps {
  item: CollectibleItem;
  silhouette?: boolean;
  size?: 'sm' | 'md' | 'lg';
  flippable?: boolean;
  fluid?: boolean;
}

const OUTER_RIM_BY_TIER: Record<Tier, string> = {
  C: 'bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600',
  B: 'bg-gradient-to-br from-amber-200 via-amber-500 to-amber-800',
  A: 'bg-gradient-to-br from-white via-slate-300 to-slate-500',
  SS: 'bg-gradient-to-br from-yellow-100 via-amber-400 to-yellow-700',
  SSR: 'bg-gradient-to-br from-cyan-100 via-white to-sky-400',
};

const SIZE_STYLES = {
  sm: {
    outer: 'w-20 aspect-square rounded-full p-[3px]',
    fluidOuter: 'w-full max-w-20 aspect-square rounded-full p-[3px]',
    inner: 'rounded-full p-1',
    emoji: 'text-2xl',
    letter: 'text-3xl',
    maxTilt: 8,
    artDepth: 4,
    textDepth: 8,
  },
  md: {
    outer: 'w-32 aspect-square rounded-full p-[4px]',
    fluidOuter: 'w-full max-w-32 aspect-square rounded-full p-[4px]',
    inner: 'rounded-full p-1.5',
    emoji: 'text-4xl',
    letter: 'text-5xl',
    maxTilt: 12,
    artDepth: 8,
    textDepth: 14,
  },
  lg: {
    outer: 'w-52 aspect-square rounded-full p-[5px]',
    fluidOuter: 'w-full max-w-52 aspect-square rounded-full p-[4px] sm:p-[5px]',
    inner: 'rounded-full p-2',
    emoji: 'text-5xl sm:text-6xl',
    letter: 'text-6xl sm:text-7xl',
    maxTilt: 16,
    artDepth: 12,
    textDepth: 20,
  },
} as const;

export function CollectibleArtwork({
  item,
  silhouette = false,
  size = 'md',
  flippable,
  fluid = false,
}: CollectibleArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const topArcId = `medallion-top-${uid}`;
  const botArcId = `medallion-bot-${uid}`;

  const cfg = TIER_CONFIG[item.tier];
  const s = SIZE_STYLES[size];
  const outerSizeClass = fluid ? s.fluidOuter : s.outer;
  const bottomLabel = formatMedallionSerialLabel(item);
  const seriesName = getSeriesDisplayName(item.seriesId);
  const canFlip = flippable ?? size === 'lg';

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  const [flipped, setFlipped] = useState(false);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * 2 * s.maxTilt;
    const rx = (0.5 - py) * 2 * s.maxTilt;
    setTilt({ rx, ry, mx: px * 100, my: py * 100, active: true });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  if (silhouette) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-700/70 shadow-md select-none ${outerSizeClass}`}
      >
        <div
          className={`relative flex h-full w-full items-center justify-center overflow-hidden border border-white/10 bg-slate-900/95 ${s.inner}`}
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt="Terkunci"
              className="h-full w-full rounded-full object-cover brightness-0 contrast-200 opacity-15"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span className={`brightness-0 contrast-200 opacity-20 ${s.emoji}`}>
              {item.emoji}
            </span>
          )}
          <span className="font-display absolute text-2xl font-extrabold text-slate-500">?</span>
          <span className="absolute bottom-3 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[7px] font-bold text-slate-400 sm:text-[8px]">
            {bottomLabel}
          </span>
        </div>
      </div>
    );
  }

  const medallionTransform = `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${(tilt.ry + (flipped ? 180 : 0)).toFixed(2)}deg) scale3d(${tilt.active ? '1.04, 1.04, 1.04' : '1, 1, 1'})`;

  return (
    <div
      className={`relative select-none ${canFlip ? 'cursor-pointer' : ''} ${outerSizeClass}`}
      style={{ perspective: '950px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={canFlip ? () => setFlipped((prev) => !prev) : undefined}
      title={canFlip ? 'Klik untuk membalik Medallion' : undefined}
    >
      <div
        className="relative h-full w-full"
        style={{
          transformStyle: 'preserve-3d',
          transform: medallionTransform,
          transition: tilt.active
            ? 'transform 80ms ease-out'
            : 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* SISI DEPAN MEDALLION */}
        <div
          className={`absolute inset-0 overflow-hidden rounded-full shadow-xl ${OUTER_RIM_BY_TIER[item.tier]} p-[2.5px] sm:p-[4px]`}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Layer 1: Inner Medallion Rim & Metallic Ring */}
          <div
            className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full ${cfg.frameClass}`}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Ring Cincin Luar Medallion */}
            <div className="pointer-events-none absolute inset-1 rounded-full border border-dashed border-white/30" />

            {/* Layer 3: Gambar Karakter 1:1 di Tengah Medallion */}
            <div
              className="relative z-10 flex h-[74%] w-[74%] items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-slate-950/70 shadow-inner"
              style={{ transform: `translateZ(${s.artDepth}px)` }}
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : item.kind === 'letter' ? (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="xMidYMid meet"
                  className="block h-full w-full drop-shadow"
                >
                  <defs>
                    <linearGradient id={`ltr-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#a5f3fc" />
                      <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                  </defs>
                  <text
                    x="50"
                    y="50"
                    dy="0.05em"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={`url(#ltr-${uid})`}
                    fontFamily="var(--font-display)"
                    fontSize="58"
                    fontWeight="800"
                  >
                    {item.letterValue}
                  </text>
                </svg>
              ) : (
                <span className={`drop-shadow-md ${s.emoji}`}>{item.emoji}</span>
              )}
            </div>

            {/* Layer 2: Teks Melingkar Center di Ring Border (disembunyikan pada Medallion md mobile agar tidak buram) */}
            <svg
              viewBox="0 0 200 200"
              className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${size === 'md' && fluid ? 'hidden sm:block' : ''
                }`}
            >
              <defs>
                <path id={topArcId} d="M 15.5,100 A 84.5,84.5 0 1,1 184.5,100" />
                <path id={botArcId} d="M 15.5,100 A 84.5,84.5 0 1,0 184.5,100" />
              </defs>
              <text
                fill="#ffffff"
                fontSize="11.5"
                fontWeight="800"
                letterSpacing="1.1"
                dominantBaseline="central"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
              >
                <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                  {item.name.toUpperCase()}
                </textPath>
              </text>
              <text
                fill="#e2e8f0"
                fontSize="10.5"
                fontWeight="800"
                letterSpacing="1.4"
                dominantBaseline="central"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
              >
                <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
                  {bottomLabel}
                </textPath>
              </text>
            </svg>

            {/* Layer 4: Dynamic 3D Glare & Holographic Medallion Sheen */}
            <div
              className="pointer-events-none absolute inset-0 z-20 rounded-full transition-opacity duration-200"
              style={{
                opacity: tilt.active ? 1 : 0.45,
                background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.32), transparent 55%)`,
              }}
            />

            {item.tier === 'SS' && (
              <div
                className="pointer-events-none absolute inset-0 z-20 rounded-full"
                style={{
                  background: `linear-gradient(${110 + tilt.ry * 2}deg, transparent 25%, rgba(250,204,21,0.24) 50%, transparent 75%)`,
                }}
              />
            )}

            {item.tier === 'SSR' && (
              <div className="pointer-events-none absolute inset-0 z-20 rounded-full">
                <div className="absolute -inset-2 animate-pulse rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.32),transparent_55%)]" />
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `linear-gradient(${115 + tilt.ry * 2.5}deg, transparent 18%, rgba(255,255,255,0.24) 38%, rgba(103,232,249,0.28) 50%, rgba(192,132,252,0.24) 62%, transparent 82%)`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* SISI BELAKANG MEDALLION (Flip 180° — Universal Semua Series) */}
        {canFlip && (
          <div
            className={`absolute inset-0 overflow-hidden rounded-full shadow-xl ${OUTER_RIM_BY_TIER[item.tier]}`}
            style={{
              padding: '4px',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-full border border-amber-200/35 bg-slate-950 p-4 text-center">
              <img
                src={getAssetUrl('/prizes/medallion-back.webp')}
                alt="CAPIT Collectible Medallion"
                className="pointer-events-none absolute inset-0 h-full w-full rounded-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <div className="relative z-10 flex flex-col items-center gap-0.5 rounded-full bg-slate-950/70 px-4 py-3 sm:bg-slate-950/55 sm:backdrop-blur-[2px]">
                <span className="font-display bg-gradient-to-r from-yellow-200 via-pink-300 to-cyan-300 bg-clip-text text-2xl font-bold tracking-wide text-transparent drop-shadow">
                  CAPIT
                </span>
                <span className="text-[7px] font-bold uppercase tracking-[0.22em] text-amber-100/90">
                  Collectible Medallion
                </span>
                <span className="font-sans text-[8px] font-bold tracking-wide text-slate-200">
                  {seriesName}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
