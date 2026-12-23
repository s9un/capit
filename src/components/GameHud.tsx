import { CalendarCheck, Flame, LogIn, Menu } from 'lucide-react';
import { getAssetUrl } from '../data/collectibles';
import { getTimeUntilWibMidnight } from '../utils/timeWib';

interface GameHudProps {
  isLoggedIn: boolean;
  activeSeriesCode?: string;
  freeTokens: number;
  paidTokens: number;
  guestTokens: number;
  pityBonusActive: boolean;
  pityCounter: number;
  pityThreshold: number;
  hasClaimableMission?: boolean;
  isOffline?: boolean;
  onOpenMenu: () => void;
  onOpenAuth: () => void;
  onOpenSaweria: () => void;
  onOpenMissions: () => void;
}

export function GameHud({
  isLoggedIn,
  activeSeriesCode,
  freeTokens,
  paidTokens,
  guestTokens,
  pityBonusActive,
  pityCounter,
  pityThreshold,
  hasClaimableMission = false,
  isOffline = false,
  onOpenMenu,
  onOpenAuth,
  onOpenSaweria,
  onOpenMissions,
}: GameHudProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4">
      {/* Left: Hamburger Menu + Brand (+ Login if guest) */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={onOpenMenu}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/92 text-white transition hover:bg-white/15 active:scale-95 sm:bg-slate-950/80 sm:backdrop-blur-md"
          aria-label="Buka Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/92 px-2 py-1.5 sm:px-2.5 sm:bg-slate-950/80 sm:backdrop-blur-md">
          <img
            src={__APP_ICON_URL__}
            alt="CAPIT"
            className="h-6 w-6 shrink-0 rounded-lg object-cover"
          />
          <img
            src={getAssetUrl('/assets/logo-capit-neon.svg')}
            alt="CAPIT"
            className="h-5 w-auto sm:h-6"
          />
          {activeSeriesCode && (
            <span className="rounded-md border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-cyan-200">
              {activeSeriesCode}
            </span>
          )}
          <span
            role="status"
            aria-label={isOffline ? 'Tidak terkoneksi' : 'Terkoneksi'}
            title={isOffline ? 'Offline — tidak terkoneksi' : 'Online — terkoneksi'}
            className={`h-2 w-2 shrink-0 rounded-full ${
              isOffline
                ? 'animate-pulse bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
            }`}
          />
        </div>

        {!isLoggedIn && (
          <button
            onClick={onOpenAuth}
            className="flex h-10 items-center gap-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-950/85 px-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/30 active:scale-95 sm:bg-cyan-500/20 sm:px-3 sm:backdrop-blur-md"
          >
            <LogIn className="h-4 w-4" />
            <span>Login</span>
          </button>
        )}
      </div>

      {/* Right: CCoin (Free Top Blue, Paid Bottom Yellow) + Compact Pity */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div
          className="flex items-stretch gap-2 rounded-2xl border border-white/15 bg-slate-950/92 px-3 py-1.5 sm:bg-slate-950/85 sm:backdrop-blur-md"
          title={
            isLoggedIn
              ? `CCoin Free: ${freeTokens} | CCoin Paid: ${paidTokens} • Reset harian GMT+7 dalam ${getTimeUntilWibMidnight()}`
              : `CCoin Free Tamu (maks 3/hari) • Reset GMT+7 dalam ${getTimeUntilWibMidnight()}`
          }
        >
          <div className="flex flex-col justify-center leading-tight">
            <div className="flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-sky-400">
              <img
                src={getAssetUrl('/assets/ccoin-free.svg')}
                alt=""
                className="h-3.5 w-3.5 shrink-0"
              />
              <span className="hidden sm:inline">CCoin Free:</span>
              <span className="sm:hidden">Free:</span>
              <span className="font-display text-xs text-sky-300">
                {isLoggedIn ? freeTokens.toLocaleString('id-ID') : `${guestTokens}/3`}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-amber-400">
              <img
                src={getAssetUrl('/assets/ccoin-paid.svg')}
                alt=""
                className="h-3.5 w-3.5 shrink-0"
              />
              <span className="hidden sm:inline">CCoin Paid:</span>
              <span className="sm:hidden">Paid:</span>
              <span className="font-display text-xs text-amber-300">
                {isLoggedIn ? paidTokens.toLocaleString('id-ID') : 0}
              </span>
            </div>
          </div>

          {isLoggedIn && (
            <button
              onClick={onOpenSaweria}
              className="flex shrink-0 items-center whitespace-nowrap rounded-xl bg-amber-400/20 px-2.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/35 active:scale-95"
              title="Beli CCoin Paid"
            >
              + Beli
            </button>
          )}
        </div>

        {isLoggedIn && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenMissions}
              className={`relative flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 sm:backdrop-blur-md ${
                hasClaimableMission
                  ? 'border-cyan-400/70 bg-cyan-950/90 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.35)] sm:bg-cyan-500/25'
                  : 'border-white/10 bg-slate-950/92 text-slate-200 hover:bg-white/10 sm:bg-slate-950/75'
              }`}
              title="Misi & Play Streak"
            >
              <CalendarCheck className="h-3 w-3 text-cyan-300" />
              <span>Misi</span>
              {hasClaimableMission && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full bg-pink-500 ring-2 ring-slate-950" />
              )}
            </button>

            <div
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold sm:backdrop-blur-md ${
                pityBonusActive
                  ? 'border-amber-400/70 bg-amber-950/90 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)] sm:bg-amber-500/25'
                  : 'border-white/10 bg-slate-950/92 text-slate-300 sm:bg-slate-950/75'
              }`}
            >
              <Flame
                className={`h-3 w-3 ${
                  pityBonusActive ? 'animate-pulse text-amber-300' : 'text-amber-400'
                }`}
              />
              <span>{pityBonusActive ? 'PITY 90%!' : `Pity ${pityCounter}/${pityThreshold}`}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
