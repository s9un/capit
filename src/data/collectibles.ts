import { buildArcheanGenesisCollectibles } from './series/archeanGenesis';
import { buildChristmas2026Collectibles } from './series/christmas2026';

export type Tier = 'C' | 'B' | 'A' | 'SS' | 'SSR';
export type CollectibleKind = 'zonk' | 'letter' | 'animal';

export const ASSET_BASE_URL = (
  (import.meta.env.VITE_ASSET_BASE_URL as string | undefined) ?? ''
).replace(/\/+$/, '');

export function getAssetUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return ASSET_BASE_URL ? `${ASSET_BASE_URL}${normalized}` : normalized;
}

export interface SeriesInfo {
  id: string;
  code: string;
  name: string;
  description: string;
  isActive: boolean;
  isLimited?: boolean;
  isEnded?: boolean;
  startsAt?: string;
  endsAt?: string;
  counts?: {
    ssr: number;
    ss: number;
    a: number;
    b: number;
  };
  badge: string;
}

export interface CollectibleItem {
  id: string;
  seriesId: string;
  name: string;
  tier: Tier;
  kind: CollectibleKind;
  letterValue?: 'C' | 'A' | 'P' | 'I' | 'T';
  emoji: string;
  imageUrl?: string;
  accentColor: string;
  description: string;
  points: number;
}

export interface OwnedCollectibleMeta {
  quantity: number;
  capitQuantity: number;
  tradeQuantity: number;
  tradedFromUsernames: string[];
}

export interface CapsuleEntity {
  uid: string;
  seriesId: string;
  position: [number, number, number];
  shellColor: string;
  accentColor: string;
  isGolden?: boolean;
}

export const SERIES_LIST: SeriesInfo[] = [
  {
    id: 'archean-genesis',
    code: 'ARC',
    name: 'Archean Genesis',
    description: 'Seri perdana bertema Arkean: 90 Medallion purba + huruf CAPIT!',
    isActive: true,
    counts: { ssr: 5, ss: 10, a: 25, b: 50 },
    badge: 'AKTIF',
  },
  {
    id: 'christmas-2026',
    code: 'X26',
    name: 'Christmas 2026',
    description: 'Event Natal terbatas: 26 Medallion edisi musim dingin (1 SSR, 3 SS, 8 A, 14 B)!',
    isActive: true,
    isLimited: true,
    startsAt: '2026-12-20T00:00:00+07:00',
    endsAt: '2027-01-10T23:59:59+07:00',
    counts: { ssr: 1, ss: 3, a: 8, b: 14 },
    badge: 'EVENT',
  },
  {
    id: 'neon-cyber',
    code: 'NCY',
    name: 'Neon Cyber',
    description: 'Seri edisi mendatang bertema futuristik siber — segera hadir!',
    isActive: false,
    counts: { ssr: 5, ss: 10, a: 25, b: 50 },
    badge: 'COMING SOON',
  },
];

export const TIER_CONFIG: Record<
  Tier,
  {
    label: string;
    frameName: string;
    chancePercent: number;
    color: string;
    glow: string;
    badgeClass: string;
    frameClass: string;
  }
> = {
  C: {
    label: 'Tier C',
    frameName: 'Standard',
    chancePercent: 35,
    color: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.35)',
    badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-400/40',
    frameClass: 'border-slate-500/50 bg-slate-800/80',
  },
  B: {
    label: 'Tier B',
    frameName: 'Bronze',
    chancePercent: 40,
    color: '#d97706',
    glow: 'rgba(217, 119, 6, 0.45)',
    badgeClass: 'bg-amber-700/25 text-amber-300 border-amber-600/50',
    frameClass:
      'border-2 border-amber-600/80 bg-gradient-to-br from-amber-950/90 via-stone-900 to-amber-900/60 shadow-[0_0_15px_rgba(217,119,6,0.25)]',
  },
  A: {
    label: 'Tier A',
    frameName: 'Silver',
    chancePercent: 20,
    color: '#e2e8f0',
    glow: 'rgba(226, 232, 240, 0.5)',
    badgeClass: 'bg-slate-200/20 text-slate-100 border-slate-300/60',
    frameClass:
      'border-2 border-slate-300/90 bg-gradient-to-br from-slate-700 via-slate-900 to-slate-600 shadow-[0_0_18px_rgba(226,232,240,0.3)]',
  },
  SS: {
    label: 'Tier SS',
    frameName: 'Gold Futuristic',
    chancePercent: 4.2,
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.7)',
    badgeClass: 'bg-yellow-500/25 text-yellow-200 border-yellow-400/70',
    frameClass:
      'border-2 border-yellow-400 bg-gradient-to-br from-yellow-900/70 via-slate-900 to-amber-700/60 shadow-[0_0_24px_rgba(250,204,21,0.45)]',
  },
  SSR: {
    label: 'Tier SSR',
    frameName: 'Sparkling Diamond',
    chancePercent: 0.8,
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.85)',
    badgeClass: 'bg-cyan-400/25 text-cyan-100 border-cyan-300/80',
    frameClass:
      'border-2 border-cyan-300 bg-gradient-to-br from-cyan-950 via-indigo-950 to-fuchsia-950 shadow-[0_0_30px_rgba(56,189,248,0.65)] ring-2 ring-white/40',
  },
};

