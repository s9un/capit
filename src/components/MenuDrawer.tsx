import {
  CalendarCheck,
  Crown,
  Download,
  Layers,
  LogIn,
  LogOut,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getAssetUrl, isSeriesEnded, isSeriesStarted, SERIES_LIST } from '../data/collectibles';
import { GAME_MODES, type GameModeId } from '../data/gameModes';
import type { GraphicsQuality } from './ClawMachineScene';

interface MenuDrawerProps {
  open: boolean;
  isLoggedIn: boolean;
  username: string | null;
  gameModeId: GameModeId;
  activeSeriesId: string;
  graphicsQuality: GraphicsQuality;
  unlockedAnimalsCount: number;
  totalActiveAnimals: number;
  hasClaimableMission?: boolean;
  canInstallApp?: boolean;
  muted: boolean;
  onClose: () => void;
  onLogout: () => void;
  onOpenAuth: () => void;
  onGameModeChange: (id: GameModeId) => void;
  onSeriesChange: (seriesId: string) => void;
  onGraphicsQualityChange: (q: GraphicsQuality) => void;
  onOpenMissions: () => void;
  onOpenAlbum: () => void;
  onOpenLeaderboard: () => void;
  onShuffleCapsules: () => void;
  onToggleMute: () => void;
  onInstallApp?: () => void;
}

export function MenuDrawer({
  open,
  isLoggedIn,
  username,
  gameModeId,
  activeSeriesId,
  graphicsQuality,
  unlockedAnimalsCount,
  totalActiveAnimals,
  hasClaimableMission = false,
  canInstallApp = false,
  muted,
  onClose,
  onLogout,
  onOpenAuth,
  onGameModeChange,
  onSeriesChange,
  onGraphicsQualityChange,
  onOpenMissions,
  onOpenAlbum,
  onOpenLeaderboard,
  onShuffleCapsules,
  onToggleMute,
  onInstallApp,
}: MenuDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex bg-black/75 sm:bg-black/60 sm:backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-full w-72 flex-col justify-between overflow-y-auto border-r border-white/15 bg-slate-950/98 p-5 shadow-2xl sm:bg-slate-950/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <img
              src={getAssetUrl('/assets/logo-capit-neon.svg')}
              alt="CAPIT"
              className="h-7 w-auto"
            />
            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
              aria-label="Tutup Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Account Section */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
            {isLoggedIn ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-slate-400">Akun Login</p>
                  <p className="text-sm font-bold text-emerald-300">
                    {username ? `@${username}` : 'Belum set username'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onLogout();
                  }}
                  className="flex items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/35"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500/20 py-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
              >
                <LogIn className="h-4 w-4" />
                Login dengan Google
              </button>
            )}
          </div>

          {/* Mode & Series */}
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Mode Permainan
              </label>
              <select
                value={gameModeId}
                onChange={(e) => onGameModeChange(e.target.value as GameModeId)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-semibold text-pink-200 focus:outline-none"
              >
                {Object.values(GAME_MODES).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                <Layers className="h-3 w-3 text-cyan-300" /> Seri Koleksi
              </label>
              <select
                value={activeSeriesId}
                onChange={(e) => onSeriesChange(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:outline-none"
              >
                {SERIES_LIST.filter(isSeriesStarted).map((s) => {
                  const ended = isSeriesEnded(s);
                  return (
                    <option key={s.id} value={s.id} disabled={ended}>
                      {s.name} ({ended ? 'SELESAI' : s.badge})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                Kualitas Grafis
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-slate-900/90 p-1">
                {(
                  [
                    { id: 'low', label: 'Rendah' },
                    { id: 'medium', label: 'Normal' },
                    { id: 'high', label: 'Tinggi' },
                  ] as const
                ).map((opt) => {
                  const active = graphicsQuality === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onGraphicsQualityChange(opt.id)}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {graphicsQuality === 'high' && (
                <p className="mt-1 text-[10px] text-amber-300/90 sm:hidden">
                  Mode Tinggi mungkin berat di HP low-end.
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            {isLoggedIn && (
              <button
                onClick={() => {
                  onClose();
                  onOpenMissions();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarCheck className="h-4 w-4 text-cyan-300" />
                  Misi &amp; Play Streak
                </span>
                {hasClaimableMission && (
                  <span className="rounded-full bg-pink-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    Klaim!
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => {
                onClose();
                onOpenAlbum();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-purple-200 hover:bg-white/10"
            >
              <Trophy className="h-4 w-4 text-purple-300" />
              Album Koleksi ({unlockedAnimalsCount}/{totalActiveAnimals})
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenLeaderboard();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-white/10"
            >
              <Crown className="h-4 w-4 text-amber-300" />
              Leaderboard Kolektor
            </button>

            <button
              onClick={() => {
                onClose();
                onShuffleCapsules();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4 text-cyan-300" />
              Acak Ulang Kapsul
            </button>

            <button
              onClick={onToggleMute}
              className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-300" />
              )}
              {muted ? 'Suara: Mati (Klik untuk Nyalakan)' : 'Suara: Nyala'}
            </button>

            {canInstallApp && onInstallApp && (
              <button
                onClick={() => {
                  onClose();
                  onInstallApp();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Download className="h-4 w-4 text-emerald-300" />
                Install Aplikasi CAPIT
              </button>
            )}
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          Semua waktu reset harian menggunakan GMT+7 (WIB).
        </p>
      </div>
    </div>
  );
}
