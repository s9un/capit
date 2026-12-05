=== ATURAN GAME CAPIT (SALIN BAGIAN INI KE NOTEPAD) ===

(Catatan: Aturan akun bersama Google SSO, username, waktu GMT+7, & webhook Saweria terpusat ada di repo sgun-core/rules.md)

[A. MODE TAMU / NON-LOGIN]
A1. User belum login mendapat 3 CCoin Free per hari untuk maksimal 3x percobaan main.
A2. Kuota tamu reset setiap jam 00:00 AM GMT+7 dan maksimal hanya bisa punya 3 CCoin Free.
A3. Peluang berhasil mencapit mode tamu adalah 30%.
A4. Jika user tamu mendapat hadiah, hadiah hanya preview dan TIDAK disimpan meskipun dia mendaftar akun baru setelahnya.
A5. Setelah 3x percobaan habis, user wajib login untuk lanjut bermain.

[B. TOKEN KHUSUS CAPIT (CCOIN)]
B1. CCoin hanya berlaku di game CAPIT (disimpan di capit.wallets).
B2. CCoin Free warna biru, CCoin Paid warna kuning, keduanya bernama CCoin dan selalu ditampilkan bersamaan atas-bawah (atas: CCoin Free, bawah: CCoin Paid).
B3. User login mendapat +3 CCoin Free per hari (reset 00:00 AM GMT+7) dan dapat terakumulasi tanpa batas, HANYA jika user login di hari tersebut (jika tidak login/main di hari itu, tidak dapat).
B4. Perhitungan CCoin Free dan CCoin Paid dipisahkan. Saat bermain, sistem selalu memakai CCoin Free dulu sampai habis, baru memakai CCoin Paid.

[C. PERSIAPAN & TAMPILAN PERMAINAN]
C1. Hadiah memiliki sistem Series (saat ini: First Edition; bulan depan: Neon Cyber, dst.).
C2. Sebelum mencapit, user dapat memilih series mana yang ingin dimainkan.
C3. Tampilan mesin capit 3D bertema sesuai series yang dipilih (misal First Edition bertema hewan dengan telinga 3D, lantai rumput, dan ornamen jejak kaki; seri lain otomatis ikut berubah).
C4. Tidak ada laser pointer atau penanda target di lantai; membidik mengandalkan insting dan sudut kamera.
C5. Permainan dioptimalkan untuk layar dan performa GPU browser handphone (termasuk device kelas menengah/lama).
C6. Sistem dibuat scalable agar mudah ditambah mode permainan baru di masa depan.

[D. MEKANIK CAPIT, PELUANG & PITY]
D1. Rarity dan peluang hadiah user login dapat diatur di config database (tabel capit.game_config).
D2. Setiap kali user login mencapit, peluang dibagi 2: 30% dapat / 70% tidak dapat (capit slip/lepas).
D3. Saat berhasil dapat kapsul, isi di-roll ke 5 tier: Tier C 35%, Tier B 40%, Tier A 20%, Tier SS 4,2% (pity SS+ tiap 25 tangkapan), Tier SSR 0,8% (pity SSR tiap 125 tangkapan).
D4. Pity system: jika user gagal mencapit (capit gagal/lepas) 10x berturut-turut, muncul popup Bonus Drop Rate untuk 1x main berikutnya dengan peluang berbalik menjadi 90% dapat / 10% tidak dapat.
D5. Posisi awal capit berada di atas Drop Zone, dan setiap kali selesai mencapit (dapat maupun tidak dapat), capitan otomatis kembali ke posisi Drop Zone.

[E. TIER HADIAH (COLLECTIBLES ME)]
E1. Jangan gunakan kata "HEWAN" pada hadiah, gunakan sebutan "Collectibles ME".
E2. Tier C (35%): 1 sticker huruf C / A / P / I / T (Zonk dihilangkan untuk saat ini).
E3. Jika user mengumpulkan lengkap huruf C-A-P-I-T, dapat ditukar dengan +5 CCoin Free melalui menu Album/Inventori.
E4. Tier B (40%): 50 gambar Collectibles ME lucu berbeda dengan frame Bronze.
E5. Tier A (20%): 25 gambar Collectibles ME lucu berbeda dengan frame Silver.
E6. Tier SS (4,2%): 10 gambar Collectibles ME keren futuristik berbeda dengan frame Gold.
E7. Tier SSR (0,8%): 5 gambar Collectibles ME sangar garang keren berbeda dengan frame Diamond berkilau.

