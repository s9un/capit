import { useMemo, useState } from 'react';
import { ChevronDown, Gift, Recycle, Share2, Sparkles, Trophy, X } from 'lucide-react';
import {
  CAPIT_LETTER_COLLECTIBLES,
  CAPIT_LETTERS,
  getCollectiblesBySeries,
  getSeriesDisplayName,
  GLOBAL_SERIES_ID,
  SERIES_LIST,
  TIER_CONFIG,
  type CollectibleItem,
  type OwnedCollectibleMeta,
  type Tier,
} from '../data/collectibles';
import { shareAlbumProgressPoster, shareMedallionPoster } from '../utils/sharePoster';
import { CollectibleArtwork } from './CollectibleArtwork';
import { Medallion3D } from './Medallion3D';

interface AlbumModalProps {
  open: boolean;
  activeSeriesId: string;
  ownedItems: Record<string, OwnedCollectibleMeta>; // key: `${seriesId}:${collectibleId}`
  isLoggedIn: boolean;
  username?: string | null;
  onRedeemCapit: (seriesId: string) => Promise<void>;
  onRecycleDuplicates: (seriesId: string, tier: 'B' | 'A' | 'SS' | 'SSR') => Promise<void>;
  onShared?: () => void;
  onClose: () => void;
}

const TIER_SORT_ORDER: Record<Tier, number> = {
  SSR: 0,
  SS: 1,
  A: 2,
  B: 3,
  C: 4,
};

