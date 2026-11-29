=== ATURAN GAME CAPIT (SALIN BAGIAN INI KE NOTEPAD) ===

[A. MODE TAMU / NON-LOGIN]
A1. User belum login mendapat 3 CCoin Free per hari untuk maksimal 3x percobaan main.
A2. Kuota tamu reset setiap jam 00:00 AM GMT+7 dan maksimal hanya bisa punya 3 CCoin Free.
A3. Peluang berhasil mencapit mode tamu adalah 30%.
A4. Jika user tamu mendapat hadiah, hadiah hanya preview dan TIDAK disimpan meskipun dia mendaftar akun baru setelahnya.
A5. Setelah 3x percobaan habis, user wajib login untuk lanjut bermain.

[B. LOGIN, AKUN & USERNAME]
B1. Login menggunakan Google SSO.
B2. Pada login pertama, muncul popup wajib untuk membuat username baru dan langsung disimpan.
B3. Syarat username: hanya huruf kecil (a-z) dan angka (0-9), panjang 3-20 karakter, tanpa spasi atau tanda baca, unik antar user.
B4. Username bersifat permanen dan tidak dapat diganti setelah disimpan.
B5. Data user login yang disimpan: username, email, jumlah CCoin Free, jumlah CCoin Paid.

[C. TOKEN (CCOIN) & WAKTU]
C1. Semua perhitungan jam dan tanggal menggunakan waktu GMT+7 (Asia/Jakarta).
C2. Token gratis (CCoin Free) warna biru, token berbayar (CCoin Paid) warna kuning.
C3. Nama keduanya adalah CCoin dan selalu ditampilkan bersamaan atas-bawah (atas: CCoin Free, bawah: CCoin Paid).
C4. User login mendapat +3 CCoin Free per hari (reset 00:00 AM GMT+7) dan dapat terakumulasi tanpa batas, HANYA jika user login di hari tersebut (jika tidak login/main di hari itu, tidak dapat).
C5. Perhitungan CCoin Free dan CCoin Paid dipisahkan. Saat bermain, sistem selalu memakai CCoin Free dulu sampai habis, baru memakai CCoin Paid.

[D. PERSIAPAN & TAMPILAN PERMAINAN]
D1. Hadiah memiliki sistem Series (saat ini: First Edition; bulan depan: Neon Cyber, dst.).
D2. Sebelum mencapit, user dapat memilih series mana yang ingin dimainkan.
D3. Tampilan mesin capit 3D bertema sesuai series yang dipilih (misal First Edition bertema hewan dengan telinga 3D, lantai rumput, dan ornamen jejak kaki; seri lain otomatis ikut berubah).
D4. Tidak ada laser pointer atau penanda target di lantai; membidik mengandalkan insting dan sudut kamera.
D5. Permainan dioptimalkan untuk layar dan performa GPU browser handphone (termasuk device kelas menengah/lama).
D6. Sistem dibuat scalable agar mudah ditambah mode permainan baru di masa depan.

[E. MEKANIK CAPIT, PELUANG & PITY]
E1. Rarity dan peluang hadiah user login dapat diatur di config database (tabel game_config).
E2. Setiap kali user login mencapit, peluang dibagi 2: 30% dapat / 70% tidak dapat (capit slip/lepas).
E3. Saat berhasil dapat kapsul, isi di-roll ke 5 tier: Tier C 58,9%, Tier B 25%, Tier A 15%, Tier SS 1%, Tier SSR 0,1%.
E4. Pity system: jika user gagal mencapit (capit gagal/lepas) 10x berturut-turut, muncul popup Bonus Drop Rate untuk 1x main berikutnya dengan peluang berbalik menjadi 90% dapat / 10% tidak dapat.
E5. Posisi awal capit berada di atas Drop Zone, dan setiap kali selesai mencapit (dapat maupun tidak dapat), capitan otomatis kembali ke posisi Drop Zone.

