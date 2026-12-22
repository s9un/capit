import { useState } from 'react';
import {
  CalendarCheck,
  Check,
  Crosshair,
  Flame,
  Gamepad2,
  Gift,
  Share2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { getTimeUntilWibMidnight } from '../utils/timeWib';
import { getAssetUrl } from '../data/collectibles';
import type { RetentionState } from '../types/retention';

interface MissionsModalProps {
  open: boolean;
  state: RetentionState;
  activeSeriesName: string;
  onClaimDaily: (key: 'plays' | 'skill' | 'share') => Promise<void>;
  onClaimWeekly: () => Promise<void>;
  onClose: () => void;
}

const STREAK_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export function MissionsModal({
  open,
  state,
  activeSeriesName,
  onClaimDaily,
  onClaimWeekly,
  onClose,
}: MissionsModalProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  if (!open) return null;

  const handleDaily = async (key: 'plays' | 'skill' | 'share') => {
    if (busyKey) return;
    setBusyKey(key);
    try {
      await onClaimDaily(key);
    } finally {
      setBusyKey(null);
    }
  };

  const handleWeekly = async () => {
    if (busyKey) return;
    setBusyKey('weekly');
    try {
      await onClaimWeekly();
    } finally {
      setBusyKey(null);
    }
  };

  const dailyMissions = [
    {
      key: 'plays' as const,
      title: 'Main 3× Hari Ini',
      desc: 'Turunkan capit 3 kali untuk menyelesaikan misi.',
      current: Math.min(3, state.dailyPlays),
      target: 3,
      claimed: state.dailyClaimedPlays,
      reward: '+1 CCoin Free',
      icon: Gamepad2,
      accent: 'text-sky-300',
    },
    {
      key: 'skill' as const,
      title: 'Bidikan Presisi',
      desc: 'Dapat minimal 1× Bidikan Bagus (+5%) atau Sempurna (+10%).',
      current: Math.min(1, state.dailySkillHits),
      target: 1,
      claimed: state.dailyClaimedSkill,
      reward: '+1 CCoin Free',
      icon: Crosshair,
      accent: 'text-emerald-300',
    },
    {
      key: 'share' as const,
      title: 'Pamer Poster Share',
      desc: 'Bagikan 1× poster hadiah, album, atau leaderboard.',
      current: Math.min(1, state.dailyShares),
      target: 1,
      claimed: state.dailyClaimedShare,
      reward: '+1 CCoin Free',
      icon: Share2,
      accent: 'text-pink-300',
    },
  ];

  const weeklyReady = state.weeklyCatches >= 5 && !state.weeklyRewardClaimed;
  const weeklyPct = Math.min(100, Math.round((state.weeklyCatches / 5) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:bg-black/75 sm:p-4 sm:backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/30 to-pink-500/30 text-amber-300">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Misi &amp; Play Streak</h2>
              <p className="text-[11px] text-slate-400">
                Reset harian GMT+7 dalam <strong className="text-cyan-300">{getTimeUntilWibMidnight()}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
            aria-label="Tutup misi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 1. Play Streak 7 Hari */}
          <section className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-500/10 via-slate-900/80 to-slate-900/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-amber-200">
                  <Flame className="h-4 w-4 text-amber-400" />
                  Play Streak 7 Hari
                </h3>
                <p className="text-[11px] text-slate-400">
                  {state.playedToday
                    ? `Hari ke-${state.streakDays} aktif! Besok main lagi untuk lanjutkan streak.`
                    : 'Main minimal 1× hari ini untuk menjaga & menaikkan streak!'}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                {state.streakDays}/7
              </span>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {STREAK_DAYS.map((day) => {
                const done = day <= state.streakDays;
                const isBonus3 = day === 3;
                const isBonus7 = day === 7;
                return (
                  <div
                    key={day}
                    className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center transition ${
                      done
                        ? 'border-amber-400/60 bg-amber-500/25 text-amber-100'
                        : isBonus7
                          ? 'border-pink-400/40 bg-pink-500/10 text-pink-200'
                          : isBonus3
                            ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200'
                            : 'border-white/10 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <span className="text-[9px] font-bold uppercase">H{day}</span>
                    {done ? (
                      <Check className="my-1 h-4 w-4 text-amber-300" />
                    ) : isBonus7 ? (
                      <Sparkles className="my-1 h-4 w-4 text-pink-300" />
                    ) : isBonus3 ? (
                      <Gift className="my-1 h-4 w-4 text-cyan-300" />
                    ) : (
                      <span className="my-1 text-xs">•</span>
                    )}
                    <span className="text-[9px] font-semibold leading-tight">
                      {isBonus7 ? '+3 & 90%' : isBonus3 ? '+1' : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Hadiah Emas Harian (universal sesuai tema seri) */}
          <section
            className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
              state.dailyGoldenAvailable
                ? 'border-yellow-400/45 bg-gradient-to-r from-yellow-500/15 via-amber-500/10 to-slate-900/90 shadow-[0_0_24px_rgba(250,204,21,0.12)]'
                : 'border-white/10 bg-slate-900/60 opacity-75'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  state.dailyGoldenAvailable
                    ? 'bg-yellow-400/20 text-yellow-300'
                    : 'bg-white/5 text-slate-500'
                }`}
              >
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-white">Hadiah Emas Harian</h3>
                <p className="text-[11px] text-slate-300">
                  {state.dailyGoldenAvailable
                    ? 'Tangkap hadiah emas berkilau di mesin untuk boost peluang Tier A+ (1×/hari)!'
                    : 'Sudah didapat hari ini. Kembali besok 00:00 WIB!'}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                state.dailyGoldenAvailable
                  ? 'bg-yellow-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-400'
              }`}
            >
              {state.dailyGoldenAvailable ? 'Aktif' : 'Selesai'}
            </span>
          </section>

          {/* 3. Misi Harian Ringan */}
          <section className="space-y-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-400">
              Misi Harian (Gratis CCoin)
            </h3>
            {dailyMissions.map((m) => {
              const Icon = m.icon;
              const ready = m.current >= m.target && !m.claimed;
              const pct = Math.round((m.current / m.target) * 100);
              return (
                <div
                  key={m.key}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 shrink-0 ${m.accent}`} />
                      <p className="truncate text-xs font-bold text-white">{m.title}</p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{m.desc}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            m.claimed
                              ? 'bg-emerald-400'
                              : ready
                                ? 'bg-cyan-400'
                                : 'bg-purple-400/80'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-slate-300">
                        {m.current}/{m.target}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready || busyKey !== null}
                    onClick={() => handleDaily(m.key)}
                    className={`flex shrink-0 items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-bold transition ${
                      m.claimed
                        ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                        : ready
                          ? 'animate-pulse cursor-pointer bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-lg hover:brightness-110 active:scale-95'
                          : 'border border-white/10 bg-slate-900/70 text-slate-400'
                    }`}
                  >
                    {!m.claimed && busyKey !== m.key && (
                      <img
                        src={getAssetUrl('/assets/ccoin-free.svg')}
                        alt=""
                        className="h-3.5 w-3.5 shrink-0"
                      />
                    )}
                    <span>
                      {m.claimed
                        ? 'Selesai ✓'
                        : busyKey === m.key
                          ? '...'
                          : ready
                            ? `Klaim ${m.reward.replace(' Free', '')}`
                            : m.reward.replace(' Free', '')}
                    </span>
                  </button>
                </div>
              );
            })}
          </section>

          {/* 4. Target Mingguan Kolektor */}
          <section className="rounded-2xl border border-purple-400/30 bg-gradient-to-br from-purple-500/15 via-slate-900/80 to-slate-950 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-purple-200">
                  <Trophy className="h-4 w-4 text-purple-300" />
                  Target Mingguan Kolektor
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Tangkap <strong>5 hadiah</strong> minggu ini → <strong>1 Medallion baru acak</strong> (Tier B/A) seri <em>{activeSeriesName}</em>.
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold text-purple-200">
                {Math.min(5, state.weeklyCatches)}/5
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all"
                style={{ width: `${weeklyPct}%` }}
              />
            </div>

            <button
              type="button"
              disabled={!weeklyReady || busyKey !== null}
              onClick={handleWeekly}
              className={`font-display mt-3 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                state.weeklyRewardClaimed
                  ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                  : weeklyReady
                    ? 'cursor-pointer bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 text-white shadow-lg shadow-purple-500/25 hover:brightness-110 active:scale-95'
                    : 'border border-white/10 bg-slate-900/70 text-slate-400'
              }`}
            >
              {state.weeklyRewardClaimed
                ? 'Hadiah Minggu Ini Sudah Diklaim ✓'
                : busyKey === 'weekly'
                  ? 'Membuka Hadiah...'
                  : weeklyReady
                    ? 'Klaim Medallion Baru!'
                    : `Tangkap ${Math.max(0, 5 - state.weeklyCatches)} hadiah lagi`}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
