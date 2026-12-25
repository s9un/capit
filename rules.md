=== ATURAN GAME CAPIT (SALIN BAGIAN INI KE NOTEPAD) ===

(Catatan: Aturan akun bersama Google SSO, username, waktu GMT+7, & webhook Saweria terpusat ada di repo sgun-core/rules.md)

[A. MODE TAMU / NON-LOGIN]
A1. User belum login mendapat 3 CCoin Free per hari untuk maksimal 3x percobaan main.
A2. Kuota tamu reset setiap jam 00:00 AM GMT+7 dan maksimal hanya bisa punya 3 CCoin Free.
A3. Peluang berhasil mencapit mode tamu adalah 30% (ditambah bonus skill bidikan presisi +5% / +10% bila tepat di tengah telur, maks 95%).
A4. Jika user tamu mendapat hadiah, hadiah hanya preview dan TIDAK disimpan meskipun dia mendaftar akun baru setelahnya.
A5. Setelah 3x percobaan habis, user wajib login untuk lanjut bermain.

[B. TOKEN KHUSUS CAPIT (CCOIN)]
B1. CCoin hanya berlaku di game CAPIT (disimpan di capit.wallets).
B2. CCoin Free warna biru, CCoin Paid warna kuning, keduanya bernama CCoin dan selalu ditampilkan bersamaan atas-bawah (atas: CCoin Free, bawah: CCoin Paid).
B3. User login mendapat +9 CCoin Free per hari (reset 00:00 AM GMT+7) dan dapat terakumulasi tanpa batas, HANYA jika user login di hari tersebut (jika tidak login/main di hari itu, tidak dapat).
B4. Perhitungan CCoin Free dan CCoin Paid dipisahkan. Saat bermain, sistem selalu memakai CCoin Free dulu sampai habis, baru memakai CCoin Paid.

[C. PERSIAPAN & TAMPILAN PERMAINAN]
C1. Hadiah memiliki sistem Series dinamis (jumlah Medallion tiap tier diatur per seri di tabel `capit.series`: `code`, `ssr_count`, `ss_count`, `a_count`, `b_count`, `is_limited`, `starts_at`, `ends_at`). Seri pertama: Archean Genesis (`ARC`, 90 Medallion); Event terbatas: Christmas 2026 (`X26`, 26 Medallion); Seri berikutnya: Neon Cyber (`NCY`).
C2. Saat user login pertama kali membuka game atau refresh, tampil popup **Pilih Seri Mesin Capit** berisi daftar seri yang sedang aktif (termasuk progres koleksi); user non-login langsung masuk ke seri/event aktif terbaru. Seri juga tetap bisa diganti kapan saja lewat Menu Drawer.
C3. Tampilan mesin capit 3D bertema sesuai series yang dipilih (misal Archean Genesis memakai 6 tekstur JPG: dinding belakang lembah gunung berapi senja Studio Ghibli, lantai lumut hijau, bodi batu vulkanik, pilar basal berukir, panel depan perunggu, dan control deck perunggu — dilengkapi mahkota kristal amber-cyan, emblem fosil ammonite 3D, serta backdrop arcade dan polish visual kabinet; seri lain otomatis ikut berubah).
C4. Tidak ada laser pointer atau penanda target di lantai; membidik mengandalkan insting dan sudut kamera.
C5. Permainan dioptimalkan untuk layar dan performa GPU browser handphone (termasuk device kelas menengah/lama), dengan kontrol Virtual Analog Joystick 360° otomatis di layar HP, D-Pad + keyboard di desktop, serta indikator status koneksi Online/Offline tepat di atas tombol `CAPIT!`.
C6. Sistem dibuat scalable agar mudah ditambah mode permainan baru di masa depan.