[F. ALBUM, LEADERBOARD & TRADE]
F1. Album koleksi menampilkan sticker yang sudah didapat (ter-reveal sesuai frame tier-nya) dan yang belum didapat hanya berupa siluet.
F2. Item kembar ditumpuk dalam koleksi untuk persiapan fitur Trade antar user di masa depan.
F3. Setiap item memiliki penanda asal perolehan: hasil capit murni atau hasil trade dari user lain (tercatat dari username siapa).
F4. Leaderboard dihitung dari jumlah Collectibles ME unik yang terbuka (misal 45/90).
F5. Tie-breaker 1 Leaderboard: jika jumlah sama, bandingkan jumlah tier langka terbanyak (SSR -> SS -> A -> B).
F6. Tie-breaker 2 Leaderboard: jika jumlah dan komposisi tier sama persis, pemenangnya yang lebih dulu mencapai angka tersebut (MAX first_obtained_at paling awal).

[G. TOP-UP TOKEN CAPIT (SAWERIA)]
G1. Ketika semua token main habis, tampilkan popup rekomendasi pembelian token melalui saweria.co.
G2. Harga per 1 CCoin Paid adalah Rp 250 (misal Rp 1.000 = 4 CCoin Paid).
G3. Ketentuan transaksi dicantumkan di popup Saweria: nominal tidak bulat dibulatkan ke bawah, wajib mencantumkan kode CAPIT:<username>, dan token bersifat non-refundable.

[H. IDE BARU / TAMBAHAN (TULIS DI SINI SAAT DI JALAN)]
- (tulis ide baru di sini...)


=== REFERENSI TEKNIS (TIDAK PERLU DISALIN KE NOTEPAD) ===

- Instruksi AI saat menerima update rule dari user:
  1. Baca seluruh ide/catatan baru yang ditulis user pada bagian `[H. IDE BARU / TAMBAHAN]`.
  2. Implementasikan perubahan tersebut ke dalam kode (dan schema `capit` bila perlu).
  3. Pindahkan dan rapikan poin ide baru tersebut ke blok aturan yang sesuai (`[A]` s/d `[G]`) di `rules.md`, lalu kosongkan kembali `[H. IDE BARU / TAMBAHAN]` menjadi `- (tulis ide baru di sini...)`.
  4. Selalu perbarui `rules.md` setiap kali ada perubahan atau penambahan aturan game CAPIT.
- Live domain: https://capit.web.id/ (GitHub Pages via .github/workflows/deploy.yml)
- Stack: Vite + React + TypeScript + Three.js (@react-three/fiber, @react-three/drei) + Rapier (@react-three/rapier) + Tailwind CSS + Supabase (`public` core + `capit` schema)
- File utama:
  - src/App.tsx — State utama game, HUD CCoin, menu drawer, D-Pad & keyboard, Auth/Pity/Album/Leaderboard
  - src/lib/supabase.ts — `supabase` (public core) & `supabaseCapit` (schema `capit`)
  - src/components/ClawMachineScene.tsx, Cabinet.tsx, ClawRig.tsx, CapsuleItem.tsx — Mesin capit 3D bertema series, fisika Rapier, optimasi mobile
  - src/data/collectibles.ts, gameModes.ts & src/components/CollectibleArtwork.tsx — 90 Collectibles ME, huruf C-A-P-I-T, mode scalable
  - src/components/AlbumModal.tsx, LeaderboardModal.tsx, AuthModal.tsx, UsernameModal.tsx, SaweriaModal.tsx, PityBonusModal.tsx, CapsuleRevealModal.tsx
  - public/privacy.html, terms.html, robots.txt, sitemap.xml, og-image.jpg, favicon.svg
  - supabase/schema.sql — Schema terisolasi `capit` (wallets, series, user_collectibles, game_config, & RPC CAPIT)
