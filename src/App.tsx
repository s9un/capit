import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
} from 'lucide-react';
import { CapsuleRevealModal } from './components/CapsuleRevealModal';
import { ClawMachineScene } from './components/ClawMachineScene';
import type { ClawPhase } from './components/ClawRig';
import { GameHud } from './components/GameHud';
import { MenuDrawer } from './components/MenuDrawer';
import { PityBonusModal } from './components/PityBonusModal';
import { UsernameModal } from './components/UsernameModal';
import { VirtualJoystick } from './components/VirtualJoystick';

const AlbumModal = lazy(() =>
  import('./components/AlbumModal').then((m) => ({ default: m.AlbumModal }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal }))
);
const SaweriaModal = lazy(() =>
  import('./components/SaweriaModal').then((m) => ({ default: m.SaweriaModal }))
);
const MissionsModal = lazy(() =>
  import('./components/MissionsModal').then((m) => ({ default: m.MissionsModal }))
);
import { EMPTY_RETENTION_STATE, type RetentionState } from './types/retention';
import {
  CAPIT_LETTER_COLLECTIBLES,
  createRandomCapsule,
  DEFAULT_RARITY_RATES,
  generateInitialCapsules,
  getCollectiblesBySeries,
  GLOBAL_SERIES_ID,
  rollCollectibleOutcome,
  SERIES_LIST,
  type CapsuleEntity,
  type CollectibleItem,
  type OwnedCollectibleMeta,
  type RarityRatesConfig,
} from './data/collectibles';
import { GAME_MODES, type GameModeId } from './data/gameModes';
import { supabase, supabaseCapit } from './lib/supabase';
import { soundEngine } from './utils/sound';
import { getTodayWibDateString } from './utils/timeWib';

const GUEST_TOKENS_KEY = 'capit-guest-tokens-v1';
const GUEST_RESET_DATE_KEY = 'capit-guest-reset-date-v1';