[D. MEKANIK CAPIT, PELUANG & PITY]
D1. Rarity dan peluang hadiah user login dapat diatur di config database (tabel capit.game_config).
D2. Setiap kali user login mencapit, peluang dasar dibagi 2: 30% dapat / 70% tidak dapat (capit slip/lepas). Skill Feedback: jika capit turun akurat di atas tengah telur, server memberi bonus peluang kecil (+5% untuk bidikan bagus, +10% untuk bidikan sempurna; total dibatasi maks 95%).
D3. Saat berhasil dapat kapsul, isi di-roll ke 5 tier: Tier C 35%, Tier B 40%, Tier A 20%, Tier SS 4,2% (pity SS+ tiap 25 tangkapan), Tier SSR 0,8% (pity SSR tiap 125 tangkapan).
D4. Pity system: jika user gagal mencapit (capit gagal/lepas) 10x berturut-turut, muncul popup Bonus Drop Rate untuk 1x main berikutnya dengan peluang berbalik menjadi 90% dapat / 10% tidak dapat.
D5. Posisi awal capit berada di atas Drop Zone; saat gagal mencapit, tinggi slip dan posisi kembali capit diacak agar terasa lebih natural, lalu kembali siap di Drop Zone.
D6. Retensi & Misi (khusus user login, reset GMT+7):
    - Play Streak 7 Hari (naik hanya bila bermain minimal 1× hari itu): Hari ke-3 bonus +1 CCoin Free; Hari ke-7 bonus +3 CCoin Free + Pity Bonus 90%.
    - 3 Misi Harian (+1 CCoin Free masing-masing): Main 3×, Bidikan Presisi 1× (+5%/+10%), dan Share Poster 1×.
    - Hadiah Emas Harian (1×/hari, bentuk mengikuti tema seri): hanya berpeluang muncul (maks. 1 di mesin, chance 50% tiap load/acak/ganti seri/refill) selama misi harian belum terpenuhi; setelah didapat hari itu tidak muncul lagi hingga 00:00 WIB. Menangkapnya memberi boost peluang Tier A+ (B 20%, A 55%, SS 20%, SSR 5%).
    - Target Mingguan (reset Senin 00:00 WIB): tangkap 5 kapsul → klaim 1 Medallion baru acak (prioritas Tier B/A yang belum dimiliki).