export const CAPIT_LETTERS: ('C' | 'A' | 'P' | 'I' | 'T')[] = ['C', 'A', 'P', 'I', 'T'];
export const GLOBAL_SERIES_ID = 'global';

export const CAPIT_LETTER_COLLECTIBLES: CollectibleItem[] = CAPIT_LETTERS.map((letter) => ({
  id: `letter-${letter}`,
  seriesId: GLOBAL_SERIES_ID,
  name: `Huruf "${letter}"`,
  tier: 'C',
  kind: 'letter',
  letterValue: letter,
  emoji: letter,
  accentColor: '#38bdf8',
  description: `Medallion huruf ${letter} universal. Kumpulkan C-A-P-I-T dari seri mana saja untuk ditukar 5 CCoin Free!`,
  points: 25,
}));

export const ARCHEAN_GENESIS_COLLECTIBLES: CollectibleItem[] =
  buildArcheanGenesisCollectibles(getAssetUrl);

export const CHRISTMAS_2026_COLLECTIBLES: CollectibleItem[] =
  buildChristmas2026Collectibles(getAssetUrl);

export function getCollectiblesBySeries(seriesId: string): CollectibleItem[] {
  if (seriesId === 'archean-genesis') return ARCHEAN_GENESIS_COLLECTIBLES;
  if (seriesId === 'christmas-2026') return CHRISTMAS_2026_COLLECTIBLES;
  if (seriesId === GLOBAL_SERIES_ID) return CAPIT_LETTER_COLLECTIBLES;
  return [];
}

export function isSeriesEnded(series: SeriesInfo): boolean {
  if (series.isEnded) return true;
  if (series.endsAt && Date.now() > new Date(series.endsAt).getTime()) return true;
  return false;
}

export function isSeriesStarted(series: SeriesInfo): boolean {
  if (!series.isActive && !isSeriesEnded(series)) return false;
  if (!series.startsAt) return true;
  return Date.now() >= new Date(series.startsAt).getTime();
}

export function isSeriesPlayable(series: SeriesInfo): boolean {
  return series.isActive && isSeriesStarted(series) && !isSeriesEnded(series);
}

export function getPlayableSeries(): SeriesInfo[] {
  return SERIES_LIST.filter(isSeriesPlayable);
}

export function getLatestActiveSeriesId(): string {
  const playable = getPlayableSeries();
  if (playable.length === 0) return 'archean-genesis';
  const limited = playable.filter((s) => s.isLimited);
  if (limited.length > 0) return limited[limited.length - 1].id;
  return playable[playable.length - 1].id;
}

export function formatSeriesPeriod(series: SeriesInfo): string | null {
  if (!series.startsAt && !series.endsAt) return null;
  const fmt = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  if (series.startsAt && series.endsAt) {
    return `${fmt.format(new Date(series.startsAt))} – ${fmt.format(new Date(series.endsAt))} WIB`;
  }
  if (series.endsAt) return `s.d. ${fmt.format(new Date(series.endsAt))} WIB`;
  return `Mulai ${fmt.format(new Date(series.startsAt!))} WIB`;
}

export function getSeriesDisplayName(seriesId: string): string {
  if (seriesId === GLOBAL_SERIES_ID) return 'CAPIT';
  return SERIES_LIST.find((series) => series.id === seriesId)?.name ?? seriesId;
}

const SERIES_SHORT_LABEL: Record<string, string> = {
  'archean-genesis': 'ARC',
  'christmas-2026': 'X26',
  'neon-cyber': 'NCY',
  [GLOBAL_SERIES_ID]: 'CAPIT',
};