export function AlbumModal({
  open,
  activeSeriesId,
  ownedItems,
  isLoggedIn,
  username = null,
  onRedeemCapit,
  onRecycleDuplicates,
  onShared,
  onClose,
}: AlbumModalProps) {
  const [selectedSeries, setSelectedSeries] = useState<'ALL' | string>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'SSR' | 'SS' | 'A' | 'B'>('ALL');
  const [expandedSeries, setExpandedSeries] = useState<Record<string, boolean>>({});
  const [recycleOpen, setRecycleOpen] = useState(false);
  const [recyclingTier, setRecyclingTier] = useState<'B' | 'A' | 'SS' | 'SSR' | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const [inspectedItem, setInspectedItem] = useState<CollectibleItem | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const toggleSeries = (seriesId: string) => {
    setExpandedSeries((prev) => ({ ...prev, [seriesId]: !prev[seriesId] }));
  };

  const visibleSeries = useMemo(() => {
    if (selectedSeries === 'ALL') return SERIES_LIST;
    return SERIES_LIST.filter((s) => s.id === selectedSeries);
  }, [selectedSeries]);

  const activeSeriesAnimals = useMemo(
    () => getCollectiblesBySeries(activeSeriesId).filter((i) => i.kind === 'animal'),
    [activeSeriesId]
  );

  const unlockedActiveCount = useMemo(
    () =>
      activeSeriesAnimals.filter(
        (i) => (ownedItems[`${activeSeriesId}:${i.id}`]?.quantity ?? 0) > 0
      ).length,
    [activeSeriesAnimals, ownedItems, activeSeriesId]
  );

  const canRedeemCapit = CAPIT_LETTERS.every(
    (ltr) => (ownedItems[`${GLOBAL_SERIES_ID}:letter-${ltr}`]?.quantity ?? 0) >= 1
  );

  const dupesByTier = useMemo(() => {
    const counts = { SSR: 0, SS: 0, A: 0, B: 0 };
    activeSeriesAnimals.forEach((item) => {
      const qty = ownedItems[`${activeSeriesId}:${item.id}`]?.quantity ?? 0;
      if (qty > 1 && (item.tier === 'SSR' || item.tier === 'SS' || item.tier === 'A' || item.tier === 'B')) {
        counts[item.tier] += qty - 1;
      }
    });
    return counts;
  }, [activeSeriesAnimals, ownedItems, activeSeriesId]);

  const totalDupes = dupesByTier.SSR + dupesByTier.SS + dupesByTier.A + dupesByTier.B;

  const handleRecycle = async (tier: 'B' | 'A' | 'SS' | 'SSR') => {
    if (!isLoggedIn || recyclingTier) return;
    setRecyclingTier(tier);
    try {
      await onRecycleDuplicates(activeSeriesId, tier);
    } finally {
      setRecyclingTier(null);
    }
  };

  if (!open) return null;

  const handleRedeem = async () => {
    if (!canRedeemCapit || redeeming) return;
    setRedeeming(true);
    await onRedeemCapit(GLOBAL_SERIES_ID);
    setRedeeming(false);
  };

  const handleShareAlbum = async () => {
    if (!isLoggedIn || sharing) return;
    setSharing(true);
    setShareNote(null);
    try {
      const counts = { SSR: 0, SS: 0, A: 0, B: 0 };
      activeSeriesAnimals.forEach((i) => {
        if ((ownedItems[`${activeSeriesId}:${i.id}`]?.quantity ?? 0) > 0) {
          if (i.tier === 'SSR' || i.tier === 'SS' || i.tier === 'A' || i.tier === 'B') {
            counts[i.tier] += 1;
          }
        }
      });
      const result = await shareAlbumProgressPoster({
        seriesName: getSeriesDisplayName(activeSeriesId),
        unlocked: unlockedActiveCount,
        total: activeSeriesAnimals.length,
        tierCounts: counts,
        username,
      });
      if (result === 'downloaded') {
        setShareNote('Poster diunduh & teks disalin!');
        onShared?.();
      } else if (result === 'shared') {
        setShareNote('Berhasil dibagikan!');
        onShared?.();
      }
    } catch {
      setShareNote('Gagal membuat poster.');
    } finally {
      setSharing(false);
    }
  };

  const handleShareMedallion = async (item: CollectibleItem) => {
    if (!isLoggedIn || sharing) return;
    setSharing(true);
    setShareNote(null);
    try {
      const result = await shareMedallionPoster({
        item,
        username,
        contextLabel: 'KOLEKSI SAYA',
      });
      if (result === 'downloaded') {
        setShareNote('Poster diunduh & teks disalin!');
        onShared?.();
      } else if (result === 'shared') {
        setShareNote('Berhasil dibagikan!');
        onShared?.();
      }
    } catch {
      setShareNote('Gagal membuat poster.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-2 sm:bg-black/75 sm:p-4 sm:backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl sm:h-[88vh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="space-y-2.5 border-b border-white/10 px-4 py-3 sm:flex sm:items-center sm:justify-between sm:space-y-0 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-2.5 sm:items-center sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 sm:h-10 sm:w-10">
                <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold leading-tight text-white sm:text-xl">
                  Album Koleksi &amp; Inventori
                </h2>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Terbuka ({getSeriesDisplayName(activeSeriesId)}):{' '}
                  <strong className="text-white">{unlockedActiveCount}</strong> /{' '}
                  {activeSeriesAnimals.length} Medallion
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="shrink-0 rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white sm:hidden"
              aria-label="Tutup album"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedSeries}
              onChange={(e) => setSelectedSeries(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white focus:outline-none sm:w-auto"
            >
              <option value="ALL">Semua Seri</option>
              {SERIES_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.badge})
                </option>
              ))}
            </select>

            {isLoggedIn && (
              <button
                type="button"
                onClick={handleShareAlbum}
                disabled={sharing}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/30 disabled:opacity-50"
                aria-label="Share progres album"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{sharing ? 'Membuat...' : 'Share'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="hidden shrink-0 rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white sm:flex"
              aria-label="Tutup album"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tier Filter Tabs (Compact 1-row scrollable on mobile, Urut SSR -> SS -> A -> B) */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:flex-wrap sm:gap-2 sm:px-6 sm:py-3">
          {(['ALL', 'SSR', 'SS', 'A', 'B'] as const).map((tier) => {
            const label = tier === 'ALL' ? 'Semua' : `Tier ${tier}`;
            const active = tierFilter === tier;
            return (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition ${active
                  ? 'bg-white text-slate-950 shadow'
                  : 'bg-white/5 text-slate-300 hover:bg-white/15'
                  }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content: Paling Atas = Medallion CAPIT, Bawahnya = Segment Tiap Seri (SSR -> SS -> A -> B) */}
        <div className="flex-1 space-y-5 overflow-y-auto p-3 sm:space-y-6 sm:p-6">
          {/* Segment Paling Atas: Medallion CAPIT Universal */}
          <section className="rounded-2xl border border-cyan-400/20 bg-slate-900/70 p-3 sm:p-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 sm:text-sm">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /> Medallion Huruf CAPIT → +5 CCoin Free
                </p>
                <p className="text-[11px] text-slate-400 sm:text-xs">
                  Kumpulkan C-A-P-I-T (berlaku lintas semua seri).
                </p>
              </div>

              <button
                onClick={handleRedeem}
                disabled={!canRedeemCapit || redeeming || !isLoggedIn}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
              >
                <Gift className="h-3.5 w-3.5" />
                {redeeming ? 'Menukar...' : 'Tukar 5 CCoin'}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-1.5 sm:mt-4 sm:gap-3">
              {CAPIT_LETTER_COLLECTIBLES.map((letterItem) => {
                const qty = ownedItems[`${GLOBAL_SERIES_ID}:${letterItem.id}`]?.quantity ?? 0;
                const unlocked = qty > 0;
                return (
                  <button
                    key={letterItem.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={unlocked ? () => setInspectedItem(letterItem) : undefined}
                    className={`relative flex flex-col items-center rounded-xl border p-1 transition sm:p-2 ${unlocked
                      ? 'cursor-pointer border-cyan-400/40 bg-cyan-500/10 hover:border-cyan-300 hover:bg-cyan-500/20'
                      : 'cursor-default border-white/5 bg-slate-950/60 opacity-65'
                      }`}
                  >
                    <CollectibleArtwork
                      item={letterItem}
                      silhouette={!unlocked}
                      size="md"
                      fluid
                      flippable={false}
                    />
                    {qty > 0 && (
                      <span className="absolute -right-1 -top-1 z-20 rounded-full bg-cyan-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                        x{qty}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Segment Recycle Duplikat → CCoin Free (selalu sisakan min. 1 copy) */}
          {isLoggedIn && (
            <section className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-slate-900/60">
              <button
                type="button"
                onClick={() => setRecycleOpen((v) => !v)}
                aria-expanded={recycleOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-3 text-left transition hover:bg-white/5 sm:px-4"
              >
                <div className="flex items-center gap-2">
                  <Recycle className="h-4 w-4 shrink-0 text-emerald-300" />
                  <div>
                    <p className="text-xs font-bold text-emerald-200 sm:text-sm">
                      Recycle Medallion Duplikat ({getSeriesDisplayName(activeSeriesId)})
                    </p>
                    <p className="text-[10px] text-slate-400 sm:text-[11px]">
                      Tukar item kembar jadi CCoin Free • minimal 1 copy selalu disimpan aman.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                    {totalDupes} duplikat
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                      recycleOpen ? 'rotate-180 text-emerald-300' : ''
                    }`}
                  />
                </div>
              </button>

              {recycleOpen && (
                <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-3 sm:grid-cols-4 sm:gap-2.5 sm:p-4">
                  {(
                    [
                      { tier: 'B' as const, need: 3, reward: 1, cls: 'border-amber-500/35 text-amber-200' },
                      { tier: 'A' as const, need: 2, reward: 1, cls: 'border-slate-300/35 text-slate-200' },
                      { tier: 'SS' as const, need: 1, reward: 2, cls: 'border-yellow-400/40 text-yellow-200' },
                      { tier: 'SSR' as const, need: 1, reward: 4, cls: 'border-cyan-400/45 text-cyan-200' },
                    ]
                  ).map((rule) => {
                    const avail = dupesByTier[rule.tier];
                    const ready = avail >= rule.need;
                    return (
                      <div
                        key={rule.tier}
                        className={`flex flex-col justify-between rounded-xl border bg-slate-950/70 p-2.5 ${rule.cls}`}
                      >
                        <div>
                          <p className="text-[11px] font-bold">Tier {rule.tier}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {rule.need} duplikat → <strong className="text-sky-300">+{rule.reward} CCoin</strong>
                          </p>
                          <p className="mt-1 text-[10px] text-slate-300">
                            Tersedia: <strong>{avail}</strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!ready || recyclingTier !== null}
                          onClick={() => handleRecycle(rule.tier)}
                          className={`mt-2 w-full rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                            ready
                              ? 'cursor-pointer bg-gradient-to-r from-emerald-400 to-cyan-500 text-slate-950 hover:brightness-110 active:scale-95'
                              : 'border border-white/10 bg-white/5 text-slate-500'
                          }`}
                        >
                          {recyclingTier === rule.tier ? 'Menukar...' : `Tukar +${rule.reward}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Segment Tiap Seri Tema (Urut SSR -> SS -> A -> B) */}
          {visibleSeries.map((series) => {
            const seriesAnimals = getCollectiblesBySeries(series.id)
              .filter((i) => i.kind === 'animal')
              .sort((a, b) => TIER_SORT_ORDER[a.tier] - TIER_SORT_ORDER[b.tier]);

            const filteredAnimals =
              tierFilter === 'ALL'
                ? seriesAnimals
                : seriesAnimals.filter((i) => i.tier === tierFilter);

            const seriesUnlocked = seriesAnimals.filter(
              (i) => (ownedItems[`${series.id}:${i.id}`]?.quantity ?? 0) > 0
            ).length;

            // Default semua seri tertutup agar tidak download aset sebelum dibuka user
            const isExpanded = Boolean(expandedSeries[series.id]);

            return (
              <section
                key={series.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40"
              >
                <button
                  type="button"
                  onClick={() => toggleSeries(series.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3.5 text-left transition hover:bg-white/5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-white sm:text-base">
                      {series.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${series.isActive
                        ? 'border border-emerald-400/30 bg-emerald-500/20 text-emerald-300'
                        : 'border border-white/10 bg-slate-700/60 text-slate-300'
                        }`}
                    >
                      {series.badge}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {seriesAnimals.length > 0 && (
                      <span className="text-xs text-slate-400">
                        <strong className="text-white">{seriesUnlocked}</strong> /{' '}
                        {seriesAnimals.length}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-cyan-300' : ''
                        }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-white/10 p-3 sm:p-4">
                    {seriesAnimals.length === 0 ? (
                      <div className="rounded-xl border border-white/10 bg-slate-900/50 p-5 text-center text-slate-400">
                        <p className="text-sm font-semibold text-white">
                          {series.name} — Segera Hadir
                        </p>
                        <p className="mt-1 text-xs">{series.description}</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                        {filteredAnimals.map((item) => {
                          const meta = ownedItems[`${series.id}:${item.id}`];
                          const qty = meta?.quantity ?? 0;
                          const unlocked = qty > 0;
                          const cfg = TIER_CONFIG[item.tier];

                          return (
                            <div
                              key={`${series.id}:${item.id}`}
                              onClick={unlocked ? () => setInspectedItem(item) : undefined}
                              role={unlocked ? 'button' : undefined}
                              tabIndex={unlocked ? 0 : undefined}
                              onKeyDown={
                                unlocked
                                  ? (e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      setInspectedItem(item);
                                    }
                                  }
                                  : undefined
                              }
                              className={`flex flex-col items-center rounded-2xl border p-2 text-center transition sm:p-3 ${unlocked
                                ? 'cursor-pointer border-white/15 bg-white/5 hover:border-cyan-400/50 hover:bg-white/10'
                                : 'border-white/5 bg-slate-900/50 opacity-75'
                                }`}
                            >
                              <div className="relative flex w-full justify-center">
                                <CollectibleArtwork
                                  item={item}
                                  silhouette={!unlocked}
                                  size="lg"
                                  fluid
                                  flippable={false}
                                />
                                {unlocked && qty > 1 && (
                                  <span className="absolute -right-1 -top-1 z-30 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                                    x{qty}
                                  </span>
                                )}
                              </div>

                              <span
                                className={`mt-2.5 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${cfg.badgeClass}`}
                              >
                                {item.tier}
                              </span>
                              <p className="mt-1 line-clamp-1 text-xs font-semibold text-white">
                                {unlocked ? item.name : '???'}
                              </p>

                              {unlocked && (
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {meta.tradeQuantity > 0 && meta.capitQuantity === 0
                                    ? `Trade${meta.tradedFromUsernames[0] ? ` @${meta.tradedFromUsernames[0]}` : ''}`
                                    : meta.tradeQuantity > 0
                                      ? `Capit ${meta.capitQuantity} • Trade ${meta.tradeQuantity}`
                                      : 'Hasil Capit'}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {/* Popup Modal 3D Inspect (Opsi 2) */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 sm:bg-black/80 sm:backdrop-blur-md"
          onClick={(e) => {
            e.stopPropagation();
            setInspectedItem(null);
          }}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/95 p-5 text-center shadow-2xl"
            style={{ boxShadow: `0 0 60px ${TIER_CONFIG[inspectedItem.tier].glow}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspectedItem(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
              aria-label="Tutup inspect 3D"
            >
              <X className="h-4 w-4" />
            </button>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${TIER_CONFIG[inspectedItem.tier].badgeClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" /> {TIER_CONFIG[inspectedItem.tier].label} •{' '}
              {getSeriesDisplayName(inspectedItem.seriesId)}
            </span>

            <div className="my-4">
              <Medallion3D item={inspectedItem} heightClass="h-[360px]" />
            </div>

            <h3 className="font-display text-xl font-bold text-white">{inspectedItem.name}</h3>
            <p className="mt-1 text-sm text-slate-300">{inspectedItem.description}</p>

            {shareNote && (
              <p className="mt-2 text-xs font-semibold text-cyan-300">{shareNote}</p>
            )}

            {isLoggedIn && (
              <button
                type="button"
                onClick={() => handleShareMedallion(inspectedItem)}
                disabled={sharing}
                className="font-display mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-2.5 text-sm font-bold text-cyan-100 transition hover:bg-cyan-500/30 active:scale-95 disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" />
                {sharing ? 'Membuat Poster...' : 'Share Medallion'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