export function App() {
  const [gameModeId, setGameModeId] = useState<GameModeId>('classic');
  const activeMode = GAME_MODES[gameModeId];
  const [activeSeriesId, setActiveSeriesId] = useState('archean-genesis');
  const [capsules, setCapsules] = useState<CapsuleEntity[]>(() =>
    generateInitialCapsules(18, 'archean-genesis')
  );

  // Guest tokens (max 3, resets daily at 00:00 AM GMT+7)
  const [guestTokens, setGuestTokens] = useState<number>(() => {
    try {
      const todayWib = getTodayWibDateString();
      const savedDate = localStorage.getItem(GUEST_RESET_DATE_KEY);
      if (savedDate !== todayWib) {
        localStorage.setItem(GUEST_RESET_DATE_KEY, todayWib);
        localStorage.setItem(GUEST_TOKENS_KEY, '3');
        return 3;
      }
      const raw = localStorage.getItem(GUEST_TOKENS_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        return Number.isFinite(parsed) ? Math.min(3, Math.max(0, Math.floor(parsed))) : 3;
      }
    } catch {
      // ignore
    }
    return 3;
  });

  // Logged-in user state & cloud balances
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [freeTokens, setFreeTokens] = useState(0);
  const [paidTokens, setPaidTokens] = useState(0);
  const [pityCounter, setPityCounter] = useState(0);
  const [pityBonusActive, setPityBonusActive] = useState(false);

  // Database-driven drop rate & catch config (Rule #5)
  const [rarityRates, setRarityRates] = useState<RarityRatesConfig>(DEFAULT_RARITY_RATES);
  const [dbCatchNormal, setDbCatchNormal] = useState<number | null>(null);
  const [dbCatchPity, setDbCatchPity] = useState<number | null>(null);
  const [pityThreshold, setPityThreshold] = useState<number>(10);

  // Owned items keyed by `${seriesId}:${collectibleId}` (logged-in users only)
  const [ownedItems, setOwnedItems] = useState<Record<string, OwnedCollectibleMeta>>({});

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [usernameModalOpen, setUsernameModalOpen] = useState(false);
  const [saweriaModalOpen, setSaweriaModalOpen] = useState(false);
  const [pityModalOpen, setPityModalOpen] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [retention, setRetention] = useState<RetentionState>(EMPTY_RETENTION_STATE);

  const [clawPhase, setClawPhase] = useState<ClawPhase>('idle');
  const [dropSignal, setDropSignal] = useState(0);
  const [serverWillCatch, setServerWillCatch] = useState<boolean | null>(null);
  const [resolvingTurn, setResolvingTurn] = useState(false);
  const dropInFlightRef = useRef(false);
  const turnCatchClaimedRef = useRef(true);
  const serverWillCatchRef = useRef<boolean | null>(null);
  const getAimBonusRef = useRef<() => number>(() => 0);
  const authEpochRef = useRef(0);
  const redeemingRef = useRef(false);
  const syncedUserIdRef = useRef<string | null>(null);
  const capsulesRef = useRef<CapsuleEntity[]>(capsules);
  useEffect(() => {
    capsulesRef.current = capsules;
  }, [capsules]);
  const [pendingReveal, setPendingReveal] = useState<{
    capsule: CapsuleEntity;
    prize: CollectibleItem;
  } | null>(null);

  const [muted, setMuted] = useState(false);
  const [statusText, setStatusText] = useState(
    'Mode Tamu (maks 3x main, chance 30%). Arahkan capit & tekan SPASI!'
  );

  useEffect(() => {
    if (!statusText) return;
    const timer = setTimeout(() => setStatusText(''), 3200);
    return () => clearTimeout(timer);
  }, [statusText]);

  const keysRef = useRef<Set<string>>(new Set());
  const padRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const [inputVector, setInputVector] = useState({ x: 0, z: 0 });
  const usedPityOnCurrentTurnRef = useRef(false);

  const catchChance = user
    ? pityBonusActive
      ? (dbCatchPity ?? activeMode.pityCatchChance)
      : (dbCatchNormal ?? activeMode.normalCatchChance)
    : activeMode.guestCatchChance;

  const totalActiveAnimals = useMemo(
    () => getCollectiblesBySeries(activeSeriesId).filter((i) => i.kind === 'animal').length,
    [activeSeriesId]
  );

  const unlockedAnimalsCount = useMemo(() => {
    const animals = getCollectiblesBySeries(activeSeriesId).filter((i) => i.kind === 'animal');
    return animals.filter((i) => (ownedItems[`${activeSeriesId}:${i.id}`]?.quantity ?? 0) > 0)
      .length;
  }, [activeSeriesId, ownedItems]);

  const activeSeriesRef = useRef(activeSeriesId);
  useEffect(() => {
    activeSeriesRef.current = activeSeriesId;
  }, [activeSeriesId]);

  // Persist guest token count only (Rule #2: guest prizes are NOT saved)
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_TOKENS_KEY, String(guestTokens));
    } catch {
      // ignore
    }
  }, [guestTokens, user]);

  // Load game_config from CAPIT schema (Rule #5)
  useEffect(() => {
    if (!supabaseCapit) return;
    supabaseCapit
      .from('game_config')
      .select(
        'catch_chance_normal, catch_chance_pity, pity_threshold, tier_c_chance, tier_b_chance, tier_a_chance, tier_ss_chance, tier_ssr_chance'
      )
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setDbCatchNormal(Number(data.catch_chance_normal));
        setDbCatchPity(Number(data.catch_chance_pity));
        setPityThreshold(Number(data.pity_threshold));
        setRarityRates({
          tierC: Number(data.tier_c_chance),
          tierB: Number(data.tier_b_chance),
          tierA: Number(data.tier_a_chance),
          tierSS: Number(data.tier_ss_chance),
          tierSSR: Number(data.tier_ssr_chance),
        });
      });
  }, []);

  // Sync shared profile (public.profiles), CAPIT wallet (capit.wallets), and collectibles
  const syncUserData = useCallback(async (loggedUser: User) => {
    if (!supabase || !supabaseCapit) return;
    if (syncedUserIdRef.current === loggedUser.id) return;
    syncedUserIdRef.current = loggedUser.id;
    const epoch = authEpochRef.current;

    // 1. Fetch shared profile in `public.profiles` (create if missing)
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', loggedUser.id)
      .maybeSingle();

    if (epoch !== authEpochRef.current) return;
    if (profileError) {
      syncedUserIdRef.current = null;
      console.error('Failed to fetch profile:', profileError);
      setStatusText(`Gagal memuat profil: ${profileError.message}`);
      return;
    }

    let profile = existingProfile;

    if (!profile) {
      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: loggedUser.id,
          email: loggedUser.email ?? null,
          avatar_url:
            (loggedUser.user_metadata?.avatar_url as string | undefined) ||
            (loggedUser.user_metadata?.picture as string | undefined) ||
            null,
        })
        .select('username')
        .maybeSingle();

      if (insertError) {
        syncedUserIdRef.current = null;
        console.error('Failed to create profile:', insertError);
        setStatusText(`Gagal membuat profil: ${insertError.message}`);
        return;
      }
      profile = inserted;
    }

    // 2. Claim daily +3 CAPIT CCoin Free if new GMT+7 day (creates wallet if first visit)
    const { data: claimData, error: claimError } = await supabaseCapit.rpc('claim_daily_tokens');
    if (claimError) {
      console.error('Failed to claim daily CAPIT tokens:', claimError);
    }
    const claimedPayload = claimData as {
      claimed?: boolean;
      free_tokens?: number;
      paid_tokens?: number;
    } | null;

    // 3. Fetch CAPIT wallet pity state
    const { data: wallet } = await supabaseCapit
      .from('wallets')
      .select('free_tokens, paid_tokens, pity_counter, pity_bonus_active, pending_plays, pending_catch')
      .eq('user_id', loggedUser.id)
      .maybeSingle();

    if (epoch !== authEpochRef.current) return;

    const currentUsername = (profile?.username as string | null) ?? null;
    setUsername(currentUsername);
    setFreeTokens(claimedPayload?.free_tokens ?? (wallet?.free_tokens as number) ?? 3);
    setPaidTokens(claimedPayload?.paid_tokens ?? (wallet?.paid_tokens as number) ?? 0);
    setPityCounter((wallet?.pity_counter as number) ?? 0);
    setPityBonusActive((wallet?.pity_bonus_active as boolean) ?? false);

    // Recover interrupted turn if browser closed mid-drop
    let recoveredCatch = false;
    if ((wallet?.pending_plays as number) > 0) {
      if (wallet?.pending_catch) {
        const { data: recData } = await supabaseCapit.rpc('record_catch', {
          target_series: activeSeriesRef.current,
        });
        if (epoch !== authEpochRef.current) return;
        const recRes = recData as { collectible_id?: string } | null;
        if (recRes?.collectible_id) {
          recoveredCatch = true;
          setPityCounter(0);
          setPityBonusActive(false);
          setStatusText('Hadiah tertunda dari sesi sebelumnya telah dipulihkan ke Album!');
        }
      } else {
        const { data: missData } = await supabaseCapit.rpc('record_miss');
        if (epoch !== authEpochRef.current) return;
        const missRes = missData as { pity_counter?: number; pity_bonus_active?: boolean } | null;
        if (missRes && typeof missRes.pity_counter === 'number') {
          setPityCounter(missRes.pity_counter);
        }
        if (missRes && typeof missRes.pity_bonus_active === 'boolean') {
          setPityBonusActive(missRes.pity_bonus_active);
        }
      }
    }

    // Always force username popup if user hasn't set a username yet (including after refresh)
    if (!currentUsername) {
      setUsernameModalOpen(true);
      setStatusText('Silakan buat username permanen terlebih dahulu.');
    } else {
      setUsernameModalOpen(false);
      if (recoveredCatch) {
        // Keep recovery statusText
      } else if (claimedPayload?.claimed) {
        soundEngine.playCoin();
        setStatusText(
          `Selamat datang @${currentUsername}! +3 CCoin Free harian (GMT+7) telah ditambahkan!`
        );
      } else {
        setStatusText(
          `Halo @${currentUsername}! Arahkan capit dengan WASD / Panah, lalu tekan SPASI!`
        );
      }
    }

    // 4. Fetch CAPIT collectibles (with capit vs trade provenance)
    const { data: rows } = await supabaseCapit
      .from('user_collectibles')
      .select(
        'series_id, collectible_id, quantity, capit_quantity, trade_quantity, traded_from_usernames'
      )
      .eq('user_id', loggedUser.id);

    if (epoch !== authEpochRef.current) return;

    // 5. Fetch retention state (Play Streak, Daily Missions, Daily Golden Egg, Weekly Milestone)
    const { data: retData } = await supabaseCapit.rpc('get_retention_state');
    if (epoch !== authEpochRef.current) return;
    if (retData) {
      const r = retData as Record<string, unknown>;
      setRetention({
        streakDays: Number(r.streak_days ?? 0),
        playedToday: Boolean(r.played_today),
        dailyPlays: Number(r.daily_plays ?? 0),
        dailySkillHits: Number(r.daily_skill_hits ?? 0),
        dailyShares: Number(r.daily_shares ?? 0),
        dailyClaimedPlays: Boolean(r.daily_claimed_plays),
        dailyClaimedSkill: Boolean(r.daily_claimed_skill),
        dailyClaimedShare: Boolean(r.daily_claimed_share),
        dailyGoldenAvailable: Boolean(r.daily_golden_available),
        weeklyCatches: Number(r.weekly_catches ?? 0),
        weeklyRewardClaimed: Boolean(r.weekly_reward_claimed),
      });
    }

    if (rows) {
      const map: Record<string, OwnedCollectibleMeta> = {};
      rows.forEach((r) => {
        map[`${r.series_id}:${r.collectible_id}`] = {
          quantity: (r.quantity as number) ?? 0,
          capitQuantity: (r.capit_quantity as number) ?? 0,
          tradeQuantity: (r.trade_quantity as number) ?? 0,
          tradedFromUsernames: (r.traded_from_usernames as string[]) ?? [],
        };
      });
      setOwnedItems(map);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) syncUserData(current);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser(next);
      if (next) {
        setAuthModalOpen(false);
        syncUserData(next);
      } else {
        authEpochRef.current += 1;
        syncedUserIdRef.current = null;
        setUsername(null);
        setFreeTokens(0);
        setPaidTokens(0);
        setPityCounter(0);
        setPityBonusActive(false);
        setOwnedItems({});
        setServerWillCatch(null);
        serverWillCatchRef.current = null;
        setResolvingTurn(false);
        dropInFlightRef.current = false;
        turnCatchClaimedRef.current = true;
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [syncUserData]);

  const recomputeInput = useCallback(() => {
    const keys = keysRef.current;
    let x = padRef.current.x;
    let z = padRef.current.z;

    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) z -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) z += 1;

    setInputVector({
      x: Math.max(-1, Math.min(1, x)),
      z: Math.max(-1, Math.min(1, z)),
    });
  }, []);

  const triggerDrop = useCallback(() => {
    if (
      clawPhase !== 'idle' ||
      resolvingTurn ||
      pendingReveal ||
      albumOpen ||
      authModalOpen ||
      usernameModalOpen ||
      saweriaModalOpen ||
      pityModalOpen ||
      leaderboardOpen
    ) {
      return;
    }

    if (!user) {
      if (guestTokens <= 0) {
        setAuthModalOpen(true);
        setStatusText('3x percobaan tamu habis! Silakan login dengan Google.');
        return;
      }
      const aimBonus = getAimBonusRef.current();
      setGuestTokens((t) => Math.max(0, t - 1));
      setServerWillCatch(null);
      serverWillCatchRef.current = null;
      turnCatchClaimedRef.current = false;
      usedPityOnCurrentTurnRef.current = false;
      setDropSignal((s) => s + 1);
      setStatusText(
        aimBonus >= 10
          ? '🎯 Bidikan Sempurna! (+10% peluang) Menurunkan capit...'
          : aimBonus >= 5
            ? '✨ Bidikan Bagus! (+5% peluang) Menurunkan capit...'
            : 'Menurunkan capit...'
      );
      return;
    }

    if (dropInFlightRef.current || resolvingTurn) return;

    // Logged-in user: prioritize free_tokens first, then paid_tokens
    if (freeTokens + paidTokens <= 0) {
      setSaweriaModalOpen(true);
      setStatusText('Token habis! Top-up melalui Saweria.co untuk melanjutkan.');
      return;
    }

    usedPityOnCurrentTurnRef.current = pityBonusActive;
    const aimBonus = getAimBonusRef.current();
    const dropLabel = pityBonusActive
      ? aimBonus > 0
        ? `PITY 90% + Bidikan +${aimBonus}%! Menurunkan capit...`
        : 'PITY BONUS 90% AKTIF! Menurunkan capit...'
      : aimBonus >= 10
        ? '🎯 Bidikan Sempurna! (+10% peluang) Menurunkan capit...'
        : aimBonus >= 5
          ? '✨ Bidikan Bagus! (+5% peluang) Menurunkan capit...'
          : 'Menurunkan capit...';

    if (supabaseCapit) {
      const epoch = authEpochRef.current;
      dropInFlightRef.current = true;
      supabaseCapit
        .rpc('use_token', { aim_bonus: aimBonus })
        .then(({ data, error }) => {
          if (epoch !== authEpochRef.current) {
            dropInFlightRef.current = false;
            return;
          }
          if (error) {
            dropInFlightRef.current = false;
            console.error('use_token failed:', error);
            setStatusText(`Gagal memakai token: ${error.message}`);
            return;
          }
          const res = data as {
            free_tokens?: number;
            paid_tokens?: number;
            will_catch?: boolean;
            streak_days?: number;
            streak_bonus_tokens?: number;
            streak_bonus_pity?: boolean;
            daily_plays?: number;
            daily_skill_hits?: number;
          } | null;
          if (res && typeof res.free_tokens === 'number' && typeof res.paid_tokens === 'number') {
            setFreeTokens(res.free_tokens);
            setPaidTokens(res.paid_tokens);
          }
          if (res) {
            setRetention((prev) => ({
              ...prev,
              streakDays:
                typeof res.streak_days === 'number' ? res.streak_days : prev.streakDays,
              playedToday: true,
              dailyPlays:
                typeof res.daily_plays === 'number' ? res.daily_plays : prev.dailyPlays + 1,
              dailySkillHits:
                typeof res.daily_skill_hits === 'number'
                  ? res.daily_skill_hits
                  : prev.dailySkillHits + (aimBonus >= 5 ? 1 : 0),
            }));
            if (res.streak_bonus_pity) {
              setPityBonusActive(true);
            }
          }
          const wc = typeof res?.will_catch === 'boolean' ? res.will_catch : false;
          setServerWillCatch(wc);
          serverWillCatchRef.current = wc;
          turnCatchClaimedRef.current = false;
          setDropSignal((s) => s + 1);
          if (res?.streak_bonus_pity) {
            setStatusText(
              `🎉 PLAY STREAK HARI 7! Bonus +${res.streak_bonus_tokens ?? 3} CCoin & PITY 90%!`
            );
          } else if ((res?.streak_bonus_tokens ?? 0) > 0) {
            setStatusText(
              `🔥 PLAY STREAK HARI 3! Bonus +${res?.streak_bonus_tokens} CCoin Free!`
            );
          } else {
            setStatusText(dropLabel);
          }
        });
      return;
    }

    setDropSignal((s) => s + 1);
    setStatusText(dropLabel);
  }, [
    albumOpen,
    authModalOpen,
    clawPhase,
    freeTokens,
    guestTokens,
    leaderboardOpen,
    paidTokens,
    pendingReveal,
    pityBonusActive,
    pityModalOpen,
    resolvingTurn,
    saweriaModalOpen,
    user,
    usernameModalOpen,
  ]);

  useEffect(() => {
    const anyModalOpen =
      albumOpen ||
      authModalOpen ||
      usernameModalOpen ||
      saweriaModalOpen ||
      pityModalOpen ||
      leaderboardOpen;

    if (anyModalOpen) {
      keysRef.current.clear();
      recomputeInput();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (!e.repeat) triggerDrop();
        return;
      }
      keysRef.current.add(e.code);
      recomputeInput();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      recomputeInput();
    };

    const onBlur = () => {
      keysRef.current.clear();
      recomputeInput();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    albumOpen,
    authModalOpen,
    leaderboardOpen,
    pityModalOpen,
    recomputeInput,
    saweriaModalOpen,
    triggerDrop,
    usernameModalOpen,
  ]);

  const handlePhaseChange = useCallback((phase: ClawPhase) => {
    if (phase !== 'idle') {
      dropInFlightRef.current = false;
    }
    setClawPhase(phase);
    if (phase === 'closing') setStatusText('Mencengkeram kapsul...');
    else if (phase === 'lifting') setStatusText('Mengangkat ke atas...');
    else if (phase === 'returning') setStatusText('Menuju Drop Zone...');
    else if (phase === 'releasing') setStatusText('Melepaskan...');
  }, []);

  const handleCapsuleWon = useCallback(
    (uid: string) => {
      if (turnCatchClaimedRef.current) return;
      if (user && !serverWillCatchRef.current) return;
      const wonCapsule = capsulesRef.current.find((c) => c.uid === uid);
      if (!wonCapsule) return;

      turnCatchClaimedRef.current = true;
      soundEngine.playWin();

      const removeWonCapsule = () => {
        setCapsules((prev) => {
          const remaining = prev.filter((c) => c.uid !== uid);
          if (remaining.length < 8) {
            const refill = Array.from({ length: 6 }, (_, i) =>
              createRandomCapsule(i, activeSeriesId)
            );
            return [...remaining, ...refill];
          }
          return remaining;
        });
      };

      if (user && supabaseCapit) {
        const epoch = authEpochRef.current;
        const seriesAtWin = activeSeriesId;
        setStatusText('Kapsul masuk Drop Zone! Membuka hadiah...');
        setResolvingTurn(true);
        supabaseCapit
          .rpc('record_catch', {
            target_series: seriesAtWin,
            is_golden: Boolean(wonCapsule.isGolden),
          })
          .then(({ data, error }) => {
            if (epoch !== authEpochRef.current) return;
            setResolvingTurn(false);
            if (error) {
              turnCatchClaimedRef.current = false;
              console.error('record_catch failed:', error);
              setStatusText(`Gagal mencatat hadiah: ${error.message}`);
              return;
            }
            removeWonCapsule();
            const res = data as {
              collectible_id?: string;
              used_golden?: boolean;
              weekly_catches?: number;
            } | null;
            const pool = [...getCollectiblesBySeries(seriesAtWin), ...CAPIT_LETTER_COLLECTIBLES];
            const serverPrize = res?.collectible_id
              ? pool.find((item) => item.id === res.collectible_id)
              : undefined;
            if (!serverPrize) {
              setStatusText('Hadiah tidak dikenali dari server. Silakan refresh halaman.');
              return;
            }
            setPityCounter(0);
            setPityBonusActive(false);
            setRetention((prev) => ({
              ...prev,
              dailyGoldenAvailable: res?.used_golden ? false : prev.dailyGoldenAvailable,
              weeklyCatches:
                typeof res?.weekly_catches === 'number'
                  ? res.weekly_catches
                  : prev.weeklyCatches + 1,
            }));
            setPendingReveal({ capsule: wonCapsule, prize: serverPrize });
            setStatusText(
              res?.used_golden
                ? `✨ TELUR EMAS HARIAN! Hadiah ${serverPrize.tier} dengan boost Tier A+!`
                : `Kapsul masuk Drop Zone! Buka untuk melihat hadiah ${serverPrize.tier}.`
            );
            if (serverPrize.kind !== 'zonk') {
              const key = `${serverPrize.seriesId}:${serverPrize.id}`;
              setOwnedItems((curr) => {
                const prevMeta = curr[key] ?? {
                  quantity: 0,
                  capitQuantity: 0,
                  tradeQuantity: 0,
                  tradedFromUsernames: [],
                };
                return {
                  ...curr,
                  [key]: {
                    ...prevMeta,
                    quantity: prevMeta.quantity + 1,
                    capitQuantity: prevMeta.capitQuantity + 1,
                  },
                };
              });
            }
          });
      } else {
        removeWonCapsule();
        const rolledPrize = rollCollectibleOutcome(activeSeriesId, rarityRates);
        setResolvingTurn(false);
        setPendingReveal({ capsule: wonCapsule, prize: rolledPrize });
        setStatusText('Mode Tamu: kapsul terbuka (hadiah tamu tidak disimpan ke akun).');
      }
    },
    [activeSeriesId, rarityRates, user]
  );

  const handleAttemptFinished = useCallback(
    (grabbedSomething: boolean) => {
      if (grabbedSomething) {
        if (user && !serverWillCatchRef.current) return;
        if (user && supabaseCapit) setResolvingTurn(true);
        setTimeout(() => {
          if (!turnCatchClaimedRef.current) {
            if (capsulesRef.current[0]) {
              handleCapsuleWon(capsulesRef.current[0].uid);
            } else {
              setResolvingTurn(false);
            }
          }
        }, 1200);
        return;
      }

      if (!user) {
        if (guestTokens <= 0) {
          setStatusText('Kesempatan tamu habis! Login untuk dapat 3 token gratis tiap hari.');
          setAuthModalOpen(true);
        } else {
          setStatusText('Capit lepas! Geser posisi dan coba lagi.');
        }
        return;
      }

      // Logged-in Pity System: 10x fail -> 90% bonus on next play
      let nextPity = pityCounter + 1;
      let nextBonus = false;

      if (usedPityOnCurrentTurnRef.current) {
        nextPity = 0;
        nextBonus = false;
      } else if (nextPity >= pityThreshold) {
        nextBonus = true;
      }

      setPityCounter(nextPity);
      setPityBonusActive(nextBonus);

      if (supabaseCapit) {
        const epoch = authEpochRef.current;
        setResolvingTurn(true);
        supabaseCapit.rpc('record_miss').then(({ data, error }) => {
          if (epoch !== authEpochRef.current) return;
          setResolvingTurn(false);
          if (error) {
            console.error('record_miss failed:', error);
            return;
          }
          const res = data as { pity_counter?: number; pity_bonus_active?: boolean } | null;
          if (res && typeof res.pity_counter === 'number') {
            setPityCounter(res.pity_counter);
          }
          if (res && typeof res.pity_bonus_active === 'boolean') {
            setPityBonusActive(res.pity_bonus_active);
            if (res.pity_bonus_active) {
              setPityModalOpen(true);
            }
          }
        });
      } else if (nextBonus) {
        setPityModalOpen(true);
      }

      if (freeTokens + paidTokens <= 0 && !nextBonus) {
        setSaweriaModalOpen(true);
        setStatusText('Token habis! Top-up di Saweria.co untuk lanjut.');
      } else {
        setStatusText(`Capit lepas! Pity counter: ${nextPity}/${pityThreshold}`);
      }
    },
    [freeTokens, guestTokens, handleCapsuleWon, paidTokens, pityCounter, pityThreshold, user]
  );

  const handleSaveUsername = async (newUsername: string): Promise<string | null> => {
    if (!supabase || !user) return 'Belum login';
    const cleaned = newUsername.toLowerCase().replace(/[^a-z0-9]/g, '');
    const { data, error } = await supabase.rpc('set_username', { new_username: cleaned });
    if (error) {
      if (error.message.includes('duplicate') || error.message.includes('unique')) {
        return 'Username sudah dipakai pemain lain, coba yang lain.';
      }
      return error.message;
    }
    setUsername((data as string) || cleaned);
    setUsernameModalOpen(false);
    setStatusText(`Username "${cleaned}" berhasil disimpan!`);
    return null;
  };

  const handleRecycleDuplicates = async (seriesId: string, tier: 'B' | 'A' | 'SS' | 'SSR') => {
    if (!supabaseCapit || !user) return;
    const epoch = authEpochRef.current;
    const { data, error } = await supabaseCapit.rpc('recycle_duplicates', {
      target_series: seriesId,
      target_tier: tier,
    });
    if (epoch !== authEpochRef.current) return;
    if (error) {
      setStatusText(`Gagal recycle: ${error.message}`);
      return;
    }
    const res = data as {
      reward_tokens?: number;
      free_tokens?: number;
      consumed?: Array<{
        collectible_id: string;
        used: number;
        used_capit?: number;
        used_trade?: number;
      }>;
    } | null;
    if (typeof res?.free_tokens === 'number') setFreeTokens(res.free_tokens);
    if (Array.isArray(res?.consumed)) {
      setOwnedItems((curr) => {
        const next = { ...curr };
        res.consumed?.forEach((c) => {
          const key = `${seriesId}:${c.collectible_id}`;
          const prev = next[key];
          if (!prev) return;
          next[key] = {
            ...prev,
            quantity: Math.max(1, prev.quantity - c.used),
            capitQuantity: Math.max(0, prev.capitQuantity - (c.used_capit ?? 0)),
            tradeQuantity: Math.max(0, prev.tradeQuantity - (c.used_trade ?? 0)),
          };
        });
        return next;
      });
    }
    soundEngine.playCoin();
    setStatusText(`♻️ Recycle Tier ${tier} berhasil! +${res?.reward_tokens ?? 1} CCoin Free!`);
  };

  const handleRedeemCapit = async (_seriesId?: string) => {
    if (!supabaseCapit || !user || redeemingRef.current) return;
    const epoch = authEpochRef.current;
    redeemingRef.current = true;
    try {
      const { data, error } = await supabaseCapit.rpc('redeem_capit', {
        target_series: GLOBAL_SERIES_ID,
      });
      if (epoch !== authEpochRef.current) return;
      if (error) {
        setStatusText(`Gagal menukar CAPIT: ${error.message}`);
        return;
      }
      if (typeof data === 'number') {
        soundEngine.playCoin();
        setFreeTokens(data);
        setOwnedItems((curr) => {
          const copy = { ...curr };
          (['C', 'A', 'P', 'I', 'T'] as const).forEach((ltr) => {
            const k = `${GLOBAL_SERIES_ID}:letter-${ltr}`;
            const prevMeta = copy[k];
            if (prevMeta) {
              copy[k] = {
                ...prevMeta,
                quantity: Math.max(0, prevMeta.quantity - 1),
                capitQuantity: Math.max(0, prevMeta.capitQuantity - 1),
                tradeQuantity:
                  prevMeta.capitQuantity > 0
                    ? prevMeta.tradeQuantity
                    : Math.max(0, prevMeta.tradeQuantity - 1),
              };
            }
          });
          return copy;
        });
        setStatusText('Berhasil menukar CAPIT dengan CCoin Free!');
      }
    } finally {
      redeemingRef.current = false;
    }
  };

  const handleSeriesChange = (nextSeriesId: string) => {
    const info = SERIES_LIST.find((s) => s.id === nextSeriesId);
    if (!info || !info.isActive) {
      setStatusText('Seri ini akan hadir bulan depan!');
      return;
    }
    setActiveSeriesId(nextSeriesId);
    setCapsules(generateInitialCapsules(18, nextSeriesId));
  };

  const handleLogout = async () => {
    if (!supabase) return;
    authEpochRef.current += 1;
    syncedUserIdRef.current = null;
    await supabase.auth.signOut();
    setUser(null);
    setUsername(null);
    setFreeTokens(0);
    setPaidTokens(0);
    setPityCounter(0);
    setPityBonusActive(false);
    setOwnedItems({});
    setServerWillCatch(null);
    serverWillCatchRef.current = null;
    setResolvingTurn(false);
    dropInFlightRef.current = false;
    turnCatchClaimedRef.current = true;
    setStatusText('Keluar berhasil. Kembali ke mode tamu.');
  };

  // Allow claw movement/drop whenever no modal is open; token checks happen in triggerDrop()
  const canPlay =
    !resolvingTurn &&
    !pendingReveal &&
    !albumOpen &&
    !authModalOpen &&
    !usernameModalOpen &&
    !saweriaModalOpen &&
    !pityModalOpen &&
    !leaderboardOpen;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#090714]">
      <ClawMachineScene
        seriesId={activeSeriesId}
        capsules={capsules}
        inputVector={inputVector}
        dropSignal={dropSignal}
        canPlay={canPlay}
        isDropping={clawPhase === 'dropping' || clawPhase === 'closing'}
        catchChance={catchChance}
        serverWillCatch={user ? serverWillCatch : null}
        getAimBonusRef={getAimBonusRef}
        paused={
          albumOpen ||
          Boolean(pendingReveal) ||
          leaderboardOpen ||
          saweriaModalOpen ||
          menuOpen ||
          missionsOpen ||
          authModalOpen ||
          usernameModalOpen ||
          pityModalOpen
        }
        onPhaseChange={handlePhaseChange}
        onCapsuleWon={handleCapsuleWon}
        onAttemptFinished={handleAttemptFinished}
      />

      {/* Compact Single-Row Top HUD */}
      <GameHud
        isLoggedIn={Boolean(user)}
        freeTokens={freeTokens}
        paidTokens={paidTokens}
        guestTokens={guestTokens}
        pityBonusActive={pityBonusActive}
        pityCounter={pityCounter}
        pityThreshold={pityThreshold}
        hasClaimableMission={
          (retention.dailyPlays >= 3 && !retention.dailyClaimedPlays) ||
          (retention.dailySkillHits >= 1 && !retention.dailyClaimedSkill) ||
          (retention.dailyShares >= 1 && !retention.dailyClaimedShare) ||
          (retention.weeklyCatches >= 5 && !retention.weeklyRewardClaimed)
        }
        onOpenMenu={() => setMenuOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenSaweria={() => setSaweriaModalOpen(true)}
        onOpenMissions={() => setMissionsOpen(true)}
      />

      {/* Auto-fading Status Toast at Top-Center below HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center px-3 sm:top-20">
        {statusText && (
          <div className="max-w-sm rounded-full border border-white/15 bg-slate-950/85 px-4 py-1.5 text-center text-[11px] text-slate-200 shadow-lg backdrop-blur-md">
            {statusText}
          </div>
        )}
      </div>

      {/* Slide-out Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        isLoggedIn={Boolean(user)}
        username={username}
        gameModeId={gameModeId}
        activeSeriesId={activeSeriesId}
        unlockedAnimalsCount={unlockedAnimalsCount}
        totalActiveAnimals={totalActiveAnimals}
        hasClaimableMission={
          (retention.dailyPlays >= 3 && !retention.dailyClaimedPlays) ||
          (retention.dailySkillHits >= 1 && !retention.dailyClaimedSkill) ||
          (retention.dailyShares >= 1 && !retention.dailyClaimedShare) ||
          (retention.weeklyCatches >= 5 && !retention.weeklyRewardClaimed)
        }
        muted={muted}
        onClose={() => setMenuOpen(false)}
        onLogout={handleLogout}
        onOpenAuth={() => setAuthModalOpen(true)}
        onGameModeChange={(id) => {
          if (GAME_MODES[id].isAvailable) {
            setGameModeId(id);
          } else {
            setStatusText(`${GAME_MODES[id].name} akan hadir pada update berikutnya!`);
          }
        }}
        onSeriesChange={handleSeriesChange}
        onOpenMissions={() => setMissionsOpen(true)}
        onOpenAlbum={() => setAlbumOpen(true)}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
        onShuffleCapsules={() => {
          setCapsules(generateInitialCapsules(18, activeSeriesId));
          setStatusText('Kapsul di dalam mesin telah diacak ulang!');
        }}
        onToggleMute={() => {
          soundEngine.muted = !muted;
          setMuted(!muted);
        }}
      />

      {/* Bottom Arcade Controls (Mobile Touch Optimized) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex items-end justify-center px-3 sm:bottom-4 sm:px-4">
        <div className="pointer-events-auto touch-none flex items-center gap-8 rounded-3xl border border-purple-400/30 bg-gradient-to-b from-slate-900/90 to-slate-950/95 px-5 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.65),0_0_25px_rgba(168,85,247,0.2)] backdrop-blur-md sm:gap-7 sm:px-6 sm:py-3.5">
          {/* Mobile: Virtual Analog Joystick 360° */}
          <div className="sm:hidden">
            <VirtualJoystick
              disabled={clawPhase !== 'idle'}
              onChange={(vec) => {
                padRef.current = vec;
                recomputeInput();
              }}
            />
          </div>

          {/* Desktop: Classic D-Pad + Keyboard */}
          <div className="hidden grid-cols-3 gap-1.5 sm:grid">
            <div />
            <button
              onPointerDown={() => {
                padRef.current = { x: 0, z: -1 };
                recomputeInput();
              }}
              onPointerUp={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              onPointerLeave={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
              aria-label="Maju"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />

            <button
              onPointerDown={() => {
                padRef.current = { x: -1, z: 0 };
                recomputeInput();
              }}
              onPointerUp={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              onPointerLeave={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
              aria-label="Kiri"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onPointerDown={() => {
                padRef.current = { x: 0, z: 1 };
                recomputeInput();
              }}
              onPointerUp={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              onPointerLeave={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
              aria-label="Mundur"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              onPointerDown={() => {
                padRef.current = { x: 1, z: 0 };
                recomputeInput();
              }}
              onPointerUp={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              onPointerLeave={() => {
                padRef.current = { x: 0, z: 0 };
                recomputeInput();
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
              aria-label="Kanan"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={triggerDrop}
            disabled={clawPhase !== 'idle'}
            className="font-display flex h-16 min-w-32 items-center justify-center rounded-2xl border-b-4 border-rose-800 bg-gradient-to-b from-pink-400 via-pink-500 to-rose-600 px-6 text-lg font-bold tracking-wider text-white shadow-[0_0_28px_rgba(236,72,153,0.5)] transition hover:brightness-110 active:translate-y-1 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {clawPhase === 'idle' ? 'CAPIT!' : 'PROSES...'}
          </button>
        </div>
      </div>

      {/* Modals */}
      <CapsuleRevealModal
        capsule={pendingReveal?.capsule ?? null}
        prize={pendingReveal?.prize ?? null}
        isGuest={!user}
        username={username}
        onShared={() => {
          if (!user || !supabaseCapit) return;
          supabaseCapit.rpc('record_share').then(() => {
            setRetention((prev) => ({ ...prev, dailyShares: prev.dailyShares + 1 }));
          });
        }}
        onClose={() => setPendingReveal(null)}
      />

      <Suspense fallback={null}>
        {missionsOpen && user && (
          <MissionsModal
            open={missionsOpen}
            state={retention}
            activeSeriesName={
              SERIES_LIST.find((s) => s.id === activeSeriesId)?.name ?? activeSeriesId
            }
            onClaimDaily={async (key) => {
              if (!supabaseCapit) return;
              const { data, error } = await supabaseCapit.rpc('claim_daily_mission', {
                mission_key: key,
              });
              if (error) {
                setStatusText(`Gagal klaim misi: ${error.message}`);
                return;
              }
              const res = data as { free_tokens?: number } | null;
              if (typeof res?.free_tokens === 'number') setFreeTokens(res.free_tokens);
              setRetention((prev) => ({
                ...prev,
                dailyClaimedPlays: key === 'plays' ? true : prev.dailyClaimedPlays,
                dailyClaimedSkill: key === 'skill' ? true : prev.dailyClaimedSkill,
                dailyClaimedShare: key === 'share' ? true : prev.dailyClaimedShare,
              }));
              soundEngine.playCoin();
              setStatusText('🎉 Hadiah misi diklaim! +1 CCoin Free ditambahkan.');
            }}
            onClaimWeekly={async () => {
              if (!supabaseCapit) return;
              const { data, error } = await supabaseCapit.rpc('claim_weekly_reward', {
                target_series: activeSeriesId,
              });
              if (error) {
                setStatusText(`Gagal klaim hadiah mingguan: ${error.message}`);
                return;
              }
              const res = data as { collectible_id?: string; series_id?: string } | null;
              const wonSeries = res?.series_id ?? activeSeriesId;
              const prize = getCollectiblesBySeries(wonSeries).find(
                (i) => i.id === res?.collectible_id
              );
              setRetention((prev) => ({ ...prev, weeklyRewardClaimed: true }));
              if (prize) {
                const key = `${wonSeries}:${prize.id}`;
                setOwnedItems((curr) => {
                  const prevMeta = curr[key] ?? {
                    quantity: 0,
                    capitQuantity: 0,
                    tradeQuantity: 0,
                    tradedFromUsernames: [],
                  };
                  return {
                    ...curr,
                    [key]: {
                      ...prevMeta,
                      quantity: prevMeta.quantity + 1,
                      capitQuantity: prevMeta.capitQuantity + 1,
                    },
                  };
                });
                setMissionsOpen(false);
                setPendingReveal({
                  capsule: {
                    uid: `weekly-${Date.now()}`,
                    seriesId: wonSeries,
                    position: [0, 0, 0],
                    shellColor: '#eab308',
                    accentColor: '#22d3ee',
                    isGolden: true,
                  },
                  prize,
                });
                soundEngine.playWin();
              }
            }}
            onClose={() => setMissionsOpen(false)}
          />
        )}

        {albumOpen && (
          <AlbumModal
            open={albumOpen}
            activeSeriesId={activeSeriesId}
            ownedItems={ownedItems}
            isLoggedIn={Boolean(user)}
            username={username}
            onRedeemCapit={handleRedeemCapit}
            onRecycleDuplicates={handleRecycleDuplicates}
            onShared={() => {
              if (!user || !supabaseCapit) return;
              supabaseCapit.rpc('record_share').then(() => {
                setRetention((prev) => ({ ...prev, dailyShares: prev.dailyShares + 1 }));
              });
            }}
            onClose={() => setAlbumOpen(false)}
          />
        )}

        {leaderboardOpen && (
          <LeaderboardModal
            open={leaderboardOpen}
            activeSeriesId={activeSeriesId}
            currentUsername={username}
            onShared={() => {
              if (!user || !supabaseCapit) return;
              supabaseCapit.rpc('record_share').then(() => {
                setRetention((prev) => ({ ...prev, dailyShares: prev.dailyShares + 1 }));
              });
            }}
            onClose={() => setLeaderboardOpen(false)}
          />
        )}

        {authModalOpen && (
          <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
        )}

        {saweriaModalOpen && (
          <SaweriaModal
            open={saweriaModalOpen}
            username={username}
            onClose={() => setSaweriaModalOpen(false)}
          />
        )}
      </Suspense>

      <UsernameModal open={usernameModalOpen} onSave={handleSaveUsername} />

      <PityBonusModal open={pityModalOpen} onClose={() => setPityModalOpen(false)} />
    </div>
  );
}

export default App;