export function formatMedallionSerialLabel(item: CollectibleItem): string {
  if (item.kind === 'letter') {
    return `${item.tier} • CAPIT`;
  }
  const seriesCode = SERIES_SHORT_LABEL[item.seriesId] ?? item.seriesId.toUpperCase();
  const seriesItems = getCollectiblesBySeries(item.seriesId).filter((i) => i.kind !== 'zonk');
  const total = String(Math.max(1, seriesItems.length)).padStart(3, '0');
  const idx = seriesItems.findIndex((i) => i.id === item.id);
  const num = idx >= 0 ? String(idx + 1).padStart(3, '0') : '000';
  return `${item.tier} • ${seriesCode}-${num}/${total}`;
}

export interface RarityRatesConfig {
  tierC: number;
  tierB: number;
  tierA: number;
  tierSS: number;
  tierSSR: number;
}

export const DEFAULT_RARITY_RATES: RarityRatesConfig = {
  tierC: 35,
  tierB: 40,
  tierA: 20,
  tierSS: 4.2,
  tierSSR: 0.8,
};

export function rollCollectibleOutcome(
  seriesId: string,
  rates: RarityRatesConfig = DEFAULT_RARITY_RATES
): CollectibleItem {
  const pool = getCollectiblesBySeries(seriesId);
  const total = rates.tierC + rates.tierB + rates.tierA + rates.tierSS + rates.tierSSR;
  const roll = Math.random() * (total > 0 ? total : 100);

  let chosenTier: Tier = 'C';
  if (roll < rates.tierSSR) chosenTier = 'SSR';
  else if (roll < rates.tierSSR + rates.tierSS) chosenTier = 'SS';
  else if (roll < rates.tierSSR + rates.tierSS + rates.tierA) chosenTier = 'A';
  else if (roll < rates.tierSSR + rates.tierSS + rates.tierA + rates.tierB) chosenTier = 'B';
  else chosenTier = 'C';

  if (chosenTier === 'C') {
    return CAPIT_LETTER_COLLECTIBLES[
      Math.floor(Math.random() * CAPIT_LETTER_COLLECTIBLES.length)
    ];
  }

  const tierPool = pool.filter((i) => i.tier === chosenTier);
  return tierPool[Math.floor(Math.random() * tierPool.length)];
}

const CAPSULE_COLORS = ['#38bdf8', '#fb7185', '#a855f7', '#4ade80', '#facc15', '#f97316'];
const ARCHEAN_EGG_COLORS = ['#e6d5b8', '#6b8e4e', '#c07a52', '#708090', '#8c6d46', '#4f807d'];
const CHRISTMAS_ORNAMENT_COLORS = ['#dc2626', '#15803d', '#0284c7', '#be123c', '#1d4ed8', '#b45309'];

export function createRandomCapsule(
  index: number,
  seriesId = 'archean-genesis',
  forceGolden = false
): CapsuleEntity {
  let x = 0;
  let z = 0;
  for (let attempt = 0; attempt < 20; attempt++) {
    x = -1.6 + Math.random() * 3.2;
    z = -1.25 + Math.random() * 2.5;
    if (!(x < -0.65 && z > 0.35)) break;
  }

  const isGolden = forceGolden;
  const palette =
    seriesId === 'archean-genesis'
      ? ARCHEAN_EGG_COLORS
      : seriesId === 'christmas-2026'
        ? CHRISTMAS_ORNAMENT_COLORS
        : CAPSULE_COLORS;
  const shellColor = isGolden
    ? '#f59e0b'
    : palette[Math.floor(Math.random() * palette.length)];

  return {
    uid: `cap-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    seriesId,
    position: [x, 0.65 + (index % 4) * 0.42 + Math.random() * 0.25, z],
    shellColor,
    accentColor: isGolden ? '#fef08a' : seriesId === 'archean-genesis' ? '#b45309' : '#ffffff',
    isGolden,
  };
}

export function generateInitialCapsules(
  count = 18,
  seriesId = 'archean-genesis',
  allowGoldenChance = false
): CapsuleEntity[] {
  const spawnGoldenIndex =
    allowGoldenChance && Math.random() < 0.5 ? Math.floor(Math.random() * count) : -1;
  return Array.from({ length: count }, (_, i) =>
    createRandomCapsule(i, seriesId, i === spawnGoldenIndex)
  );
}
