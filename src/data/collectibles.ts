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
  name: string;
  description: string;
  isActive: boolean;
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
    name: 'Archean Genesis',
    description: 'Seri perdana bertema Arkean: 90 Medallion purba + huruf CAPIT!',
    isActive: true,
    badge: 'AKTIF',
  },
  {
    id: 'neon-cyber',
    name: 'Neon Cyber',
    description: 'Seri edisi bulan depan — segera hadir!',
    isActive: false,
    badge: 'BULAN DEPAN',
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
    glow: 'rgba(226, 232, 240, 0.55)',
    badgeClass: 'bg-slate-300/20 text-slate-100 border-slate-300/60',
    frameClass:
      'border-2 border-slate-300/85 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-700/80 shadow-[0_0_18px_rgba(226,232,240,0.28)]',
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

const TIER_B_ANIMALS: [string, string, string][] = [
  ['Pebble Trilobite', '🪲', 'Trilobita mungil penjelajah dasar laut purba berbatu.'],
  ['Amber Ammonite', '🐚', 'Siput cangkang spiral keemasan dari samudra Arkean.'],
  ['Mossy Hatchling', '🦕', 'Bayi dinosaurus berleher panjang yang suka tidur di lumut.'],
  ['Sprout Stego', '🦖', 'Bayi stegosaurus dengan lempeng punggung mirip tunas pakis.'],
  ['Puddle Plesio', '🐳', 'Bayi plesiosaurus ceria yang bermain di laguna hangat.'],
  ['Volcanic Newt', '🦎', 'Kadal amfibi kecil penghuni mata air panas vulkanik.'],
  ['Fern Tortoise', '🐢', 'Kura-kura purba bercangkang hijau penuh pakis mini.'],
  ['Cinder Salamander', '🦎', 'Salamander mungil yang menghangatkan diri di bara abu.'],
  ['Breeze Ptero', '🦅', 'Anak pterodactyl yang belajar terbang di angin tebing.'],
  ['Flint Raptor', '🦖', 'Anak raptor gesit yang gemar berburu kerikil berkilau.'],
  ['Dewdrop Frog', '🐸', 'Katak purba raksasa versi mini yang hidup di daun teratai.'],
  ['Silt Crab', '🦀', 'Kepiting purba bercapit batu dari pantai berpasir hitam.'],
  ['Coral Sponge', '🪸', 'Makhluk terumbu awal yang memancarkan cahaya lembut malam.'],
  ['Lagoon Nautilus', '🐚', 'Nautilus kecil penyimpan gema gelombang laut pertama.'],
  ['Basalt Beetle', '🪲', 'Kumbang lapis batu basal yang kuat mendorong kerikil.'],
  ['Stardust Jelly', '🪼', 'Ubur-ubur purba transparan yang berpendar di laut dalam.'],
  ['Tundra Cub', '🐻', 'Anak beruang gua berbulu tebal dari lembah bersalju.'],
  ['Pebble Mammoth', '🦣', 'Bayi mamut mungil dengan belalai pendek yang menggemaskan.'],
  ['Geyser Crab', '🦀', 'Kepiting kecil yang menari di sekitar semburan geyser.'],
  ['Shale Shrimp', '🦐', 'Udang purba berlapis cangkang tipis dari teluk tenang.'],
  ['Cloud Dodo', '🦤', 'Burung dodo purba gembul yang suka melompat di awan kabut.'],
  ['Acorn Mammoth', '🐘', 'Anak gajah purba yang selalu membawa biji pinus raksasa.'],
  ['Bog Croc', '🐊', 'Bayi buaya rawa purba yang hobi berjemur di batang kayu.'],
  ['Misty Owl', '🦉', 'Burung hantu purba bermata bulat di hutan pakis berkabut.'],
  ['Ember Firefly', '🐝', 'Serangga bercahaya bara yang menerangi gua batu tua.'],
  ['Shell Urchin', '🦔', 'Landak laut purba berduri tumpul penghuni karang dangkal.'],
  ['Quartz Snail', '🐌', 'Siput darat purba bercangkang kristal kuarsa bening.'],
  ['Willow Moth', '🦋', 'Ngengat raksasa purba bersayap lembut sewarna senja.'],
  ['Creek Otter', '🦦', 'Berang-berang sungai purba yang mengoleksi batu halus.'],
  ['Clay Badger', '🦡', 'Luwak penggali tanah liat di kaki gunung berapi.'],
  ['Frost Hare', '🐇', 'Kelinci purba bertelinga lebar dari padang rumput dingin.'],
  ['Ash Fox', '🦊', 'Anak rubah abu vulkanik yang lincah di bebatuan panas.'],
  ['Driftwood Beaver', '🦫', 'Berang-berang purba pembangun bendungan dari kayu fosil.'],
  ['Reef Seahorse', '🐠', 'Kuda laut purba yang bersembunyi di antara alga purba.'],
  ['Dune Scorpion', '🦂', 'Kalajengking gurun batu dengan capit kecil mengilat.'],
  ['Rainforest Toad', '🐸', 'Kodok hutan hujan purba bersuara nyaring saat gerimis.'],
  ['Pumice Pup', '🐺', 'Anak serigala batu apung yang ringan dan suka berlari.'],
  ['Glacier Seal', '🦭', 'Anjing laut purba gembul yang meluncur di bongkahan es.'],
  ['Canopy Lemur', '🐵', 'Primata awal bermata besar di pucuk pohon purba.'],
  ['Dawn Chick', '🐥', 'Anak burung purba berbulu emas penyambut matahari pagi.'],
  ['Sunken Starfish', '⭐', 'Bintang laut purba berlengan lima di dasar palung tenang.'],
  ['Fossil Gecko', '🦎', 'Tokek batu bercorak fosil daun di punggungnya.'],
  ['Tidepool Squid', '🦑', 'Cumi-cumi mungil penghuni kolam pasang surut karang.'],
  ['Bramble Boar', '🐗', 'Bayi babi hutan purba bertaring kecil dari semak pakis.'],
  ['Steppe Gazelle', '🦌', 'Rusa purba bertanduk tunas dari sabana awal bumi.'],
  ['Cavern Bat', '🦇', 'Kelelawar gua kristal yang tidur menggantung di stalaktit.'],
  ['Lichen Moth', '🦋', 'Kupu-kupu lumut purba yang hinggap di batu basah.'],
  ['Pebble Duck', '🦆', 'Bebek purba berparuh lebar pencari kerang di rawa.'],
  ['Spore Puff', '🍄', 'Roh spora hutan purba berbentuk jamur mungil bercahaya.'],
  ['Magma Slug', '🐌', 'Siput tahan panas yang merayap di tepi aliran lava dingin.'],
];

const TIER_A_ANIMALS: [string, string, string][] = [
  ['Amber Velociraptor', '🦖', 'Velociraptor gesit bermahkota bulu amber dari hutan purba.'],
  ['Boulder Stegosaurus', '🦕', 'Stegosaurus berlempeng batu besar pemecah kabut lembah.'],
  ['Coral Trilobite', '🪲', 'Trilobita langka bercangkang karang merah-perak berkilau.'],
  ['Moss Brachiosaurus', '🦕', 'Brachiosaurus tinggi penjelajah pucuk hutan pakis raksasa.'],
  ['Flint Smilodon', '🐯', 'Harimau bertaring batu api pemburu ulung di padang rumput.'],
  ['Mist Dimetrodon', '🦎', 'Dimetrodon berlayar punggung penyerap sinar fajar berkabut.'],
  ['Lagoon Ichthyosaur', '🐬', 'Reptil laut cepat pemecah ombak di samudra Arkean.'],
  ['Tundra Megatherium', '🦥', 'Kungkang raksasa berbulu perak penjaga gua es kuno.'],
  ['Dune Protoceratops', '🦖', 'Protoceratops berjumbai keras penjelajah ngarai berpasir.'],
  ['Fern Parasaurolophus', '🦕', 'Dinosaurus berjambul suara merdu yang menggema di lembah.'],
  ['Quartz Ammonite', '🐚', 'Ammonite bercangkang kristal kuarsa pemantul cahaya bulan.'],
  ['Abyssal Coelacanth', '🐟', 'Ikan purba berlapis sisik baja perak dari palung laut dalam.'],
  ['Bramble Glyptodon', '🐢', 'Armadillo raksasa bercangkang kubah berduri batu.'],
  ['Cloud Microraptor', '🦅', 'Dinosaurus bersayap empat yang meluncur di antara awan.'],
  ['Shell Archelon', '🐢', 'Penyu laut raksasa purba penjelajah arus samudra hangat.'],
  ['Ash Compsognathus', '🦎', 'Dinosaurus mungil lincah penghuni lereng gunung berapi.'],
  ['Dew Diplodocus', '🦕', 'Diplodocus berekor cambuk peminum embun pagi di danau.'],
  ['Brook Baryonyx', '🐊', 'Pemburu sungai purba bercakar kait penangkap ikan besar.'],
  ['Slate Carnotaurus', '🦖', 'Carnotaurus bertanduk batu tulis pelari tercepat di lembah.'],
  ['Gale Argentavis', '🦅', 'Burung raksasa penguasa angin gunung tertinggi di Arkean.'],
  ['Pearl Nautilus', '🐚', 'Nautilus mutiara penyimpan energi pasang surut lautan awal.'],
  ['Root Therizinosaurus', '🦖', 'Dinosaurus bercakar panjang penjaga hutan akar purba.'],
  ['Spore Titanoboa', '🐍', 'Ular raksasa hutan hujan yang bermahkota lumut bercahaya.'],
  ['Frost Woolly Rhino', '🦏', 'Badak berbulu tebal bertanduk es dari dataran beku.'],
  ['Starlight Crinoid', '🪸', 'Lili laut purba bercahaya bintang di dasar samudra sunyi.'],
];

const TIER_SS_ANIMALS: [string, string, string][] = [
  [
    'Magma Triceratops',
    '🦖',
    'Triceratops bertanduk lava pijar; penjaga lembah vulkanik Arkean.',
  ],
  [
    'Tempest Pterodactyl',
    '🦅',
    'Pterodactyl penguasa langit badai; kepakannya membelah awan petir.',
  ],
  [
    'Glacier Mammoth',
    '🦣',
    'Mamut purba berlapis es abadi; gading kristalnya membekukan kabut.',
  ],
  [
    'Basalt Ankylosaurus',
    '🦎',
    'Ankylosaurus berperisai batu basal; ekor palunya menggetarkan bumi.',
  ],
  [
    'Aether Quetzalcoatl',
    '🐍',
    'Naga berbulu zaman awal; meluncur anggun di antara aurora purba.',
  ],
  [
    'Cinder Spinosaurus',
    '🐊',
    'Spinosaurus bersirip bara api; berenang di lautan magma dangkal.',
  ],
  [
    'Jade Plesiosaurus',
    '🦕',
    'Plesiosaurus sisik giok; penjelajah samudra purba yang tenang.',
  ],
  [
    'Storm Dire Wolf',
    '🐺',
    'Serigala purba bermata kilat; pemimpin kawanan di dataran berkabut.',
  ],
  [
    'Granite Mastodon',
    '🐘',
    'Mastodon kokoh sekeras granit; langkahnya membentuk jejak lembah.',
  ],
  [
    'Solar Archaeopteryx',
    '🦜',
    'Burung purba bersayap cahaya fajar; pembawa sinar pertama bumi.',
  ],
];

const TIER_SSR_ANIMALS: [string, string, string][] = [
  [
    'Abyssal Inferno Dragon',
    '🐉',
    'Naga api kawah senja; sayapnya menebar bara merah-biru.',
  ],
  [
    'Apex Thunder Rex',
    '🦖',
    'T-Rex penguasa badai; langkahnya menyalakan kilat emas.',
  ],
  [
    'Celestial Void Phoenix',
    '🐦‍🔥',
    'Phoenix angkasa dengan bulu cahaya kosmik dan bintang.',
  ],
  [
    'Obsidian Saber Lion',
    '🦁',
    'Singa taring obsidian penjaga hutan purba berkabut.',
  ],
  [
    'Galactic Leviathan',
    '🐋',
    'Leviathan samudra bintang pemancar aurora malam.',
  ],
];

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

function buildFirstEditionCollectibles(): CollectibleItem[] {
  const items: CollectibleItem[] = [];

  // Tier C: Zonk (legacy def)
  items.push({
    id: 'zonk',
    seriesId: 'archean-genesis',
    name: 'Zonk! Kapsul Kosong',
    tier: 'C',
    kind: 'zonk',
    emoji: '💨',
    accentColor: '#64748b',
    description: 'Ups, kapsul ini kosong! Jangan menyerah, coba capit lagi.',
    points: 0,
  });

  // Tier SSR: 5 Mythic Archean Medallion (Diamond) — #001-#005
  TIER_SSR_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `ssr-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'SSR',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.jpg`),
      accentColor: '#38bdf8',
      description,
      points: 2500,
    });
  });

  // Tier SS: 10 Apex Archean Medallion (Gold) — #006-#015
  TIER_SS_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `ss-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'SS',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.jpg`),
      accentColor: '#facc15',
      description,
      points: 750,
    });
  });

  // Tier A: 25 Ancient Archean Medallion (Silver) — #016-#040
  TIER_A_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `a-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'A',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.jpg`),
      accentColor: '#e2e8f0',
      description,
      points: 250,
    });
  });

  // Tier B: 50 Cute Archean Medallion (Bronze) — #041-#090
  TIER_B_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `b-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'B',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.jpg`),
      accentColor: '#d97706',
      description,
      points: 100,
    });
  });

  return items;
}