[F. TIER HADIAH (COLLECTIBLES ME)]
F1. Jangan gunakan kata "HEWAN" pada hadiah, gunakan sebutan "Collectibles ME".
F2. Tier C (58,9%): 1 sticker huruf C / A / P / I / T (Zonk dihilangkan untuk saat ini).
F3. Jika user mengumpulkan lengkap huruf C-A-P-I-T, dapat ditukar dengan +5 CCoin Free melalui menu Album/Inventori.
F4. Tier B (25%): 50 gambar Collectibles ME lucu berbeda dengan frame Bronze.
F5. Tier A (15%): 25 gambar Collectibles ME lucu berbeda dengan frame Silver.
F6. Tier SS (1%): 10 gambar Collectibles ME keren futuristik berbeda dengan frame Gold.
F7. Tier SSR (0,1%): 5 gambar Collectibles ME sangar garang keren berbeda dengan frame Diamond berkilau.

[G. ALBUM, LEADERBOARD & TRADE]
G1. Album koleksi menampilkan sticker yang sudah didapat (ter-reveal sesuai frame tier-nya) dan yang belum didapat hanya berupa siluet.
G2. Item kembar ditumpuk dalam koleksi untuk persiapan fitur Trade antar user di masa depan.
G3. Setiap item memiliki penanda asal perolehan: hasil capit murni atau hasil trade dari user lain (tercatat dari username siapa).
G4. Leaderboard dihitung dari jumlah Collectibles ME unik yang terbuka (misal 45/90).
G5. Tie-breaker 1 Leaderboard: jika jumlah sama, bandingkan jumlah tier langka terbanyak (SSR -> SS -> A -> B).
G6. Tie-breaker 2 Leaderboard: jika jumlah dan komposisi tier sama persis, pemenangnya yang lebih dulu mencapai angka tersebut (MAX first_obtained_at paling awal).

[H. PEMBELIAN TOKEN (SAWERIA)]
H1. Ketika semua token main habis, tampilkan popup rekomendasi pembelian token melalui saweria.co.
H2. Harga per 1 CCoin Paid adalah Rp 250 (misal Rp 1.000 = 4 CCoin Paid).
H3. Pembayaran diproses otomatis via Webhook Saweria (https://saweria.co/docs/webhook) ke Supabase Edge Function.
H4. Ketentuan transaksi dicantumkan di popup Saweria: nominal tidak bulat dibulatkan ke bawah, wajib mencantumkan kode CLAW:<username>, dan token bersifat non-refundable.

[I. IDE BARU / TAMBAHAN (TULIS DI SINI SAAT DI JALAN)]
- (tulis ide baru di sini...)


=== REFERENSI TEKNIS (TIDAK PERLU DISALIN KE NOTEPAD) ===

- Instruksi AI saat menerima update rule dari user:
  1. Baca seluruh ide/catatan baru yang ditulis user pada bagian `[I. IDE BARU / TAMBAHAN]`.
  2. Implementasikan perubahan tersebut ke dalam kode (dan database/schema bila perlu).
  3. Pindahkan dan rapikan poin ide baru tersebut ke dalam blok aturan yang sesuai (`[A]` s/d `[H]`) di `rules.md`, lalu kosongkan kembali bagian `[I. IDE BARU / TAMBAHAN]` menjadi `- (tulis ide baru di sini...)`.
  4. Selalu perbarui `rules.md` setiap kali ada perubahan atau penambahan aturan di kode.
- Live domain: https://capit.web.id/ (GitHub Pages via .github/workflows/deploy.yml)
- Stack: Vite + React + TypeScript + Three.js (@react-three/fiber, @react-three/drei) + Rapier (@react-three/rapier) + Tailwind CSS + Supabase
- File utama:
  - src/App.tsx — State utama game, HUD CCoin, kontrol D-Pad & keyboard, Auth/Pity/Album/Leaderboard
  - src/components/ClawMachineScene.tsx, Cabinet.tsx, ClawRig.tsx, CapsuleItem.tsx — Mesin capit 3D bertema series, fisika Rapier, reset posisi capit
  - src/data/collectibles.ts, gameModes.ts & src/components/CollectibleArtwork.tsx — 90 Collectibles ME, huruf C-A-P-I-T, Zonk, mode scalable
  - src/components/AlbumModal.tsx, LeaderboardModal.tsx, AuthModal.tsx, UsernameModal.tsx, SaweriaModal.tsx, PityBonusModal.tsx, CapsuleRevealModal.tsx
  - public/privacy.html, terms.html, robots.txt, sitemap.xml, og-image.jpg, favicon.svg
  - supabase/schema.sql & supabase/functions/saweria-webhook/index.ts
