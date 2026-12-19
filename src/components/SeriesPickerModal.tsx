import { Layers, Sparkles } from 'lucide-react';
import {
  formatSeriesPeriod,
  getCollectiblesBySeries,
  getPlayableSeries,
  type OwnedCollectibleMeta,
} from '../data/collectibles';

interface SeriesPickerModalProps {
  open: boolean;
  ownedItems: Record<string, OwnedCollectibleMeta>;
  onSelect: (seriesId: string) => void;
}

export function SeriesPickerModal({ open, ownedItems, onSelect }: SeriesPickerModalProps) {
  if (!open) return null;

  const playable = getPlayableSeries();
  if (playable.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:bg-black/75 sm:backdrop-blur-md">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-950/95 p-5 shadow-2xl sm:p-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/25 to-pink-500/25 text-cyan-300">
            <Layers className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-3 text-xl font-bold text-white sm:text-2xl">
            Pilih Seri Mesin Capit
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pilih seri aktif yang ingin kamu mainkan sekarang.
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          {playable.map((series) => {
            const animals = getCollectiblesBySeries(series.id).filter((i) => i.kind === 'animal');
            const unlocked = animals.filter(
              (i) => (ownedItems[`${series.id}:${i.id}`]?.quantity ?? 0) > 0
            ).length;
            const period = formatSeriesPeriod(series);

            return (
              <button
                key={series.id}
                type="button"
                onClick={() => onSelect(series.id)}
                className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                  series.isLimited
                    ? 'border-amber-400/45 bg-gradient-to-r from-red-500/15 via-slate-900/90 to-emerald-500/15 hover:border-amber-300/80 hover:brightness-110'
                    : 'border-white/15 bg-white/5 hover:border-cyan-400/50 hover:bg-white/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-white sm:text-base">
                      {series.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                        series.isLimited
                          ? 'bg-amber-400 text-slate-950'
                          : 'border border-emerald-400/35 bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {series.isLimited && <Sparkles className="h-2.5 w-2.5" />}
                      {series.badge}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                    {series.description}
                  </p>
                  {period && (
                    <p className="mt-1 text-[10px] font-semibold text-amber-300">
                      Periode: {period}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-display text-sm font-bold text-cyan-300">
                    {unlocked}/{animals.length}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400 group-hover:text-white">
                    Main →
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