export const ARCHEAN_GENESIS_COLLECTIBLES: CollectibleItem[] = buildFirstEditionCollectibles();

export function getCollectiblesBySeries(seriesId: string): CollectibleItem[] {
  if (seriesId === 'archean-genesis') return ARCHEAN_GENESIS_COLLECTIBLES;
  if (seriesId === GLOBAL_SERIES_ID) return CAPIT_LETTER_COLLECTIBLES;
  return [];
}

export function getSeriesDisplayName(seriesId: string): string {
  if (seriesId === GLOBAL_SERIES_ID) return 'CAPIT';
  return SERIES_LIST.find((series) => series.id === seriesId)?.name ?? seriesId;
}

const SERIES_SHORT_LABEL: Record<string, string> = {
  'archean-genesis': 'ARC',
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

/**
 * Roll tier based on config database (default: 35% C, 40% B, 20% A, 4.2% SS, 0.8% SSR)
 */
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
  const palette = seriesId === 'archean-genesis' ? ARCHEAN_EGG_COLORS : CAPSULE_COLORS;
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
  // Maksimal 1 Telur Emas per mesin, hanya ada peluang muncul bila misi harian belum terpenuhi
  const spawnGoldenIndex =
    allowGoldenChance && Math.random() < 0.5 ? Math.floor(Math.random() * count) : -1;
  return Array.from({ length: count }, (_, i) =>
    createRandomCapsule(i, seriesId, i === spawnGoldenIndex)
  );
}