[E. TIER HADIAH (MEDALLION)]
E1. Jangan gunakan kata "HEWAN" atau "Collectibles ME" pada hadiah, gunakan sebutan "Medallion".
E2. Tier C (35%): 1 Medallion Huruf C / A / P / I / T (label "C • CAPIT") yang dipisahkan ke pool universal (series_id: global), tidak terikat series mana pun (Zonk dihilangkan untuk saat ini).
E3. Penukaran huruf lengkap C-A-P-I-T menjadi +5 CCoin Free melalui menu Album/Inventori berlaku lintas semua series (tidak bergantung pada series yang sedang dipilih).
E4. Tier B (40%): 50 Medallion purba imut berbeda dengan rim Bronze (nomor urut #041 s.d. #090).
E5. Tier A (20%): 25 Medallion purba unik berbeda dengan rim Silver (nomor urut #016 s.d. #040).
E6. Tier SS (4,2%): 10 Medallion purba legendaris bergaya chibi Studio Ghibli dengan rim Gold (nomor urut #006 s.d. #015).
E7. Tier SSR (0,8%): 5 Medallion mitos terkuat bergaya chibi Studio Ghibli (nomor urut #001 s.d. #005, misal SSR • ARC-001/090) dengan rim Diamond berkilau.

[F. ALBUM, MEDALLION KOLEKSI 3D, LEADERBOARD & TRADE]
F1. Collectibles berbentuk Medallion 1:1 dengan 4 layer: Rim metalik tier, Gambar 1:1 di tengah, Teks melingkar (atas: nama karakter, bawah: [TIER] • [KODE SERI]-[XXX/TOTAL], atau "C • CAPIT" tanpa nomor seri untuk Medallion huruf), dan efek kilau/holografik.
F2. Di Album koleksi akun pemain, susunan paling atas adalah Medallion Huruf CAPIT (universal), diikuti segment tiap seri tema berupa menu collapsible (default tertutup semua agar aset tidak langsung di-download sebelum dibuka user). Di dalam setiap segment seri selalu diurutkan sekaligus dinomori dari Tier SSR → SS → A → B (#001 s.d. #090).
F3. Di grid Album (responsif 2 kolom HP, 3 kolom tablet, 4 kolom desktop), Medallion tampil dengan efek 3D Parallax (yang terkunci berupa siluet). Mengklik Medallion terbuka di Album atau membuka kapsul dari mesin capit langsung menampilkan Modal Inspect 3D 360° (Three.js) dengan badge "[TIER] • [NAMA SERI]" dan sisi belakang universal (logo CAPIT pastel + nama seri utuh, atau "CAPIT" untuk Medallion huruf).
F4. Item kembar ditumpuk dalam koleksi untuk Trade antar user dan dapat ditukar menjadi CCoin Free langsung dari popup inspect 3D (user memilih sendiri Medallion mana; copy asli terakhir tidak pernah bisa ditukar/trade): Tier B 2 duplikat sama (min. x3) → +1 CCoin Free, Tier A 1 duplikat (min. x2) → +1 CCoin Free, Tier SS 1 duplikat (min. x2) → +4 CCoin Free, Tier SSR 1 duplikat (min. x2) → +5 CCoin Free.
F5. Setiap item memiliki penanda asal perolehan: hasil capit murni atau hasil trade dari user lain (tercatat dari username siapa).
F6. Leaderboard dihitung dari jumlah Medallion unik yang terbuka pada series terkait (misal 45/90).
F7. Tie-breaker 1 Leaderboard: jika jumlah sama, bandingkan jumlah tier langka terbanyak (SSR -> SS -> A -> B).
F8. Tie-breaker 2 Leaderboard: jika jumlah dan komposisi tier sama persis, pemenangnya yang lebih dulu mencapai angka tersebut (MAX first_obtained_at paling awal).
F9. Fitur Share Poster 9:16 (1080×1920, siap Instagram Story / WhatsApp Status) tersedia di Modal Hadiah, Album Koleksi (+ popup 3D), dan Leaderboard — khusus untuk user yang sudah login (user tamu/non-login tidak dapat melakukan share). Setiap poster PNG otomatis diberi watermark diagonal "@username • capit.web.id" serta badge pemilik "@username".

[G. TOP-UP TOKEN CAPIT (SAWERIA)]
G1. Ketika semua token main habis, tampilkan popup rekomendasi pembelian token melalui saweria.co.
G2. Harga per 1 CCoin Paid adalah Rp 250 (misal Rp 1.000 = 4 CCoin Paid).
G3. Ketentuan transaksi dicantumkan di popup Saweria: nominal tidak bulat dibulatkan ke bawah, wajib mencantumkan kode `CCoin:<username>`, dan token bersifat non-refundable.

[H. ATURAN VISUAL MEDALLION PER TIER (BERLAKU UNIVERSAL SEMUA SERI)]
H1. Standar umum semua tier: bentuk Medallion 1:1 (4-layer), cincin dalam garis putus-putus putih, teks atas melengkung nama item (putih tebal), teks bawah melengkung [TIER] • [KODE SERI]-[XXX/TOTAL] dengan penomoran urut dari Tier SSR → SS → A → B, dan sisi belakang universal (medallion-back.webp + logo CAPIT pastel + nama seri utuh, atau "CAPIT" untuk Medallion huruf).
H2. Tier C (Standard — 35%): rim luar abu-abu metalik (slate), ring dalam slate gelap, efek kilau glare kursor standar tanpa partikel 3D.
H3. Tier B (Bronze — 40%): rim luar perunggu hangat (amber-bronze), ring dalam cokelat batu gelap dengan glow amber lembut, efek kilau glare kursor standar tanpa partikel 3D.
H4. Tier A (Silver — 20%): rim luar perak terang (silver-white), ring dalam slate metalik dengan glow perak, efek kilau glare kursor standar tanpa partikel 3D.
H5. Tier SS (Gold Futuristic — 4,2%): rim luar emas mengilap (gold-amber), ring dalam emas-gelap dengan glow emas kuat, efek Layer 4 berupa sapuan kilau emas dinamis + partikel Sparkles kuning pada modal 3D.
H6. Tier SSR (Sparkling Diamond — 0,8%): rim luar berlian cyan-putih berkilau, ring dalam gradasi cyan → indigo → fuchsia dengan double-ring putih & glow cyan kuat, efek Layer 4 berupa denyut radial berlian + foil holografik pelangi dinamis + partikel Sparkles cyan pada modal 3D.

[I. ATURAN TEMA & SERI KOLEKSI]
I1. CAPIT Universal (id: global, kode: CPT): pool khusus Medallion huruf C-A-P-I-T (Tier C, label bawah di pinggiran tetap "C • CAPIT" tanpa nomor seri Medallion) dengan tampilan huruf gradien cyan-biru; terpisah dari semua seri agar penukaran +5 CCoin Free berlaku lintas seri.
I2. Seri 1 — Archean Genesis (id: archean-genesis, kode: ARC, status: AKTIF): bertema zaman Arkean/purba dengan 90 Medallion (ARC-001/090 s.d. ARC-090/090 urut SSR [001-005], SS [006-015], A [016-040], B [041-090]), 90/90 ilustrasi chibi Studio Ghibli 1:1 full-art (WebP 512x512 q90, ~6,58 MB) sudah lengkap di public/prizes/archean-genesis/, mesin capit 3D bertekstur penuh (6 file JPG di public/cabinets/archean-genesis/) dengan mahkota kristal amber-cyan & emblem fosil ammonite, serta kapsul hadiah 3D & popup tetas berbentuk Telur Dinosaurus putih gading mulus tanpa garis belah dalam 3 ukuran yang semuanya bisa ditangkap (Telur Kecil 0,78×, Telur 1,0×, Telur Besar 1,22×) dengan variasi corak bintik alami (Telur Emas Harian: cangkang emas metalik dikelilingi partikel golden dust).
I3. Event Terbatas — Christmas 2026 (id: christmas-2026, kode: X26, is_limited: true, periode: 20 Des 2026 – 10 Jan 2027 WIB): bertema Natal & musim dingin dengan 26 Medallion (X26-001/026 s.d. X26-026/026: **1 SSR, 3 SS, 8 A, 14 B**). 26/26 ilustrasi chibi Studio Ghibli 1:1 (WebP 512x512 q90, ~2,12 MB) lengkap di public/prizes/christmas-2026/, dan 6/6 tekstur kabinet standar (back-wall, body, deck, floor, front-panel, pillar) di public/cabinets/christmas-2026/ dilengkapi efek salju turun ringan & 3 bentuk hadiah berbeda (bola ornamen mengilap, kotak kado berpita emas, dan bintang 5-sudut metalik — disinkronkan identik antara mesin 3D dan popup pembukaan hadiah; versi emas + golden dust untuk misi harian). Sebelum `starts_at` disembunyikan dari list seri, Album, & Leaderboard; setelah `ends_at` tetap tampil nonaktif `(SELESAI)` di list seri & tetap bisa dilihat di Album/Leaderboard.
I4. Seri 2 — Neon Cyber (id: neon-cyber, kode: NCY, status: COMING SOON): seri bertema futuristik siber yang disiapkan untuk rilis berikutnya.

[J. IDE BARU / TAMBAHAN (TULIS DI SINI SAAT DI JALAN)]
- (tulis ide baru di sini...)


=== REFERENSI TEKNIS (TIDAK PERLU DISALIN KE NOTEPAD) ===

- Instruksi AI saat menerima update rule dari user:
  1. Baca seluruh ide/catatan baru yang ditulis user pada bagian `[J. IDE BARU / TAMBAHAN]`.
  2. Implementasikan perubahan tersebut ke dalam kode (dan schema `capit` bila perlu).
  3. Pindahkan dan rapikan poin ide baru tersebut ke blok aturan yang sesuai (`[A]` s/d `[I]`) di `rules.md`, lalu kosongkan kembali `[J. IDE BARU / TAMBAHAN]` menjadi `- (tulis ide baru di sini...)`.
  4. Selalu perbarui `rules.md` setiap kali ada perubahan atau penambahan aturan game CAPIT.
- Live domain: https://capit.web.id/ (GitHub Pages via .github/workflows/deploy.yml)
- Stack: Vite + React + TypeScript + Three.js (@react-three/fiber, @react-three/drei) + Rapier (@react-three/rapier) + Tailwind CSS + Supabase (`public` core + `capit` schema)
- File utama:
  - src/App.tsx — State utama game, keyboard, Auth/Pity/Album/Leaderboard (+ auto-retry `record_catch`)
  - src/components/GameHud.tsx, MenuDrawer.tsx, ArcadeControls.tsx — HUD atas, menu drawer, dan kontrol bawah (joystick HP + D-Pad desktop)
  - src/hooks/usePwaInstall.ts — Hook install prompt PWA
  - src/lib/supabase.ts — `supabase` (public core) & `supabaseCapit` (schema `capit`)
  - src/components/ClawMachineScene.tsx, Cabinet.tsx, ClawRig.tsx, CapsuleItem.tsx — Mesin capit 3D bertema series (logo neon CAPIT 3D SVGLoader, logo marquee per seri, backdrop arcade, goyangan capit spring-damper & slip acak, 3 mode grafis: Rendah 14 / Normal 18 / Tinggi 27 kapsul), fisika Rapier, cleanup `.dispose()`, optimasi mobile
  - src/data/collectibles.ts, src/data/series/*.ts, gameModes.ts & src/components/CollectibleArtwork.tsx, Medallion3D.tsx — Katalog Medallion per seri (`archeanGenesis`, `christmas2026`), Medallion huruf C-A-P-I-T universal (`global`), 4-layer CSS 3D & WebGL 3D 360°
  - src/utils/capsuleVariant.ts — Penentu deterministik varian bentuk X26 (ornamen / kotak kado / bintang) & 3 ukuran telur ARC (kecil / sedang / besar)
  - src/utils/sharePoster.ts — Generator poster share 9:16 (hasil capit, album, leaderboard) dengan watermark `@username`
  - src/utils/analytics.ts — Helper event GA4/GTM ringan (`play_claw`, `catch_prize`, `share_poster`, `switch_series`, `salvage_medallion`, `open_saweria`)
  - src/components/AlbumModal.tsx, MissionsModal.tsx, SeriesPickerModal.tsx, LeaderboardModal.tsx, AuthModal.tsx (Google GIS `signInWithIdToken` + nonce + fallback OAuth, auto-buka sekali untuk tamu), UsernameModal.tsx, SaweriaModal.tsx, PityBonusModal.tsx, CapsuleRevealModal.tsx, ConfettiBurst.tsx, VirtualJoystick.tsx
  - public/prizes/archean-genesis/ (90 WebP q90), public/prizes/christmas-2026/ (26 WebP q90), public/prizes/medallion-back.webp, public/cabinets/{archean-genesis,christmas-2026}/*.jpg (q82), public/assets/ (logo neon/klasik/seri SVG, ikon CCoin SVG, `icon*.png`, `og-image*.jpg`, `og-image-template.svg`), & public/manifest.webmanifest, sw.js (`capit-pwa-v6`), ads.txt, privacy.html, terms.html, robots.txt, sitemap.xml
  - supabase/schema.sql — Schema terisolasi `capit` (wallets, series, user_collectibles, game_config, & RPC CAPIT)
