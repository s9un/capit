import type { CollectibleItem } from '../collectibles';

const CHRISTMAS_SSR_DATA: Array<[string, string, string]> = [
  ['Aurora Starlight Santa', '🎅', 'Pembawa harapan musim dingin dengan lentera bintang aurora abadi.'],
];

const CHRISTMAS_SS_DATA: Array<[string, string, string]> = [
  ['Frostcrown Reindeer', '🦌', 'Rusa kutub bertanduk kristal es yang menuntun kereta di malam bersalju.'],
  ['Snowbell Polar Bear', '🐻‍❄️', 'Beruang kutub penjaga lonceng perak yang berdentang membawa kehangatan.'],
  ['Starlight Snow Owl', '🦉', 'Burung hantu salju pembawa pesan rahasia Natal dari langit utara.'],
];

const CHRISTMAS_A_DATA: Array<[string, string, string]> = [
  ['Gingerbread Knight', '🍪', 'Ksatria kue jahe mungil dengan pedang permen tongkat merah-putih.'],
  ['Lantern Red Fox', '🦊', 'Rubah merah salju yang berjalan lembut membawa lentera kayu hangat.'],
  ['Crystal Snowman', '⛄', 'Manusia salju ceria berkalung syal biru dengan topi lonceng emas.'],
  ['Candy Cane Penguin', '🐧', 'Penguin kecil penghantar permen manis melintasi danau beku.'],
  ['Pinecone Elf', '🧝', 'Peri hutan cemara yang merakit kado dengan pita merah berkilau.'],
  ['Mistletoe Squirrel', '🐿️', 'Tupai musim dingin yang menimbun buah beri salju berkilauan.'],
  ['Frosty Husky Pup', '🐶', 'Anak anjing husky bermata biru jernih penarik kereta salju mungil.'],
  ['Sugarplum Fairy', '🧚', 'Peri gula manis yang menaburkan debu bintang di atas pohon Natal.'],
];

const CHRISTMAS_B_DATA: Array<[string, string, string]> = [
  ['Holly Sparrow', '🐦', 'Burung pipit mungil yang bertengger di ranting holly bersalju.'],
  ['Scarf Snow Bunny', '🐰', 'Kelinci salju berbulu halus dengan syal rajut merah hangat.'],
  ['Cocoa Cup Cat', '🐱', 'Anak kucing yang tertidur pulas di dalam cangkir cokelat panas.'],
  ['Bell Ornament Sprite', '🔔', 'Roh kecil lonceng Natal yang selalu bernyanyi riang.'],
  ['Wreath Dormouse', '🐭', 'Tikus kecil pemalu yang tinggal di dalam karangan bunga cemara.'],
  ['Mitten Hedgehog', '🦔', 'Landak mungil yang menghangatkan diri memakai sarung tangan wol.'],
  ['Peppermint Seal', '🦭', 'Anjing laut imut yang bermain di atas es bergaris permen.'],
  ['Snowglobe Turtle', '🐢', 'Kura-kura kecil membawa bola salju ajaib di atas punggungnya.'],
  ['Cinnamon Robin', '🐦', 'Burung robin berdada merah yang harum seperti kayu manis hangat.'],
  ['Starlight Moth', '🦋', 'Ngengat musim dingin bersayap lembut serupa kepingan salju.'],
  ['Ribbon Deer Fawn', '🦌', 'Anak rusa kecil yang memakai pita emas di lehernya.'],
  ['Giftbox Hamster', '🐹', 'Hamster bulat yang suka bersembunyi di dalam kotak kado.'],
  ['Icicle Frog', '🐸', 'Katak kecil biru muda yang tidur nyenyak di dekat embun beku.'],
  ['Candlelit Snail', '🐌', 'Siput cangkang kaca yang memancarkan cahaya lilin Natal lembut.'],
];

export function buildChristmas2026Collectibles(
  getAssetUrl: (path: string) => string
): CollectibleItem[] {
  const items: CollectibleItem[] = [];

  CHRISTMAS_SSR_DATA.forEach(([name, emoji, description], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    items.push({
      id: `ssr-${num}`,
      seriesId: 'christmas-2026',
      name,
      tier: 'SSR',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/christmas-2026/ssr-${num}.webp`),
      accentColor: '#38bdf8',
      description,
      points: 2500,
    });
  });

  CHRISTMAS_SS_DATA.forEach(([name, emoji, description], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    items.push({
      id: `ss-${num}`,
      seriesId: 'christmas-2026',
      name,
      tier: 'SS',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/christmas-2026/ss-${num}.webp`),
      accentColor: '#facc15',
      description,
      points: 850,
    });
  });

  CHRISTMAS_A_DATA.forEach(([name, emoji, description], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    items.push({
      id: `a-${num}`,
      seriesId: 'christmas-2026',
      name,
      tier: 'A',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/christmas-2026/a-${num}.webp`),
      accentColor: '#e2e8f0',
      description,
      points: 300,
    });
  });

  CHRISTMAS_B_DATA.forEach(([name, emoji, description], idx) => {
    const num = String(idx + 1).padStart(2, '0');
    items.push({
      id: `b-${num}`,
      seriesId: 'christmas-2026',
      name,
      tier: 'B',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/christmas-2026/b-${num}.webp`),
      accentColor: '#d97706',
      description,
      points: 100,
    });
  });

  return items;
}
