import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Crown,
  Flame,
  Layers,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CapsuleRevealModal } from './components/CapsuleRevealModal';
import { ClawMachineScene } from './components/ClawMachineScene';
import type { ClawPhase } from './components/ClawRig';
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
import { getTimeUntilWibMidnight, getTodayWibDateString } from './utils/timeWib';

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

  const [clawPhase, setClawPhase] = useState<ClawPhase>('idle');
  const [dropSignal, setDropSignal] = useState(0);
  const [serverWillCatch, setServerWillCatch] = useState<boolean | null>(null);
  const [resolvingTurn, setResolvingTurn] = useState(false);
  const dropInFlightRef = useRef(false);
  const turnCatchClaimedRef = useRef(true);
  const serverWillCatchRef = useRef<boolean | null>(null);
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
      setGuestTokens((t) => Math.max(0, t - 1));
      setServerWillCatch(null);
      serverWillCatchRef.current = null;
      turnCatchClaimedRef.current = false;
      usedPityOnCurrentTurnRef.current = false;
      setDropSignal((s) => s + 1);
      setStatusText('Menurunkan capit...');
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

    if (supabaseCapit) {
      const epoch = authEpochRef.current;
      dropInFlightRef.current = true;
      supabaseCapit
        .rpc('use_token')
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
          } | null;
          if (res && typeof res.free_tokens === 'number' && typeof res.paid_tokens === 'number') {
            setFreeTokens(res.free_tokens);
            setPaidTokens(res.paid_tokens);
          }
          const wc = typeof res?.will_catch === 'boolean' ? res.will_catch : false;
          setServerWillCatch(wc);
          serverWillCatchRef.current = wc;
          turnCatchClaimedRef.current = false;
          setDropSignal((s) => s + 1);
          setStatusText(
            pityBonusActive
              ? 'PITY BONUS 90% AKTIF! Menurunkan capit...'
              : 'Menurunkan capit...'
          );
        });
      return;
    }

    setDropSignal((s) => s + 1);
    setStatusText(
      pityBonusActive
        ? 'PITY BONUS 90% AKTIF! Menurunkan capit...'
        : 'Menurunkan capit...'
    );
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
          .rpc('record_catch', { target_series: seriesAtWin })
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
            const res = data as { collectible_id?: string } | null;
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
            setPendingReveal({ capsule: wonCapsule, prize: serverPrize });
            setStatusText(`Kapsul masuk Drop Zone! Buka untuk melihat hadiah ${serverPrize.tier}.`);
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
        paused={
          albumOpen ||
          Boolean(pendingReveal) ||
          leaderboardOpen ||
          saweriaModalOpen ||
          menuOpen ||
          authModalOpen ||
          usernameModalOpen ||
          pityModalOpen
        }
        onPhaseChange={handlePhaseChange}
        onCapsuleWon={handleCapsuleWon}
        onAttemptFinished={handleAttemptFinished}
      />

      {/* Compact Single-Row Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Hamburger Menu + Brand (+ Login if guest) */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setMenuOpen(true)}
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

          {!user && (
            <button
              onClick={() => setAuthModalOpen(true)}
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
              user
                ? `CCoin Free: ${freeTokens} | CCoin Paid: ${paidTokens} • Reset harian GMT+7 dalam ${getTimeUntilWibMidnight()}`
                : `CCoin Free Tamu (maks 3/hari) • Reset GMT+7 dalam ${getTimeUntilWibMidnight()}`
            }
          >
            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-1 text-[11px] font-bold text-sky-400">
                <Coins className="h-3 w-3 shrink-0" />
                <span>CCoin Free:</span>
                <span className="font-display text-xs text-sky-300">
                  {user ? freeTokens : `${guestTokens}/3`}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-amber-400">
                <Coins className="h-3 w-3 shrink-0" />
                <span>CCoin Paid:</span>
                <span className="font-display text-xs text-amber-300">
                  {user ? paidTokens : 0}
                </span>
              </div>
            </div>

            {user && (
              <button
                onClick={() => setSaweriaModalOpen(true)}
                className="rounded-xl bg-amber-400/20 px-2 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/35 active:scale-95"
                title="Beli CCoin Paid"
              >
                + Beli
              </button>
            )}
          </div>

          {user && (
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
          )}
        </div>
      </header>

      {/* Auto-fading Status Toast at Top-Center below HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center px-3 sm:top-20">
        {statusText && (
          <div className="max-w-sm rounded-full border border-white/15 bg-slate-950/85 px-4 py-1.5 text-center text-[11px] text-slate-200 shadow-lg backdrop-blur-md">
            {statusText}
          </div>
        )}
      </div>

      {/* Slide-out Menu Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/60 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col justify-between border-r border-white/15 bg-slate-950/95 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-display text-lg font-bold text-white">Menu CAPIT</span>
                <button
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white"
                  aria-label="Tutup Menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Account Section */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                {user ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-400">Akun Login</p>
                      <p className="text-sm font-bold text-emerald-300">
                        {username ? `@${username}` : 'Belum set username'}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        handleLogout();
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
                      setMenuOpen(false);
                      setAuthModalOpen(true);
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
                    onChange={(e) => {
                      const id = e.target.value as GameModeId;
                      if (GAME_MODES[id].isAvailable) {
                        setGameModeId(id);
                      } else {
                        setStatusText(`${GAME_MODES[id].name} akan hadir pada update berikutnya!`);
                      }
                    }}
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
                    onChange={(e) => handleSeriesChange(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:outline-none"
                  >
                    {SERIES_LIST.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.badge})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setAlbumOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-purple-200 hover:bg-white/10"
                >
                  <Trophy className="h-4 w-4 text-purple-300" />
                  Album Koleksi ({unlockedAnimalsCount}/{totalActiveAnimals})
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setLeaderboardOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-white/10"
                >
                  <Crown className="h-4 w-4 text-amber-300" />
                  Leaderboard Kolektor
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setCapsules(generateInitialCapsules(18, activeSeriesId));
                    setStatusText('Kapsul di dalam mesin telah diacak ulang!');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4 text-cyan-300" />
                  Acak Ulang Kapsul
                </button>

                <button
                  onClick={() => {
                    soundEngine.muted = !muted;
                    setMuted(!muted);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-300" />
                  )}
                  {muted ? 'Suara: Mati (Klik untuk Nyalakan)' : 'Suara: Nyala'}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              Semua waktu reset harian menggunakan GMT+7 (WIB).
            </p>
          </div>
        </div>
      )}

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
        onClose={() => setPendingReveal(null)}
      />

      <Suspense fallback={null}>
        {albumOpen && (
          <AlbumModal
            open={albumOpen}
            activeSeriesId={activeSeriesId}
            ownedItems={ownedItems}
            isLoggedIn={Boolean(user)}
            username={username}
            onRedeemCapit={handleRedeemCapit}
            onClose={() => setAlbumOpen(false)}
          />
        )}

        {leaderboardOpen && (
          <LeaderboardModal
            open={leaderboardOpen}
            activeSeriesId={activeSeriesId}
            currentUsername={username}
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
