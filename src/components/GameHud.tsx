import { CalendarCheck, Coins, Flame, LogIn, Menu } from 'lucide-react';
import { getTimeUntilWibMidnight } from '../utils/timeWib';

interface GameHudProps {
  isLoggedIn: boolean;
  freeTokens: number;
  paidTokens: number;
  guestTokens: number;
  pityBonusActive: boolean;
  pityCounter: number;
  pityThreshold: number;
  hasClaimableMission?: boolean;
  onOpenMenu: () => void;
  onOpenAuth: () => void;
  onOpenSaweria: () => void;
  onOpenMissions: () => void;
}

export function GameHud({
  isLoggedIn,
  freeTokens,
  paidTokens,
  guestTokens,
  pityBonusActive,
  pityCounter,
  pityThreshold,
  hasClaimableMission = false,
  onOpenMenu,
  onOpenAuth,
  onOpenSaweria,
  onOpenMissions,
}: GameHudProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
      {/* Left: Hamburger Menu + Brand (+ Login if guest) */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={onOpenMenu}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-slate-950/80 text-white backdrop-blur-md transition hover:bg-white/15 active:scale-95"
          aria-label="Buka Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/80 px-3 py-2 backdrop-blur-md">
          <svg className="h-5 w-5 shrink-0" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <rect x="30" y="4" width="4" height="10" rx="2" fill="#cbd5e1" />
            <rect x="24" y="13" width="16" height="6" rx="3" fill="#e2e8f0" />
            <path
              d="M25 18 L14 31 L20 43"
              stroke="#38bdf8"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M39 18 L50 31 L44 43"
              stroke="#38bdf8"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M21 44 A11 11 0 0 1 43 44 Z" fill="#f43f5e" />
            <path d="M21 44 A11 11 0 0 0 43 44 Z" fill="#f8fafc" />
            <rect x="20.5" y="42.5" width="23" height="3" rx="1.5" fill="#fde047" />
          </svg>
          <h1 className="font-display bg-gradient-to-r from-yellow-200 via-pink-300 to-cyan-300 bg-clip-text text-lg font-bold tracking-wide text-transparent">
            CAPIT
          </h1>
        </div>

        {!isLoggedIn && (
          <button
            onClick={onOpenAuth}
            className="flex h-10 items-center gap-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/20 px-3 text-xs font-semibold text-cyan-200 backdrop-blur-md transition hover:bg-cyan-500/30 active:scale-95"
          >
            <LogIn className="h-4 w-4" />
            <span>Login</span>
          </button>
        )}
      </div>

      {/* Right: CCoin (Free Top Blue, Paid Bottom Yellow) + Compact Pity */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div
          className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/85 px-3 py-1.5 backdrop-blur-md"
          title={
            isLoggedIn
              ? `CCoin Free: ${freeTokens} | CCoin Paid: ${paidTokens} • Reset harian GMT+7 dalam ${getTimeUntilWibMidnight()}`
              : `CCoin Free Tamu (maks 3/hari) • Reset GMT+7 dalam ${getTimeUntilWibMidnight()}`
          }
        >
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1 text-[11px] font-bold text-sky-400">
              <Coins className="h-3 w-3 shrink-0" />
              <span>CCoin Free:</span>
              <span className="font-display text-xs text-sky-300">
                {isLoggedIn ? freeTokens : `${guestTokens}/3`}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-amber-400">
              <Coins className="h-3 w-3 shrink-0" />
              <span>CCoin Paid:</span>
              <span className="font-display text-xs text-amber-300">
                {isLoggedIn ? paidTokens : 0}
              </span>
            </div>
          </div>

          {isLoggedIn && (
            <button
              onClick={onOpenSaweria}
              className="rounded-xl bg-amber-400/20 px-2 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/35 active:scale-95"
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
              className={`relative flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold backdrop-blur-md transition active:scale-95 ${
                hasClaimableMission
                  ? 'border-cyan-400/70 bg-cyan-500/25 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                  : 'border-white/10 bg-slate-950/75 text-slate-200 hover:bg-white/10'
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
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                pityBonusActive
                  ? 'border-amber-400/70 bg-amber-500/25 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                  : 'border-white/10 bg-slate-950/75 text-slate-300'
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
