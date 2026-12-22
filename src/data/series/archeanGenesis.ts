import type { CollectibleItem } from '../collectibles';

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
  ['Magma Triceratops', '🦖', 'Triceratops bertanduk lava pijar; penjaga lembah vulkanik Arkean.'],
  ['Tempest Pterodactyl', '🦅', 'Pterodactyl penguasa langit badai; kepakannya membelah awan petir.'],
  ['Glacier Mammoth', '🦣', 'Mamut purba berlapis es abadi; gading kristalnya membekukan kabut.'],
  ['Basalt Ankylosaurus', '🦎', 'Ankylosaurus berperisai batu basal; ekor palunya menggetarkan bumi.'],
  ['Aether Quetzalcoatl', '🐍', 'Naga berbulu zaman awal; meluncur anggun di antara aurora purba.'],
  ['Cinder Spinosaurus', '🐊', 'Spinosaurus bersirip bara api; berenang di lautan magma dangkal.'],
  ['Jade Plesiosaurus', '🦕', 'Plesiosaurus sisik giok; penjelajah samudra purba yang tenang.'],
  ['Storm Dire Wolf', '🐺', 'Serigala purba bermata kilat; pemimpin kawanan di dataran berkabut.'],
  ['Granite Mastodon', '🐘', 'Mastodon kokoh sekeras granit; langkahnya membentuk jejak lembah.'],
  ['Solar Archaeopteryx', '🦜', 'Burung purba bersayap cahaya fajar; pembawa sinar pertama bumi.'],
];

const TIER_SSR_ANIMALS: [string, string, string][] = [
  ['Abyssal Inferno Dragon', '🐉', 'Naga api kawah senja; sayapnya menebar bara merah-biru.'],
  ['Apex Thunder Rex', '🦖', 'T-Rex penguasa badai; langkahnya menyalakan kilat emas.'],
  ['Celestial Void Phoenix', '🐦‍🔥', 'Phoenix angkasa dengan bulu cahaya kosmik dan bintang.'],
  ['Obsidian Saber Lion', '🦁', 'Singa taring obsidian penjaga hutan purba berkabut.'],
  ['Galactic Leviathan', '🐋', 'Leviathan samudra bintang pemancar aurora malam.'],
];

export function buildArcheanGenesisCollectibles(
  getAssetUrl: (path: string) => string
): CollectibleItem[] {
  const items: CollectibleItem[] = [
    {
      id: 'zonk',
      seriesId: 'archean-genesis',
      name: 'Zonk! Kapsul Kosong',
      tier: 'C',
      kind: 'zonk',
      emoji: '💨',
      accentColor: '#64748b',
      description: 'Ups, kapsul ini kosong! Jangan menyerah, coba capit lagi.',
      points: 0,
    },
  ];

  TIER_SSR_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `ssr-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'SSR',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.webp`),
      accentColor: '#38bdf8',
      description,
      points: 2500,
    });
  });

  TIER_SS_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `ss-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'SS',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.webp`),
      accentColor: '#facc15',
      description,
      points: 750,
    });
  });

  TIER_A_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `a-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'A',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.webp`),
      accentColor: '#e2e8f0',
      description,
      points: 250,
    });
  });

  TIER_B_ANIMALS.forEach(([name, emoji, description], idx) => {
    const id = `b-${String(idx + 1).padStart(2, '0')}`;
    items.push({
      id,
      seriesId: 'archean-genesis',
      name,
      tier: 'B',
      kind: 'animal',
      emoji,
      imageUrl: getAssetUrl(`/prizes/archean-genesis/${id}.webp`),
      accentColor: '#d97706',
      description,
      points: 100,
    });
  });

  return items;
}
