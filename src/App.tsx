import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { WifiOff } from 'lucide-react';
import { ArcadeControls } from './components/ArcadeControls';
import { CapsuleRevealModal } from './components/CapsuleRevealModal';
import { ClawMachineScene, type GraphicsQuality } from './components/ClawMachineScene';
import { ConfettiBurst } from './components/ConfettiBurst';
import type { ClawPhase } from './components/ClawRig';
import { GameHud } from './components/GameHud';
import { MenuDrawer } from './components/MenuDrawer';
import { PityBonusModal } from './components/PityBonusModal';
import { SeriesPickerModal } from './components/SeriesPickerModal';
import { UsernameModal } from './components/UsernameModal';
import { usePwaInstall } from './hooks/usePwaInstall';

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
  getLatestActiveSeriesId,
  getPlayableSeries,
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
import { trackEvent } from './utils/analytics';
import { getTodayWibDateString } from './utils/timeWib';

const GUEST_TOKENS_KEY = 'capit-guest-tokens-v1';
const GUEST_RESET_DATE_KEY = 'capit-guest-reset-date-v1';

const getCapsuleCountForQuality = (q: GraphicsQuality) =>
  q === 'low' ? 14 : q === 'high' ? 27 : 18;

const readInitialGraphicsQuality = (): GraphicsQuality => {
  try {
    const saved = localStorage.getItem('capit-graphics-quality-v1');
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
  } catch {
    // Ignore storage access errors
  }
  return typeof window !== 'undefined' && window.innerWidth < 640 ? 'medium' : 'high';
};

