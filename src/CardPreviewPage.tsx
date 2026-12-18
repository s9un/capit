import { useMemo, useState } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';
import { CollectibleArtwork } from './components/CollectibleArtwork';
import { CollectibleCard3D } from './components/CollectibleCard3D';
import {
  CAPIT_LETTER_COLLECTIBLES,
  getCollectiblesBySeries,
  SERIES_LIST,
  TIER_CONFIG,
  type CollectibleItem,
  type Tier,
} from './data/collectibles';

type FilterTab = 'ALL' | 'SSR' | 'SS' | 'A' | 'B' | 'CAPIT';

const TIER_SORT_ORDER: Record<Tier, number> = {
  SSR: 0,
  SS: 1,
  A: 2,
  B: 3,
  C: 4,
};

export function CardPreviewPage() {
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [modalItem, setModalItem] = useState<CollectibleItem | null>(null);

  const archeanInfo = SERIES_LIST.find((s) => s.id === 'archean-genesis');

  const seriesSections = useMemo(() => {
    if (filter === 'CAPIT') return [];
    return SERIES_LIST.map((series) => {
      const sortedAnimals = getCollectiblesBySeries(series.id)
        .filter((c) => c.kind === 'animal')
        .sort((a, b) => TIER_SORT_ORDER[a.tier] - TIER_SORT_ORDER[b.tier]);

      const filtered =
        filter === 'ALL' ? sortedAnimals : sortedAnimals.filter((c) => c.tier === filter);

      return { series, items: filtered };
    }).filter((section) => section.items.length > 0 || filter === 'ALL');
  }, [filter]);

  const showCapitSection = filter === 'ALL' || filter === 'CAPIT';

  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(circle_at_50%_0%,#1b1638_0%,#0b0917_55%,#05040a_100%)] p-4 pb-16 text-white sm:p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display bg-gradient-to-r from-yellow-200 via-pink-300 to-cyan-300 bg-clip-text text-2xl font-bold tracking-wide text-transparent">
                  CAPIT
                </h1>
                <span className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                  {archeanInfo?.name ?? 'Archean Genesis'}
                </span>
              </div>
              <p className="text-xs text-slate-400 sm:text-sm">
                Klik koin mana saja untuk melihat model 3D 360° dan detail koleksi.
              </p>
            </div>
          </div>

          <a
            href="/"
            className="rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-purple-500/25 transition hover:brightness-110 active:scale-95 sm:text-sm"
          >
            Mainkan CAPIT
          </a>
        </header>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['ALL', 'Semua'],
              ['SSR', 'Tier SSR (0.8%)'],
              ['SS', 'Tier SS (4.2%)'],
              ['A', 'Tier A (20%)'],
              ['B', 'Tier B (40%)'],
              ['CAPIT', 'Tier C • CAPIT (35%)'],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-white text-slate-950 shadow'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Segment Paling Atas: Koin Huruf CAPIT */}
        {showCapitSection && (
          <section className="space-y-3 rounded-2xl border border-cyan-400/20 bg-slate-900/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-cyan-300 sm:text-base">
                <Sparkles className="h-4 w-4" /> Koin Huruf CAPIT (Universal)
              </h2>
              <span className="text-xs text-slate-400">5 Koin Huruf</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
              {CAPIT_LETTER_COLLECTIBLES.map((item) => {
                const cfg = TIER_CONFIG[item.tier];
                return (
                  <button
                    key={`${item.seriesId}:${item.id}`}
                    type="button"
                    onClick={() => setModalItem(item)}
                    className="flex cursor-pointer flex-col items-center rounded-2xl border border-white/15 bg-white/5 p-2 text-center transition hover:border-cyan-400/50 hover:bg-white/10 focus:outline-none sm:p-3"
                  >
                    <div className="flex w-full justify-center">
                      <CollectibleArtwork item={item} size="md" fluid flippable={false} />
                    </div>
                    <span
                      className={`mt-2 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${cfg.badgeClass}`}
                    >
                      {item.tier}
                    </span>
                    <p className="mt-1 line-clamp-1 text-xs font-semibold text-white">{item.name}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Segment Tiap Seri Tema (Urut SSR -> SS -> A -> B) */}
        {seriesSections.map(({ series, items }) => (
          <section key={series.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  {series.name}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    series.isActive
                      ? 'border border-emerald-400/30 bg-emerald-500/20 text-emerald-300'
                      : 'border border-white/10 bg-slate-700/60 text-slate-300'
                  }`}
                >
                  {series.badge}
                </span>
              </div>
              {items.length > 0 && (
                <span className="text-xs text-slate-400">{items.length} Collectibles ME</span>
              )}
            </div>

            {items.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 text-center text-slate-400">
                <p className="text-sm font-semibold text-white">{series.name} — Segera Hadir</p>
                <p className="mt-1 text-xs">{series.description}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {items.map((item) => {
                  const cfg = TIER_CONFIG[item.tier];
                  return (
                    <button
                      key={`${item.seriesId}:${item.id}`}
                      type="button"
                      onClick={() => setModalItem(item)}
                      className="flex cursor-pointer flex-col items-center rounded-2xl border border-white/15 bg-white/5 p-2 text-center transition hover:border-cyan-400/50 hover:bg-white/10 focus:outline-none sm:p-3"
                    >
                      <div className="flex w-full justify-center">
                        <CollectibleArtwork item={item} size="lg" fluid flippable={false} />
                      </div>
                      <span
                        className={`mt-2.5 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${cfg.badgeClass}`}
                      >
                        {item.tier}
                      </span>
                      <p className="mt-1 line-clamp-1 text-xs font-semibold text-white">{item.name}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Modal Inspect 3D */}
      {modalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setModalItem(null)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/95 p-5 text-center shadow-2xl"
            style={{ boxShadow: `0 0 60px ${TIER_CONFIG[modalItem.tier].glow}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalItem(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
              aria-label="Tutup inspect 3D"
            >
              <X className="h-4 w-4" />
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${TIER_CONFIG[modalItem.tier].badgeClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" /> {TIER_CONFIG[modalItem.tier].label} •{' '}
              {modalItem.seriesId === 'global'
                ? 'CAPIT'
                : (SERIES_LIST.find((s) => s.id === modalItem.seriesId)?.name ?? modalItem.seriesId)}
            </span>

            <div className="my-4">
              <CollectibleCard3D item={modalItem} heightClass="h-[360px]" />
            </div>

            <h3 className="font-display text-xl font-bold text-white">{modalItem.name}</h3>
            <p className="mt-1 text-sm text-slate-300">{modalItem.description}</p>
          </div>
        </div>
      )}
    </div>
  );
}