export function App() {
  const [gameModeId, setGameModeId] = useState<GameModeId>('classic');
  const activeMode = GAME_MODES[gameModeId];
  const [activeSeriesId, setActiveSeriesId] = useState(() => getLatestActiveSeriesId());
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    readInitialGraphicsQuality()
  );
  const [capsules, setCapsules] = useState<CapsuleEntity[]>(() =>
    generateInitialCapsules(getCapsuleCountForQuality(readInitialGraphicsQuality()), getLatestActiveSeriesId())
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
  const [seriesPickerOpen, setSeriesPickerOpen] = useState(false);
  const hasShownSeriesPickerRef = useRef(false);
  const hasShownGuestPromptRef = useRef(false);
  const [retention, setRetention] = useState<RetentionState>(EMPTY_RETENTION_STATE);
  const { canInstallApp, promptInstall } = usePwaInstall();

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
  const [sceneReady, setSceneReady] = useState(false);
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && !navigator.onLine
  );
  const [confettiKey, setConfettiKey] = useState<number | null>(null);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (confettiKey === null) return;
    const timer = setTimeout(() => setConfettiKey(null), 2900);
    return () => clearTimeout(timer);
  }, [confettiKey]);
  const handleGraphicsQualityChange = useCallback(
    (q: GraphicsQuality) => {
      setGraphicsQuality(q);
      try {
        localStorage.setItem('capit-graphics-quality-v1', q);
      } catch {
        // Ignore storage access errors
      }
      setCapsules((prev) => {
        const target = getCapsuleCountForQuality(q);
        if (prev.length === target) return prev;
        return generateInitialCapsules(
          target,
          activeSeriesId,
          Boolean(user && retention.dailyGoldenAvailable)
        );
      });
    },
    [activeSeriesId, retention.dailyGoldenAvailable, user]
  );

  const handleAutoFallbackLow = useCallback(
    () => handleGraphicsQualityChange('low'),
    [handleGraphicsQualityChange]
  );
  const [statusText, setStatusText] = useState('');
  const [bonusBanner, setBonusBanner] = useState<{
    id: number;
    title: string;
    subtitle: string;
    tone: 'perfect' | 'great' | 'streak' | 'miss' | 'opening';
  } | null>(null);

  useEffect(() => {
    if (!statusText) return;
    const timer = setTimeout(() => setStatusText(''), 3200);
    return () => clearTimeout(timer);
  }, [statusText]);

  useEffect(() => {
    if (!bonusBanner || bonusBanner.tone === 'opening') return;
    const timer = setTimeout(() => setBonusBanner(null), 2200);
    return () => clearTimeout(timer);
  }, [bonusBanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (seriesPickerOpen) setSeriesPickerOpen(false);
      else if (missionsOpen) setMissionsOpen(false);
      else if (albumOpen) setAlbumOpen(false);
      else if (leaderboardOpen) setLeaderboardOpen(false);
      else if (saweriaModalOpen) setSaweriaModalOpen(false);
      else if (pityModalOpen) setPityModalOpen(false);
      else if (authModalOpen) setAuthModalOpen(false);
      else if (menuOpen) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    albumOpen,
    authModalOpen,
    leaderboardOpen,
    menuOpen,
    missionsOpen,
    pityModalOpen,
    saweriaModalOpen,
    seriesPickerOpen,
  ]);

  const keysRef = useRef<Set<string>>(new Set());
  const padRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const inputVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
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

    // 2. Claim daily +9 CAPIT CCoin Free if new GMT+7 day (creates wallet if first visit)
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
    setFreeTokens(claimedPayload?.free_tokens ?? (wallet?.free_tokens as number) ?? 9);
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
      if (!hasShownSeriesPickerRef.current && getPlayableSeries().length > 1) {
        hasShownSeriesPickerRef.current = true;
        setSeriesPickerOpen(true);
      }
      if (recoveredCatch) {
        // Keep recovery statusText
      } else if (claimedPayload?.claimed) {
        soundEngine.playCoin();
        setStatusText(
          `Selamat datang @${currentUsername}! +9 CCoin Free harian (GMT+7) telah ditambahkan!`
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
      const goldenAvail = Boolean(r.daily_golden_available);
      setRetention({
        streakDays: Number(r.streak_days ?? 0),
        playedToday: Boolean(r.played_today),
        dailyPlays: Number(r.daily_plays ?? 0),
        dailySkillHits: Number(r.daily_skill_hits ?? 0),
        dailyShares: Number(r.daily_shares ?? 0),
        dailyClaimedPlays: Boolean(r.daily_claimed_plays),
        dailyClaimedSkill: Boolean(r.daily_claimed_skill),
        dailyClaimedShare: Boolean(r.daily_claimed_share),
        dailyGoldenAvailable: goldenAvail,
        weeklyCatches: Number(r.weekly_catches ?? 0),
        weeklyRewardClaimed: Boolean(r.weekly_reward_claimed),
      });
      // Sinkronkan Telur Emas di mesin dengan status misi harian
      setCapsules((prev) => {
        if (!goldenAvail) {
          return prev.some((c) => c.isGolden)
            ? prev.map((c) => (c.isGolden ? { ...c, isGolden: false, shellColor: '#e6d5b8', accentColor: '#b45309' } : c))
            : prev;
        }
        if (prev.some((c) => c.isGolden) || Math.random() >= 0.5 || prev.length === 0) {
          return prev;
        }
        const pick = Math.floor(Math.random() * prev.length);
        return prev.map((c, idx) =>
          idx === pick ? { ...c, isGolden: true, shellColor: '#f59e0b', accentColor: '#fef08a' } : c
        );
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
      if (current) {
        syncUserData(current);
      } else if (!hasShownGuestPromptRef.current) {
        hasShownGuestPromptRef.current = true;
        setAuthModalOpen(true);
      }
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
        hasShownSeriesPickerRef.current = false;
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

    inputVectorRef.current.x = Math.max(-1, Math.min(1, x));
    inputVectorRef.current.z = Math.max(-1, Math.min(1, z));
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
      leaderboardOpen ||
      seriesPickerOpen ||
      menuOpen ||
      missionsOpen
    ) {
      return;
    }

    if (!user) {
      if (guestTokens <= 0) {
        setAuthModalOpen(true);
        trackEvent('guest_limit_reached', { source: 'drop_click' });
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
      trackEvent('play_claw', {
        series_id: activeSeriesId,
        is_guest: true,
        aim_bonus: aimBonus,
        pity_active: false,
      });
      if (aimBonus >= 10) {
        setBonusBanner({
          id: Date.now(),
          title: '🎯 BIDIKAN SEMPURNA!',
          subtitle: '+10% Peluang Tangkap',
          tone: 'perfect',
        });
      } else if (aimBonus >= 5) {
        setBonusBanner({
          id: Date.now(),
          title: '✨ BIDIKAN BAGUS!',
          subtitle: '+5% Peluang Tangkap',
          tone: 'great',
        });
      }
      return;
    }

    if (dropInFlightRef.current || resolvingTurn) return;

    // Logged-in user: prioritize free_tokens first, then paid_tokens
    if (freeTokens + paidTokens <= 0) {
      setSaweriaModalOpen(true);
      trackEvent('open_saweria', { source: 'empty_token' });
      setStatusText('Token habis! Top-up melalui Saweria.co untuk melanjutkan.');
      return;
    }

    usedPityOnCurrentTurnRef.current = pityBonusActive;
    const aimBonus = getAimBonusRef.current();

    if (supabaseCapit) {
      const epoch = authEpochRef.current;
      dropInFlightRef.current = true;
      supabaseCapit
        .rpc('use_token', { aim_bonus: aimBonus, target_series: activeSeriesId })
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
          trackEvent('play_claw', {
            series_id: activeSeriesId,
            is_guest: false,
            aim_bonus: aimBonus,
            pity_active: pityBonusActive,
          });
          if (res?.streak_bonus_pity) {
            trackEvent('streak_milestone', { day: 7 });
            setBonusBanner({
              id: Date.now(),
              title: '🎉 PLAY STREAK HARI 7!',
              subtitle: `+${res.streak_bonus_tokens ?? 3} CCoin Free & PITY 90%!`,
              tone: 'streak',
            });
          } else if ((res?.streak_bonus_tokens ?? 0) > 0) {
            trackEvent('streak_milestone', { day: 3 });
            setBonusBanner({
              id: Date.now(),
              title: '🔥 PLAY STREAK HARI 3!',
              subtitle: `Bonus +${res?.streak_bonus_tokens} CCoin Free!`,
              tone: 'streak',
            });
          } else {
            if (aimBonus >= 10) {
              setBonusBanner({
                id: Date.now(),
                title: '🎯 BIDIKAN SEMPURNA!',
                subtitle: pityBonusActive
                  ? 'Pity 90% + 10% (Maks 95%)'
                  : '+10% Peluang Tangkap',
                tone: 'perfect',
              });
            } else if (aimBonus >= 5) {
              setBonusBanner({
                id: Date.now(),
                title: '✨ BIDIKAN BAGUS!',
                subtitle: pityBonusActive
                  ? 'Pity 90% + 5% (95% Peluang!)'
                  : '+5% Peluang Tangkap',
                tone: 'great',
              });
            }
          }
        });
      return;
    }

    setDropSignal((s) => s + 1);
  }, [
    activeSeriesId,
    albumOpen,
    authModalOpen,
    clawPhase,
    freeTokens,
    guestTokens,
    leaderboardOpen,
    menuOpen,
    missionsOpen,
    paidTokens,
    pendingReveal,
    pityBonusActive,
    pityModalOpen,
    resolvingTurn,
    saweriaModalOpen,
    seriesPickerOpen,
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
      leaderboardOpen ||
      seriesPickerOpen ||
      menuOpen ||
      missionsOpen;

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
    activeSeriesId,
    albumOpen,
    authModalOpen,
    leaderboardOpen,
    menuOpen,
    missionsOpen,
    pityModalOpen,
    recomputeInput,
    saweriaModalOpen,
    seriesPickerOpen,
    triggerDrop,
    usernameModalOpen,
  ]);

  const handlePhaseChange = useCallback((phase: ClawPhase) => {
    if (phase !== 'idle') {
      dropInFlightRef.current = false;
    }
    setClawPhase(phase);
  }, []);

  const handleCapsuleWon = useCallback(
    (uid: string) => {
      if (turnCatchClaimedRef.current) return;
      if (user && !serverWillCatchRef.current) return;
      const wonCapsule = capsulesRef.current.find((c) => c.uid === uid);
      if (!wonCapsule) return;

      turnCatchClaimedRef.current = true;
      soundEngine.playWin();

      const removeWonCapsule = (goldenClaimedNow = false) => {
        setCapsules((prev) => {
          const canSpawnGolden =
            Boolean(user) && retention.dailyGoldenAvailable && !goldenClaimedNow;
          const remaining = prev
            .filter((c) => c.uid !== uid)
            .map((c) =>
              !canSpawnGolden && c.isGolden
                ? { ...c, isGolden: false, shellColor: '#e6d5b8', accentColor: '#b45309' }
                : c
            );
          if (remaining.length < 8) {
            const hasGolden = remaining.some((c) => c.isGolden);
            const spawnGoldenIdx =
              canSpawnGolden && !hasGolden && Math.random() < 0.5
                ? Math.floor(Math.random() * 6)
                : -1;
            const refill = Array.from({ length: 6 }, (_, i) =>
              createRandomCapsule(i, activeSeriesId, i === spawnGoldenIdx)
            );
            return [...remaining, ...refill];
          }
          return remaining;
        });
      };

      if (user && supabaseCapit) {
        const epoch = authEpochRef.current;
        const seriesAtWin = activeSeriesId;
        const client = supabaseCapit;
        setBonusBanner({
          id: Date.now(),
          title: '🎁 MEMBUKA HADIAH...',
          subtitle: 'Menyiapkan kejutanmu!',
          tone: 'opening',
        });
        setResolvingTurn(true);

        const attemptRecordCatch = (retryLeft: number) => {
          client
            .rpc('record_catch', {
              target_series: seriesAtWin,
            })
            .then(({ data, error }) => {
              if (epoch !== authEpochRef.current) return;
              if (error) {
                if (retryLeft > 0) {
                  setStatusText('Koneksi sempat terganggu, mencoba ulang menyimpan hadiah...');
                  setTimeout(() => attemptRecordCatch(retryLeft - 1), 900);
                  return;
                }
                setResolvingTurn(false);
                setBonusBanner(null);
                turnCatchClaimedRef.current = false;
                console.error('record_catch failed:', error);
                setStatusText(`Gagal mencatat hadiah: ${error.message}`);
                return;
              }
              setResolvingTurn(false);
              const res = data as {
                collectible_id?: string;
                used_golden?: boolean;
                weekly_catches?: number;
              } | null;
              removeWonCapsule(Boolean(res?.used_golden));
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
              if (res?.used_golden) {
                setBonusBanner({
                  id: Date.now(),
                  title: '✨ HADIAH EMAS HARIAN!',
                  subtitle: `Hadiah ${serverPrize.tier} dengan boost Tier A+!`,
                  tone: 'perfect',
                });
              } else {
                setBonusBanner(null);
              }
              if (res?.used_golden || serverPrize.tier === 'SSR') {
                setConfettiKey(Date.now());
                soundEngine.playJackpot();
              }
              const usedGolden = Boolean(res?.used_golden);
              const revealCapsule: CapsuleEntity = usedGolden
                ? { ...wonCapsule, isGolden: true, shellColor: '#f59e0b', accentColor: '#fef08a' }
                : wonCapsule.isGolden
                  ? {
                      ...wonCapsule,
                      isGolden: false,
                      shellColor: seriesAtWin === 'christmas-2026' ? '#ef4444' : '#e6d5b8',
                      accentColor: seriesAtWin === 'christmas-2026' ? '#fde047' : '#b45309',
                    }
                  : wonCapsule;
              setPendingReveal({ capsule: revealCapsule, prize: serverPrize });
              try {
                navigator.vibrate?.([20, 35, 20]);
              } catch {
                // Ignore vibrate errors
              }
              trackEvent('catch_prize', {
                series_id: seriesAtWin,
                tier: serverPrize.tier,
                is_golden: Boolean(res?.used_golden),
                is_guest: false,
              });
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
        };

        attemptRecordCatch(1);
      } else {
        removeWonCapsule();
        const rolledPrize = rollCollectibleOutcome(activeSeriesId, rarityRates);
        setResolvingTurn(false);
        setPendingReveal({ capsule: wonCapsule, prize: rolledPrize });
      }
    },
    [activeSeriesId, rarityRates, retention.dailyGoldenAvailable, user]
  );

  const handleAttemptFinished = useCallback(
    (grabbedSomething: boolean) => {
      if (grabbedSomething) {
        if (user && !serverWillCatchRef.current) return;
        if (user && supabaseCapit) setResolvingTurn(true);
        setTimeout(() => {
          if (!turnCatchClaimedRef.current) {
            const fallbackCapsule =
              capsulesRef.current.find((c) => !c.isGolden) ?? capsulesRef.current[0];
            if (fallbackCapsule) {
              handleCapsuleWon(fallbackCapsule.uid);
            } else {
              setResolvingTurn(false);
            }
          }
        }, 1200);
        return;
      }

      if (!user) {
        trackEvent('claw_miss', {
          series_id: activeSeriesId,
          pity_counter: 0,
          is_guest: true,
        });
        if (guestTokens <= 0) {
          trackEvent('guest_limit_reached', { source: 'after_miss' });
          setStatusText('Kesempatan tamu habis! Login untuk dapat 9 token gratis tiap hari.');
          setAuthModalOpen(true);
        } else {
          setBonusBanner({
            id: Date.now(),
            title: '😮 CAPIT LEPAS!',
            subtitle: 'Geser posisi & coba lagi!',
            tone: 'miss',
          });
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
      trackEvent('claw_miss', {
        series_id: activeSeriesId,
        pity_counter: nextPity,
        is_guest: false,
      });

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
              trackEvent('pity_bonus_triggered', { series_id: activeSeriesId });
              setPityModalOpen(true);
            }
          }
        });
      } else if (nextBonus) {
        trackEvent('pity_bonus_triggered', { series_id: activeSeriesId });
        setPityModalOpen(true);
      }

      if (freeTokens + paidTokens <= 0 && !nextBonus) {
        setSaweriaModalOpen(true);
        setStatusText('Token habis! Top-up di Saweria.co untuk lanjut.');
      } else {
        setBonusBanner({
          id: Date.now(),
          title: '😮 CAPIT LEPAS!',
          subtitle: `Pity counter: ${nextPity}/${pityThreshold}`,
          tone: 'miss',
        });
      }
    },
    [
      activeSeriesId,
      freeTokens,
      guestTokens,
      handleCapsuleWon,
      paidTokens,
      pityCounter,
      pityThreshold,
      user,
    ]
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

  const handleSalvageMedallion = async (
    seriesId: string,
    collectibleId: string
  ): Promise<boolean> => {
    if (!supabaseCapit || !user) return false;
    const epoch = authEpochRef.current;
    const { data, error } = await supabaseCapit.rpc('salvage_medallion', {
      target_series: seriesId,
      target_collectible_id: collectibleId,
    });
    if (epoch !== authEpochRef.current) return false;
    if (error) {
      setStatusText(`Gagal menukar: ${error.message}`);
      return false;
    }
    const res = data as {
      used?: number;
      used_capit?: number;
      used_trade?: number;
      reward_tokens?: number;
      free_tokens?: number;
    } | null;
    if (typeof res?.free_tokens === 'number') setFreeTokens(res.free_tokens);
    setOwnedItems((curr) => {
      const key = `${seriesId}:${collectibleId}`;
      const prev = curr[key];
      if (!prev) return curr;
      return {
        ...curr,
        [key]: {
          ...prev,
          quantity: Math.max(1, prev.quantity - (res?.used ?? 1)),
          capitQuantity: Math.max(0, prev.capitQuantity - (res?.used_capit ?? 0)),
          tradeQuantity: Math.max(0, prev.tradeQuantity - (res?.used_trade ?? 0)),
        },
      };
    });
    soundEngine.playCoin();
    trackEvent('salvage_medallion', { series_id: seriesId, collectible_id: collectibleId });
    setStatusText(`♻️ Berhasil ditukar! +${res?.reward_tokens ?? 1} CCoin Free.`);
    return true;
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
        trackEvent('redeem_capit', { reward_tokens: 5 });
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
    trackEvent('switch_series', { series_id: nextSeriesId });
    setActiveSeriesId(nextSeriesId);
    setCapsules(
      generateInitialCapsules(
        getCapsuleCountForQuality(graphicsQuality),
        nextSeriesId,
        Boolean(user && retention.dailyGoldenAvailable)
      )
    );
  };

  const handleLogout = async () => {
    if (!supabase) return;
    authEpochRef.current += 1;
    syncedUserIdRef.current = null;
    hasShownSeriesPickerRef.current = false;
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
    !leaderboardOpen &&
    !menuOpen &&
    !missionsOpen &&
    !seriesPickerOpen;

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#090714]">
      <ClawMachineScene
        seriesId={activeSeriesId}
        capsules={capsules}
        inputVectorRef={inputVectorRef}
        dropSignal={dropSignal}
        canPlay={canPlay}
        isDropping={clawPhase === 'dropping' || clawPhase === 'closing'}
        catchChance={catchChance}
        graphicsQuality={graphicsQuality}
        onAutoFallbackLow={handleAutoFallbackLow}
        serverWillCatch={user ? serverWillCatch : null}
        getAimBonusRef={getAimBonusRef}
        paused={
          albumOpen ||
          Boolean(pendingReveal) ||
          leaderboardOpen ||
          saweriaModalOpen ||
          menuOpen ||
          missionsOpen ||
          seriesPickerOpen ||
          authModalOpen ||
          usernameModalOpen ||
          pityModalOpen
        }
        onReadyChange={setSceneReady}
        onPhaseChange={handlePhaseChange}
        onCapsuleWon={handleCapsuleWon}
        onAttemptFinished={handleAttemptFinished}
      />

      {/* Compact Single-Row Top HUD */}
      <GameHud
        isLoggedIn={Boolean(user)}
        activeSeriesCode={SERIES_LIST.find((s) => s.id === activeSeriesId)?.code}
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
        isOffline={isOffline}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenSaweria={() => {
          trackEvent('open_saweria', { source: 'hud' });
          setSaweriaModalOpen(true);
        }}
        onOpenMissions={() => {
          trackEvent('open_missions', { source: 'hud' });
          setMissionsOpen(true);
        }}
      />

      {/* Small corner Offline indicator (PWA) */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-3 top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] z-30 flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-950/92 px-2.5 py-1 text-[10px] font-bold text-rose-100 shadow-lg sm:left-4 sm:top-[4.75rem]"
        >
          <WifiOff className="h-3 w-3 shrink-0 text-rose-300" />
          <span>Offline</span>
        </div>
      )}

      {/* Celebratory confetti for Daily Golden / Tier SSR */}
      {confettiKey !== null && <ConfettiBurst burstKey={confettiKey} />}

      {/* Auto-fading Status Toast at Top-Center below HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-24 z-[60] flex justify-center px-3 sm:top-20">
        {statusText && (() => {
          const isError = /gagal|habis|error|tidak dikenali|terganggu|belum tersedia|belum aktif/i.test(
            statusText
          );
          const isSuccess =
            !isError && /berhasil|selamat datang|diklaim|dipulihkan|ditambahkan|disimpan/i.test(statusText);
          return (
            <div
              className={`max-w-sm rounded-full border px-4 py-1.5 text-center text-[11px] font-medium shadow-lg sm:backdrop-blur-md ${
                isError
                  ? 'border-rose-400/60 bg-rose-950/92 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.28)] sm:bg-rose-950/85'
                  : isSuccess
                    ? 'border-emerald-400/60 bg-emerald-950/92 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.28)] sm:bg-emerald-950/85'
                    : 'border-white/15 bg-slate-950/95 text-slate-200 sm:bg-slate-950/85'
              }`}
            >
              {statusText}
            </div>
          );
        })()}
      </div>

      {/* Big Center-Screen Feedback Toast (Aim Bonus / Streak / Miss / Opening / Golden) */}
      {bonusBanner && (
        <div
          key={bonusBanner.id}
          className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center px-4 pb-16"
        >
          <div
            className={`animate-pop-in rounded-3xl border-2 px-7 py-4 text-center shadow-2xl sm:backdrop-blur-md ${
              bonusBanner.tone === 'perfect'
                ? 'border-yellow-300/85 bg-gradient-to-br from-amber-500/40 via-slate-950/92 to-orange-500/40 shadow-[0_0_50px_rgba(250,204,21,0.5)]'
                : bonusBanner.tone === 'great'
                  ? 'border-cyan-300/85 bg-gradient-to-br from-cyan-500/35 via-slate-950/92 to-emerald-500/35 shadow-[0_0_44px_rgba(34,211,238,0.45)]'
                  : bonusBanner.tone === 'miss'
                    ? 'border-rose-400/80 bg-gradient-to-br from-rose-500/35 via-slate-950/92 to-amber-500/30 shadow-[0_0_44px_rgba(244,63,94,0.45)]'
                    : bonusBanner.tone === 'opening'
                      ? 'border-purple-300/85 bg-gradient-to-br from-purple-500/35 via-slate-950/92 to-cyan-500/35 shadow-[0_0_44px_rgba(168,85,247,0.45)]'
                      : 'border-pink-300/85 bg-gradient-to-br from-pink-500/40 via-slate-950/92 to-amber-500/35 shadow-[0_0_52px_rgba(244,114,182,0.5)]'
            }`}
          >
            <p
              className={`font-display text-2xl font-bold tracking-wide sm:text-3xl ${
                bonusBanner.tone === 'perfect'
                  ? 'text-yellow-200'
                  : bonusBanner.tone === 'great'
                    ? 'text-cyan-200'
                    : bonusBanner.tone === 'miss'
                      ? 'text-rose-200'
                      : bonusBanner.tone === 'opening'
                        ? 'text-purple-200'
                        : 'text-pink-200'
              }`}
            >
              {bonusBanner.title}
            </p>
            <p className="mt-1 text-sm font-bold text-white sm:text-base">
              {bonusBanner.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* Slide-out Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        isLoggedIn={Boolean(user)}
        username={username}
        gameModeId={gameModeId}
        activeSeriesId={activeSeriesId}
        graphicsQuality={graphicsQuality}
        unlockedAnimalsCount={unlockedAnimalsCount}
        totalActiveAnimals={totalActiveAnimals}
        hasClaimableMission={
          (retention.dailyPlays >= 3 && !retention.dailyClaimedPlays) ||
          (retention.dailySkillHits >= 1 && !retention.dailyClaimedSkill) ||
          (retention.dailyShares >= 1 && !retention.dailyClaimedShare) ||
          (retention.weeklyCatches >= 5 && !retention.weeklyRewardClaimed)
        }
        muted={muted}
        canInstallApp={canInstallApp}
        onInstallApp={promptInstall}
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
        onGraphicsQualityChange={handleGraphicsQualityChange}
        onOpenMissions={() => {
          trackEvent('open_missions', { source: 'menu' });
          setMissionsOpen(true);
        }}
        onOpenAlbum={() => {
          trackEvent('open_album', { series_id: activeSeriesId });
          setAlbumOpen(true);
        }}
        onOpenLeaderboard={() => {
          trackEvent('open_leaderboard', { series_id: activeSeriesId });
          setLeaderboardOpen(true);
        }}
        onShuffleCapsules={() => {
          setCapsules(
            generateInitialCapsules(
              getCapsuleCountForQuality(graphicsQuality),
              activeSeriesId,
              Boolean(user && retention.dailyGoldenAvailable)
            )
          );
          setStatusText('Kapsul di dalam mesin telah diacak ulang!');
        }}
        onToggleMute={() => {
          soundEngine.muted = !muted;
          setMuted(!muted);
        }}
      />

      {/* Bottom Arcade Controls (Mobile Touch Optimized) */}
      <ArcadeControls
        disabled={!sceneReady || !canPlay || clawPhase !== 'idle' || resolvingTurn}
        buttonLabel={
          !sceneReady
            ? 'MEMUAT...'
            : clawPhase === 'dropping' || clawPhase === 'closing'
              ? 'TURUN...'
              : clawPhase !== 'idle' || resolvingTurn
                ? 'PROSES...'
                : (user ? freeTokens + paidTokens : guestTokens) <= 0
                  ? 'CCOIN HABIS'
                  : 'CAPIT!'
        }
        onVectorChange={(vec) => {
          padRef.current = vec;
          recomputeInput();
        }}
        onDrop={triggerDrop}
      />

      {/* Modals */}
      <CapsuleRevealModal
        capsule={pendingReveal?.capsule ?? null}
        prize={pendingReveal?.prize ?? null}
        isGuest={!user}
        username={username}
        onShared={() => {
          trackEvent('share_poster', { kind: 'reveal', series_id: activeSeriesId });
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
              trackEvent('claim_daily_mission', { mission_key: key });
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
              trackEvent('claim_weekly_reward', {
                series_id: wonSeries,
                tier: prize?.tier ?? 'unknown',
              });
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
            onSalvageMedallion={handleSalvageMedallion}
            onShared={() => {
              trackEvent('share_poster', { kind: 'album', series_id: activeSeriesId });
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
              trackEvent('share_poster', { kind: 'leaderboard', series_id: activeSeriesId });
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

      <SeriesPickerModal
        open={seriesPickerOpen}
        ownedItems={ownedItems}
        onSelect={(seriesId) => {
          setSeriesPickerOpen(false);
          handleSeriesChange(seriesId);
        }}
      />

      <PityBonusModal open={pityModalOpen} onClose={() => setPityModalOpen(false)} />
    </div>
  );
}

export default App;
