# Dokumen Konteks & Spesifikasi Perancangan Sistem: Ularlarilurus

> [!NOTE]
> Dokumen ini merangkum seluruh konteks kebutuhan, arsitektur teknis, perancangan basis data, spesifikasi API, algoritma permainan, mekanisme Progressive Web App (PWA), sistem keamanan, serta perancangan antarmuka aplikasi **Ularlarilurus** secara menyeluruh sebagai acuan penyusunan Makalah / Laporan Tugas Akhir.

---

## 1. Identitas Proyek & Pengembang

| Atribut | Keterangan |
|---|---|
| **Nama Aplikasi** | **Ularlarilurus** |
| **Versi Aplikasi** | `1.0.0` |
| **Kategori / Platform** | Game Arkade Klasik (*Snake*) berbasis **Progressive Web App (PWA)** |
| **Mata Kuliah** | Praktikum Pemrograman Perangkat Bergerak (PPB) — Semester 5 (Ganjil 2026) |
| **Nama Pengembang** | Muhammad Zhorif Zaidaan Ramadhan |
| **NIM** | `21120124140140` |
| **Repository Source Code** | `https://github.com/zorifff/UlarLariLurus_TA_PrakPPB` |
| **Arsitektur Backend** | Custom Serverless REST API (Vercel Functions) + Neon Serverless PostgreSQL |
| **Hosting Produksi** | Vercel (SPA + Serverless API dalam satu domain terpadu) |

---

## 2. Latar Belakang, Rumusan Masalah, & Tujuan Perancangan

### 2.1. Latar Belakang
Permainan ular klasik (*Snake*) merupakan salah satu permainan arkade paling ikonik di perangkat bergerak karena mekanikanya yang sederhana namun menantang. Seiring berkembangnya teknologi web modern melalui **Progressive Web App (PWA)**, aplikasi permainan kini dapat dijalankan lintas platform (*Android, iOS, Windows, macOS*) langsung dari peramban web, dapat dipasang (*installable*) ke layar utama layaknya aplikasi *native*, serta tetap dapat dimainkan tanpa koneksi internet (*offline-capable*).

Namun, permainan berbasis web kasual umumnya menghadapi sejumlah tantangan perancangan:
1. **Friksi pengguna saat registrasi**: Keharusan mendaftar menggunakan email dan kata sandi membuat pemain enggan mencoba permainan kasual.
2. **Keterbatasan konektivitas perangkat bergerak**: Ketika pemain kehilangan sinyal di tengah permainan, skor yang dicapai sering kali hilang dan gagal tercatat di papan peringkat.
3. **Kualitas visual dan responsivitas kontrol**: Permainan ular berbasis *grid* konvensional sering kali terasa patah-patah (*frame-by-frame*) dan memiliki jeda input (*input delay*) ketika dikendalikan melalui layar sentuh.
4. **Integritas papan peringkat (*Leaderboard*)**: Tanpa mekanisme autentikasi konvensional, papan peringkat publik rentan terhadap serangan *spam* akun otomatis maupun manipulasi skor palsu (*cheating*).

Berdasarkan latar belakang tersebut, dirancang dan dibangun **Ularlarilurus**, sebuah aplikasi permainan ular berbasis PWA yang menggabungkan pengalaman bermain mulus berkecepatan 60–120 FPS, sistem *buff* strategis pada makanan bonus, papan peringkat global *real-time*, sinkronisasi skor *offline* otomatis, fitur berbagi rekor (*share highscore*) bertautan unik, proteksi keamanan *1 perangkat = 1 akun*, serta panel administrasi pengelolaan akun.

### 2.2. Rumusan Masalah
1. Bagaimana merancang aplikasi permainan bergerak berbasis **PWA** yang dapat dipasang di perangkat dan tetap berfungsi penuh (termasuk penyimpanan antrean skor) dalam kondisi *offline*?
2. Bagaimana membangun *Web Service* (REST API) dan skema basis data relasional mandiri yang mampu mengelola profil pemain, katalog *skin*, rincian makanan per permainan, serta pemeringkatan global secara otomatis dan konsisten?
3. Bagaimana mengimplementasikan mesin permainan (*game engine*) dan *renderer* pada HTML5 Canvas yang menghasilkan pergerakan ular mulus (*smooth sub-tick interpolation*) serta respons belok instan tanpa jeda?
4. Bagaimana mengamankan sistem registrasi tanpa kata sandi dari serangan *spam* akun dan kecurangan skor, sekaligus menyediakan fitur moderasi bagi administrator?

### 2.3. Tujuan Perancangan
1. Menghasilkan aplikasi PWA **Ularlarilurus** yang memenuhi seluruh standar instalabilitas, *offline caching*, dan desain responsif *mobile-first*.
2. Menyediakan layanan **REST API mandiri** di atas basis data PostgreSQL dengan pemicu otomatis (*database trigger*) dan validasi integritas data permainan.
3. Menghadirkan fitur penunjang retensi pemain berupa sistem pembukaan **6 Skin Ular**, **4 Jenis Makanan** (termasuk **Buff Shield** pada buah Jeruk), **Riwayat & Statistik Detail**, serta **Share Highscore** dengan tautan unik.
4. Menyediakan halaman **Admin (`/admin`)** bagi pengembang untuk memantau statistik permainan secara *real-time* dan memoderasi/menghapus akun pemain.

---

## 3. Analisis Kebutuhan Sistem

### 3.1. Pemetaan Ketentuan Wajib Tugas Akhir Praktikum PPB

| No | Ketentuan Tugas Akhir | Implementasi pada Ularlarilurus | Status |
|---|---|---|---|
| 1 | Menggunakan API (*Web Service*) buatan sendiri | Membangun 13 endpoint REST API mandiri pada folder `api/` (Vercel Functions) yang berkomunikasi dengan database Neon PostgreSQL tanpa BaaS pihak ketiga di sisi klien. | Terpenuhi |
| 2 | Memiliki *Bottom Navigation Bar* | Komponen `BottomNav` dengan 5 menu utama: **Main**, **Peringkat**, **Riwayat**, **Skin**, dan **Tentang** (dilengkapi dukungan navigasi *swipe* kiri/kanan). | Terpenuhi |
| 3 | Memiliki minimal 5 halaman | Memiliki **13 rute halaman** aktif (10 halaman sisi pemain/publik + 3 tampilan sisi admin). | Terpenuhi |
| 4 | Minimal 2 halaman utama memiliki *list* yang itemnya dapat diklik ke halaman *detail* | Terdapat **3 alur List-ke-Detail** pada menu utama: (1) *Peringkat* → *Detail Pemain*, (2) *Riwayat* → *Detail Match*, dan (3) *Skin* → *Detail Skin* (ditambah *Daftar Akun Admin* → *Detail Akun*). | Terpenuhi |
| 5 | Memiliki 1 halaman *Profile/About* aplikasi | Halaman **Tentang (`/about`)** memuat deskripsi aplikasi, versi, cara bermain, panduan makanan dinamis dari API, profil pembuat (Nama & NIM), serta tautan GitHub. | Terpenuhi |
| 6 | *Source code* disimpan di GitHub | Tersedia secara publik di repositori GitHub dengan riwayat *commit* terstruktur. | Terpenuhi |
| 7 | PWA di-*deploy* pada *free hosting* | Di-*deploy* secara penuh (SPA Frontend + Serverless API) pada platform **Vercel**. | Terpenuhi |

### 3.2. Kebutuhan Fungsional (*Functional Requirements*)

#### A. Aktor Pemain (*Player*)
1. **Onboarding Tanpa Kata Sandi**: Saat pertama kali membuka aplikasi, sistem menampilkan modal pembuatan *username* (`3–16` karakter alfanumerik dan garis bawah `_`). Sistem membuat UUID unik di sisi klien dan mendaftarkannya ke server dengan aturan **1 perangkat = 1 akun**.
2. **Beranda & Ringkasan Pemain**: Menampilkan sapaan *username*, tombol mulai bermain, tombol instalasi PWA (`Install`), tombol pengaturan, kartu skor terbaik beserta tombol **Share**, peringkat global saat ini, dan *skin* yang sedang dipakai.
3. **Permainan Inti (*Gameplay*)**:
   - Mengendalikan ular di arena berukuran `15×15` menggunakan gestur *swipe* di layar, tombol *D-Pad* virtual, atau papan ketik (`Arrow Keys` / `WASD`, `Space` untuk jeda).
   - Memakan buah utama (**Apel**) dan buah bonus (**Jeruk, Anggur, Buah Naga**) untuk menambah poin dan panjang ular.
   - Memperoleh **Buff Shield** ketika memakan buah **Jeruk**, yang memberikan satu kali kesempatan hidup tambahan ketika menabrak tembok maupun badan sendiri.
   - Penjedaan otomatis (*auto-pause*) ketika tab peramban atau aplikasi berpindah ke latar belakang (`visibilitychange`).
4. **Pencatatan & Sinkronisasi Skor Otomatis**: Saat permainan berakhir (*Game Over*), hasil permainan beserta rincian jumlah tiap buah yang dimakan langsung dikirim ke server. Apabila perangkat sedang *offline*, data disimpan ke antrean lokal dan dikirim otomatis ketika koneksi pulih.
5. **Papan Peringkat Global (*Leaderboard*)**: Menampilkan 50 pemain dengan skor tertinggi secara global, menyorot baris milik pemain sendiri, serta mengizinkan klik pada setiap pemain untuk melihat halaman **Detail Pemain**.
6. **Berbagi Rekor (*Share Highscore*)**: Pemain dapat membagikan capaian skor terbaiknya melalui tautan unik (`/share/:shareCode`) yang selalu menghasilkan kode acak berbeda di setiap klik, menyalinnya ke *clipboard*, atau membagikannya lewat menu *native share* perangkat.
7. **Riwayat & Detail Permainan**: Menampilkan daftar seluruh permainan sebelumnya milik pemain dan menampilkan rincian lengkap per permainan (skor, panjang akhir, durasi, penyebab mati, *skin*, serta tabel kontribusi poin per buah).
8. **Sistem Progresi Skin**: Menampilkan katalog 6 *skin* ular yang terkunci/terbuka berdasarkan capaian `best_score` pemain, lengkap dengan halaman pratinjau papan dan tombol pemasangan *skin*.
9. **Pengaturan Aplikasi & Profil**: Mengubah *username* (tersinkron ke server), mengatur efek suara (*on/off*), efek getar (*on/off*), tingkat kecepatan awal (*Santai, Normal, Cepat*), memasang PWA, serta mereset data lokal perangkat.

#### B. Aktor Administrator (*Developer / Admin*)
1. **Autentikasi Admin Satu Pintu**: Mengakses rute `/admin` dan masuk hanya menggunakan kata sandi rahasia (`ADMIN_PASSWORD`) tanpa memerlukan email karena hanya terdapat satu administrator tunggal (pengembang).
2. **Dasbor Pemantauan Real-Time**: Melihat ringkasan metrik global yang diperbarui otomatis setiap 15 detik (total akun, akun berperingkat, total permainan, rekor skor tertinggi, jumlah permainan 24 jam terakhir, akun baru 24 jam terakhir, dan grafik batang distribusi pemakaian *skin*).
3. **Pencarian, Pengurutan, & Inspeksi Akun**: Mencari pemain berdasarkan *username*, mengurutkan akun berdasarkan *Peringkat*, *Terbaru*, atau *Teraktif*, serta melihat halaman **Detail Akun** yang memuat metrik analitik mendalam (rata-rata skor, ular terpanjang, total waktu bermain, rasio mati tembok vs badan, total per jenis buah yang dimakan, dan 20 riwayat permainan terakhir).
4. **Moderasi & Penghapusan Akun**: Menghapus satu akun pemain tertentu atau menghapus seluruh akun sekaligus (*Hapus Semua Akun*). Ketika akun dihapus, seluruh riwayatnya terhapus bersih dari basis data dan perangkat milik pemain yang bersangkutan otomatis ter-reset kembali ke layar pembuatan *username* baru.

### 3.3. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)
1. **Kinerja & Kemulusan Visual (*Performance*)**: Rendering permainan berjalan mulus mengikuti *refresh rate* layar (60–120 FPS) menggunakan interpolasi posisi sub-tick dan dukungan ketajaman layar kepadatan tinggi (*HiDPI / Retina* hingga `3x devicePixelRatio`).
2. **Responsivitas Input**: Waktu tanggap belokan ular bersifat instan (`0 ms` penundaan visual) melalui mekanisme *sub-tick immediate steering* dan antrean input (*input buffering*).
3. **Keandalan Offline (*Offline First*)**: Seluruh aset antarmuka di-*precache* oleh Service Worker sehingga aplikasi dan arena permainan tetap dapat dibuka dan dimainkan 100% tanpa internet.
4. **Keamanan & Integritas Data**: Server memvalidasi kesesuaian rumus matematis antara skor, panjang ular, dan rincian buah pada setiap pengiriman hasil permainan, membatasi pembuatan akun per perangkat/IP, serta melindungi kredensial basis data dan kata sandi admin agar hanya berada di lingkungan server (*server-only environment variables*).
5. **Desain Antarmuka Konsisten (*Mobile-First Usability*)**: Tata letak satu kolom berlebar maksimum `480px` yang nyaman dioperasikan dengan satu tangan di ponsel, menghormati area aman layar (*safe-area-inset*), serta menyediakan status *Loading*, *Empty*, dan *Error* di setiap halaman berbasis data.

---

## 4. Arsitektur Sistem & Teknologi (*Tech Stack*)

### 4.1. Diagram Arsitektur Sistem

```mermaid
flowchart TB
    subgraph Client["Perangkat Pengguna (Browser / Installed PWA)"]
        UI["React 19 SPA + React Router v7<br/>(Halaman Pemain, Share Publik, & Admin)"]
        Game["Game Module<br/>(Engine Murni + Canvas 2D Renderer + WebAudio)"]
        Storage["Web Storage<br/>(localStorage: profil, settings, syncQueue, deviceId)<br/>(sessionStorage: token sesi admin)"]
        SW["Workbox Service Worker<br/>(Precache App Shell + NetworkFirst /api/*)"]
    end

    subgraph Server["Vercel Serverless Platform"]
        API["Custom REST API (/api/*)<br/>Vercel Functions (Node.js Web Request/Response)"]
        Sec["Middleware Keamanan<br/>(HMAC Admin Auth, Device Hash + HttpOnly Cookie, Anti-Cheat Validator)"]
    end

    subgraph DB["Cloud Database"]
        Neon[("Neon Serverless PostgreSQL<br/>(Tabel: players, matches, match_foods, skins, foods<br/>+ Trigger Statistik + View Leaderboard)")]
    end

    UI <--> Game
    UI <--> Storage
    UI <-->|"Axios HTTP JSON<br/>(+ Header X-Device-Id / Bearer Token)"| SW
    SW <-->|"HTTPS /api/*"| API
    API <--> Sec
    API <-->|"@neondatabase/serverless<br/>(Parameterized SQL over HTTP)"| Neon
```

### 4.2. Spesifikasi Teknologi yang Digunakan

| Lapisan | Teknologi / Pustaka | Versi | Peran dalam Sistem |
|---|---|---|---|
| **Framework UI** | React (JavaScript JSX) | `^19.3.1` | Membangun komponen antarmuka deklaratif berbasis *Functional Components* dan *React Hooks*. |
| **Build Tool & Dev Server** | Vite | `^8.3.8` | Bundler modern berkecepatan tinggi serta menjalankan plugin middleware `/api` lokal (`scripts/vite-plugin-api.js`). |
| **Routing** | React Router DOM | `^7.18.5` | Mengelola navigasi *Single Page Application* (SPA), parameter dinamis (`:playerId`, `:matchId`, `:skinId`, `:shareCode`), dan proteksi rute. |
| **PWA & Service Worker** | `vite-plugin-pwa` + Workbox | `^2.0.0` | Menghasilkan `manifest.webmanifest`, *Service Worker* (`sw.js`) dengan mode `generateSW` & `autoUpdate`, serta *runtime caching*. |
| **HTTP Client** | Axios | `^1.21.1` | Klien HTTP terpusat dengan *request interceptor* (`X-Device-Id`) dan *response interceptor* untuk normalisasi error (`ApiError`). |
| **Grafis & Audio Game** | HTML5 Canvas 2D & Web Audio API | Standar Web | Menggambar arena, ular, buah, serta perisai secara terprogram tanpa *game engine* eksternal; menyintesis efek suara tanpa file audio. |
| **Ikon Antarmuka** | Lucide React + Custom SVG | `^1.73.0` | Ikon vektor konsisten untuk navigasi dan aksi, ditambah komponen SVG kustom (`SnakePreview`, `FoodIcon`). |
| **Styling** | Vanilla CSS3 + CSS Variables | Standar Web | Sistem desain kustom ringan tanpa *framework* CSS eksternal (`index.css`, `App.css`, `Play.css`, `Admin.css`). |
| **Backend API** | Vercel Serverless Functions | Node.js Runtime | Menjalankan endpoint REST API mandiri berbasis standar Web `Request` dan `Response`. |
| **Basis Data** | Neon Serverless PostgreSQL | `@neondatabase/serverless ^1.2.1` | Penyimpanan relasional awan dengan koneksi HTTP *serverless*, transaksi atomik, *trigger* PL/pgSQL, dan *database view*. |
| **Kualitas Kode** | Oxlint | `^1.93.0` | Pemeriksaan statis kode (*linting*) ultra-cepat dengan 104 aturan aktif. |

---

## 5. Perancangan Basis Data (*Database Design*)

### 5.1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    SKINS ||--o{ PLAYERS : "dipakai aktif oleh"
    PLAYERS ||--o{ MATCHES : "memainkan"
    SKINS ||--o{ MATCHES : "dipakai pada match"
    MATCHES ||--o{ MATCH_FOODS : "mencatat rincian"
    FOODS ||--o{ MATCH_FOODS : "dimakan dalam"

    SKINS {
        int id PK
        text name UK
        text description
        text head_color
        text body_color
        text body_color_alt
        int unlock_score
        int sort_order
    }

    FOODS {
        text id PK
        text name
        text description
        int points
        text color
        numeric spawn_chance
        int lifetime_ticks
        boolean is_bonus
        int sort_order
    }

    PLAYERS {
        uuid id PK
        text username UK
        int skin_id FK
        int best_score
        int total_games
        int total_food
        timestamptz best_score_at
        text device_hash UK
        text ip_hash
        timestamptz created_at
    }

    MATCHES {
        uuid id PK
        uuid player_id FK
        int skin_id FK
        int score
        int snake_length
        int food_eaten
        int duration_seconds
        text death_cause
        int grid_size
        timestamptz played_at
    }

    MATCH_FOODS {
        uuid match_id PK_FK
        text food_id PK_FK
        int quantity
    }
```

### 5.2. Spesifikasi Tabel & Kamus Data

1. **Tabel Master `public.skins`**
   Menyimpan katalog warna tampilan ular yang dapat dibuka oleh pemain.
   - Aturan validasi: kode warna wajib berformat heksadesimal `#RRGGBB`, `unlock_score >= 0`.
   - **Data awal (*Seed Data*)**:
     | ID | Nama Skin | Kepala | Badan Utama | Badan Belang | Syarat Skor (`unlock_score`) |
     |---|---|---|---|---|---|
     | 1 | Oranye Klasik | `#993C1D` | `#D85A30` | `#E8703F` | `0` (bawaan) |
     | 2 | Daun Muda | `#27500A` | `#639922` | `#7FB13A` | `50` |
     | 3 | Biru Laut | `#0C447C` | `#378ADD` | `#5A9FE6` | `150` |
     | 4 | Ungu Anggur | `#3C3489` | `#7F77DD` | `#958EE4` | `300` |
     | 5 | Kopi Susu | `#633806` | `#BA7517` | `#D08F33` | `500` |
     | 6 | Lebah Emas | `#2C2C2A` | `#EF9F27` | `#444441` | `1.000` |

2. **Tabel Master `public.foods`**
   Menyimpan parameter jenis buah di dalam permainan dan panduan makanan.
   - **Data awal (*Seed Data*)**:
     | ID (`slug`) | Nama | Poin | Warna | Jenis | Peluang Muncul | Durasi (`lifetime_ticks`) | Efek Khusus |
     |---|---|---|---|---|---|---|---|
     | `apple` | Apel | `+10` | `#E24B4A` | Utama (`is_bonus=false`) | `100%` (selalu ada 1) | Permanen (`null`) | Menambah skor & panjang |
     | `orange` | Jeruk | `+20` | `#EF9F27` | Bonus (`is_bonus=true`) | `20%` (`0.20`) | `50` langkah | **Buff Shield** (1× tahan tabrakan) |
     | `grape` | Anggur | `+30` | `#7F77DD` | Bonus (`is_bonus=true`) | `12%` (`0.12`) | `40` langkah | Poin bonus tinggi |
     | `dragonfruit` | Buah Naga | `+50` | `#D4537E` | Bonus (`is_bonus=true`) | `5%` (`0.05`) | `30` langkah | Poin bonus langka terbesar |

3. **Tabel Transaksi `public.players`**
   Menyimpan akun pemain beserta agregat statistiknya.
   - `id` (`uuid`): Dibuat di sisi klien menggunakan `crypto.randomUUID()`.
   - `username` (`text`): Panjang 3–16 karakter (`^[A-Za-z0-9_]+$`), dijaga keunikannya tanpa membedakan huruf besar/kecil melalui indeks unik `players_username_lower_idx ON players (lower(username))`.
   - `device_hash` (`text`) & `ip_hash` (`text`): Hash HMAC-SHA256 dari identitas perangkat dan alamat IP untuk menegakkan aturan **1 perangkat = 1 akun** (`UNIQUE INDEX players_device_hash_idx WHERE device_hash IS NOT NULL`).
   - `best_score`, `total_games`, `total_food`, `best_score_at`: Kolom agregat yang **tidak pernah diubah langsung oleh klien**, melainkan diperbarui otomatis oleh *trigger* basis data.

4. **Tabel Transaksi `public.matches`**
   Mencatat setiap sesi permainan yang telah selesai (*game over*).
   - Memiliki relasi *foreign key* `player_id -> players(id) ON DELETE CASCADE` sehingga penghapusan akun pemain otomatis membersihkan seluruh riwayat permainannya.
   - Constraint validasi: `score >= 0`, `snake_length >= 1`, `death_cause IN ('wall', 'self')`, `grid_size BETWEEN 5 AND 50`.

5. **Tabel Relasi `public.match_foods`**
   Tabel penghubung *many-to-many* antara `matches` dan `foods` (`PRIMARY KEY (match_id, food_id)`, `ON DELETE CASCADE`) untuk menyimpan berapa banyak masing-masing jenis buah yang dimakan dalam satu permainan.

### 5.3. Trigger & View pada Basis Data
- **Trigger `trg_matches_after_insert` (`apply_match_to_player()`)**:
  Setiap kali baris baru masuk ke `public.matches`, fungsi PL/pgSQL secara atomik menambah `total_games + 1`, menjumlahkan `total_food + NEW.food_eaten`, memperbarui `best_score = GREATEST(best_score, NEW.score)`, dan mencatat `best_score_at = NEW.played_at` apabila skor baru melampaui rekor lama.
- **View `public.leaderboard`**:
  Menghitung peringkat pemain aktif (`WHERE best_score > 0`) secara *up-to-date* menggunakan `RANK() OVER (ORDER BY p.best_score DESC)::int` yang digabungkan (`JOIN`) dengan informasi warna *skin* dari tabel `skins`. Jika dua pemain memiliki skor terbaik yang sama, urutan tampilan diprioritaskan bagi pemain yang mencapai skor tersebut lebih dahulu (`best_score_at ASC`).

---

## 6. Perancangan Web Service (REST API)

Seluruh komunikasi data antara aplikasi klien dan basis data dilakukan melalui endpoint REST API buatan sendiri di dalam direktori `api/` (maksimal 9 file rute sehingga efisien dan berada di bawah batas 12 fungsi pada paket Vercel Hobby).

### 6.1. Standar Protokol & Penanganan Error
- **Format Pertukaran Data**: JSON murni dengan penamaan atribut `snake_case` selaras dengan skema basis data.
- **Tipe Data Numerik**: Hasil agregasi PostgreSQL (`bigint`/`numeric`) di-*cast* secara eksplisit (`::int`, `::float8`) di dalam query SQL agar diterima klien sebagai tipe `number` JavaScript, bukan `string`.
- **Normalisasi Error**: Seluruh pengecualian (*exception*) ditangkap oleh pembungkus `handle()` di `api/_lib/http.js` dan dikembalikan dalam format seragam:
  ```json
  {
    "error": {
      "code": "KODE_ERROR",
      "message": "Pesan penjelasan dalam Bahasa Indonesia."
    }
  }
  ```
  Termasuk pemetaan otomatis kode error PostgreSQL (`23505` → `409 DUPLICATE`, `23503` → `400 INVALID_REFERENCE`, `23514` → `400 CHECK_VIOLATION`, `22P02` → `400 INVALID_FORMAT`).

### 6.2. Daftar Lengkap Endpoint API

| Kategori | Method & Path | File Handler | Fungsi & Aturan Bisnis |
|---|---|---|---|
| **Diagnostik** | `GET /api/health` | `api/health.js` | Memeriksa koneksi ke Neon Postgres, waktu server, serta jumlah seed *skin* & makanan. |
| **Publik** | `GET /api/leaderboard?limit=50` | `api/leaderboard.js` | Mengambil daftar peringkat teratas dari view `leaderboard`. |
| **Master** | `GET /api/skins` | `api/skins/index.js` | Mengambil seluruh katalog *skin* terurut berdasarkan `sort_order`. |
| **Master** | `GET /api/skins/:id` | `api/skins/[id].js` | Mengambil detail satu *skin* berdasarkan ID. |
| **Master** | `GET /api/foods` | `api/foods.js` | Mengambil daftar seluruh makanan beserta poin, warna, dan peluang kemunculannya. |
| **Pemain** | `GET /api/players?username=` | `api/players/index.js` | Mengecek ketersediaan *username* (`{ username, available }`). |
| **Pemain** | `POST /api/players` | `api/players/index.js` | Mendaftarkan akun baru (`{ id, username }`), memeriksa batas **1 perangkat = 1 akun** (`device_hash` & `ip_hash`), memulihkan akun bila *username* milik perangkat yang sama, dan menyetel `HttpOnly Cookie` `ull_did`. |
| **Pemain** | `GET /api/players/:id` | `api/players/[id].js` | Mengambil profil pemain, objek `skin` aktif, dan posisi `rank` terkini (mengembalikan `404 PLAYER_NOT_FOUND` jika akun telah dihapus admin). |
| **Pemain** | `PATCH /api/players/:id` | `api/players/[id].js` | Memperbarui `username` dan/atau `skin_id`. Menolak kolom lain (`400 FIELD_NOT_ALLOWED`) dan menolak pemakaian *skin* yang syarat skornya belum terpenuhi (`403 SKIN_LOCKED`). |
| **Permainan** | `GET /api/matches?player_id=&limit=` | `api/matches/index.js` | Mengambil riwayat permainan milik pemain tertentu terurut dari yang terbaru. |
| **Permainan** | `POST /api/matches` | `api/matches/index.js` | Memvalidasi keaslian skor & rincian buah (anti-cheat), lalu menyimpan data ke `matches` dan `match_foods` dalam satu transaksi (`sql.transaction`) secara **idempoten** (`ON CONFLICT (id) DO NOTHING`). |
| **Permainan** | `GET /api/matches/:id` | `api/matches/[id].js` | Mengambil detail lengkap satu permainan beserta `username`, objek `skin`, dan rincian array `foods`. |
| **Admin** | `POST /api/admin` | `api/admin/index.js` | Memverifikasi `ADMIN_PASSWORD` dan menerbitkan token sesi Bearer bertanda tangan HMAC-SHA256 (berlaku 12 jam). |
| **Admin** | `GET /api/admin` | `api/admin/index.js` | *(Wajib Bearer Token)* Mengambil metrik global, statistik pemakaian tiap *skin*, dan daftar seluruh akun pemain beserta peringkat & waktu aktif terakhir. |
| **Admin** | `DELETE /api/admin` | `api/admin/index.js` | *(Wajib Bearer Token)* Mengosongkan seluruh akun pemain dan riwayat permainan (`TRUNCATE ... CASCADE`). |
| **Admin** | `GET /api/admin/players/:id` | `api/admin/players/[id].js` | *(Wajib Bearer Token)* Mengambil analitik mendalam satu akun (rata-rata skor, ular terpanjang, waktu main, rasio kematian, akumulasi per jenis buah, 20 match terakhir). |
| **Admin** | `DELETE /api/admin/players/:id` | `api/admin/players/[id].js` | *(Wajib Bearer Token)* Menghapus satu akun pemain beserta seluruh progres dan riwayatnya. |

---

## 7. Perancangan Mekanika Game & Algoritma Inti

Modul permainan dirancang menggunakan prinsip **Separation of Concerns** yang memisahkan logika murni dari manipulasi DOM/React:
- `src/game/engine.js`: Mesin status murni (*pure state machine*: `createGame`, `tick`, `turn`, `steerImmediate`) tanpa referensi ke Canvas maupun React.
- `src/game/renderer.js`: Menggambar status permainan ke konteks 2D HTML5 Canvas.
- `src/game/input.js` & `src/game/sound.js`: Penanganan gestur *swipe*/papan ketik dan sintesis audio WebAudio.
- `src/components/GameCanvas.jsx` & `src/pages/Play.jsx`: Jembatan siklus hidup React dan HUD permainan.

### 7.1. Aturan Arena & Kecepatan Dinamis
- **Ukuran Arena**: `15×15` petak (`GRID_SIZE = 15`, total `225` petak).
- **Kondisi Awal**: Ular memiliki panjang awal `3` ruas (`INITIAL_LENGTH = 3`) di sisi kiri tengah arena dan menghadap ke kanan. Buah Apel pertama dipastikan tidak muncul lurus di baris yang sama tepat di depan kepala ular.
- **Akselerasi Kecepatan (*Tick Interval*)**:
  - Kecepatan awal dipilih pengguna: **Santai** (`180 ms/tick`), **Normal** (`150 ms/tick`), atau **Cepat** (`120 ms/tick`).
  - Setiap kali ular memakan buah apa pun, interval *tick* berkurang `4 ms` (`TICK_STEP = 4`) hingga mencapai batas tercepat `80 ms/tick` (`MIN_TICK = 80`).

### 7.2. Interpolasi Sub-Tick (Gerakan Mulus 60–120 FPS)
Untuk menghilangkan kesan patah-patah (*frame-by-frame*) khas permainan berbasis petak, *engine* menyimpan posisi *tick* sebelumnya (`prevSnake`) dan posisi *tick* saat ini (`snake`). Pada setiap frame layar (`requestAnimationFrame`), *loop* waktu menghitung rasio progres sub-tick $t \in [0, 1]$:

$$t = \min\left(1, \frac{\text{accumulator\_ms}}{\text{tickMs}}\right)$$

Posisi visual setiap ruas ke-$i$ dihitung secara kontinu menggunakan interpolasi linier:

$$P_i(t) = P_{i,\text{prev}} + \left(P_{i,\text{curr}} - P_{i,\text{prev}}\right) \cdot t$$

Pada saat ruas melewati titik belok 90°, *renderer* menggambar kapsul sudut membulat dari titik interpolasi menuju pusat petak sudut sehingga tubuh ular tetap menyatu utuh tanpa celah kosong. Buah yang baru dimakan (`justAte`) juga menyusut secara bertahap ketika kepala ular melintasinya, sementara buah baru muncul dengan animasi *pop-in*.

### 7.3. Algoritma Respons Belok Instan (`steerImmediate`)
Pada permainan ular berbasis *tick* biasa, penekanan tombol di tengah langkah harus menunggu sisa waktu *tick* (hingga `150 ms`) sebelum ular berbelok, sehingga terasa lambat (*input lag*). Fungsi `steerImmediate` menghilangkan penundaan tersebut berdasarkan nilai progres sub-tick $t$:
1. **Fase Paruh Awal ($t < 0.5$)**: Apabila antrean kosong dan ular belum dialihkan pada langkah ini, langkah berjalan saat ini langsung dibatalkan ke `prevState` dan diarahkan ulang (*redirect*) ke arah baru seketika itu juga.
2. **Fase Paruh Akhir ($t \ge 0.5$)**: Langkah menuju petak di depan diselesaikan seketika (*advance*), akumulator waktu di-reset ke `0`, dan ular langsung mulai bergerak ke arah belokan baru pada frame yang sama.
3. **Manuver Beruntun Cepat (*Input Queueing*)**: Apabila pemain menekan dua arah secara sangat cepat (misalnya untuk berputar balik *U-turn*), input kedua dimasukkan ke dalam antrean (`MAX_QUEUED_TURNS = 2`) agar belokan pertama tidak tertimpa. Mata ular di *renderer* juga langsung melirik ke arah antrean belokan berikutnya.

### 7.4. Mekanika Makanan Bonus & Buff Shield (Buah Jeruk)
- **Kemunculan Bonus (`rollBonus`)**: Setiap kali ular selesai memakan buah dan belum ada buah bonus aktif di arena, sistem mengocok angka acak $r \in [0, 1)$ terhadap peluang kumulatif makanan bonus (`Jeruk 20%`, `Anggur 12%`, `Buah Naga 5%`). Buah bonus memiliki umur terbatas (`lifetime_ticks`) dan berkedip pada `15 tick` terakhir (`BLINK_TICKS = 15`) sebagai tanda peringatan sebelum menghilang.
- **Mekanika Buff Shield**:
  - Memakan buah **Jeruk (`orange`)** mengaktifkan status `shield = true`, menampilkan cincin perisai emas berdenyut (`#EF9F27`) di sekeliling kepala ular serta indikator **`Shield Aktif`** di bagian atas arena.
  - **Penyelamatan Tabrakan Tembok**: Jika kepala ular akan keluar batas arena saat `shield` aktif, ular tidak mati. Fungsi `pickShieldWallDirection` mengevaluasi dua arah tegak lurus yang tersedia, memprioritaskan petak yang bebas dari tubuh ular sendiri dan memiliki jarak bebas paling panjang ke tembok seberang, lalu membelokkan ular otomatis menyusuri tepi arena sambil memecahkan perisai (`shield = false`).
  - **Penyelamatan Tabrakan Badan Sendiri**: Jika kepala ular menabrak ruas badannya sendiri saat `shield` aktif, perisai pecah (`shield = false`) dan kepala ular diizinkan menembus ruas tersebut untuk melanjutkan permainan, diiringi efek suara perisai dan getaran haptik singkat (`60 ms`).

### 7.5. Sintesis Audio Prosedural (WebAudio API)
Seluruh efek suara permainan (`start`, `eat`, `bonus`, `shield`, dan `die`) dibangkitkan secara matematis di peramban menggunakan `AudioContext`, `OscillatorNode` (gelombang `square`, `triangle`, dan `sawtooth`), serta amplop volume eksponensial (`GainNode`). Pendekatan ini membuat ukuran *bundle* aplikasi sangat hemat karena tidak membutuhkan unduhan aset file audio eksternal dan memiliki latensi pemutaran mendekati nol.

---

## 8. Perancangan Progressive Web App (PWA) & Sinkronisasi Offline

### 8.1. Manifest & Strategi Caching Workbox
- **Web App Manifest**: Dikonfigurasi pada `vite.config.js` dengan `display: 'standalone'`, `orientation: 'portrait'`, `lang: 'id'`, `theme_color: '#173404'`, `background_color: '#173404'`, serta ikon berukuran `192×192`, `512×512`, dan `512×512 maskable` beserta `apple-touch-icon.png` dan `favicon.svg`.
- **Precaching App Shell**: Workbox menyimpan seluruh bundel `js, css, html, svg, png, webmanifest, woff2` di penyimpanan lokal peramban sehingga antarmuka dan mesin permainan dapat dimuat secara instan meskipun tanpa jaringan.
- **Runtime Caching API (`NetworkFirst`)**: Permintaan `GET` ke `/api/*` (selain `/api/admin`) menggunakan strategi `NetworkFirst` dengan `networkTimeoutSeconds: 5` pada cache `api-cache` (maksimal 100 entri selama 7 hari). Saat online, pemain selalu mendapat data terbaru; saat offline atau koneksi lambat, halaman Peringkat, Skin, Riwayat, dan Panduan Makanan tetap tampil menggunakan data terakhir yang tersimpan, ditambah fallback konstanta lokal (`FALLBACK_FOODS` dan `FALLBACK_SKINS`) apabila aplikasi baru pertama kali dibuka saat offline.

### 8.2. Alur Sinkronisasi Antrean Skor Offline (`syncQueue`)

```mermaid
sequenceDiagram
    actor P as Pemain
    participant App as Play.jsx / App.jsx
    participant LS as localStorage (ull:pendingMatches)
    participant API as POST /api/matches
    participant DB as Neon PostgreSQL

    P->>App: Permainan selesai (Game Over)
    App->>App: Buat UUID match di client + hitung rincian buah
    App->>API: Kirim payload match
    alt Sedang Online & Server Merespons 201
        API->>DB: Transaksi INSERT matches & match_foods + Trigger Player
        API-->>App: 201 Created (skor & peringkat terbaru)
        App-->>P: Tampilkan tautan "Detail Permainan"
    else Sedang Offline / Gangguan Jaringan
        API-->>App: Network Error / Timeout (isRetryable = true)
        App->>LS: enqueueMatch(payload)
        App-->>P: Info "Offline. Skor dikirim otomatis saat online."
        Note over App,LS: Koneksi internet kembali menyala (event 'online' / buka ulang app)
        App->>LS: flushQueue() membaca daftar antrean
        App->>API: Kirim ulang payload dengan UUID match yang sama
        API->>DB: INSERT ... ON CONFLICT (id) DO NOTHING (Idempoten, bebas duplikat)
        API-->>App: 201 / 200 OK
        App->>LS: Hapus match dari antrean lokal
    end
```

### 8.3. Manajemen Penyimpanan Sisi Klien
Seluruh akses ke penyimpanan lokal dibungkus dalam modul terpusat `src/services/storage.js` dengan `try/catch` (dilengkapi *in-memory fallback* apabila peramban berada dalam mode privat ketat) dan disinkronkan secara reaktif antar-komponen menggunakan hook `useSyncExternalStore`:
- `localStorage['ull:deviceId']`: UUID permanen penanda perangkat (dipertahankan meskipun pengguna menekan tombol *Reset data lokal*).
- `localStorage['ull:player']`: Identitas aktif `{ id, username, skinId }`.
- `localStorage['ull:settings']`: Preferensi `{ sound, vibrate, speed }`.
- `localStorage['ull:pendingMatches']`: Daftar hasil permainan *offline* yang menunggu dikirim.
- `localStorage['ull:localBest']`: Rekor skor tertinggi lokal sebagai cadangan tampilan saat offline.
- `localStorage['ull:accountRemoved']`: Penanda sementara apabila akun baru saja dihapus oleh Admin agar layar *Onboarding* menampilkan pemberitahuan yang sesuai.
- `sessionStorage['ull:adminToken']`: Token sesi login Admin yang otomatis terhapus begitu tab peramban ditutup.

---

## 9. Sistem Keamanan, Anti-Spam, & Anti-Cheat

1. **Pembatasan 1 Perangkat = 1 Akun (`api/_lib/device.js` & `api/players/index.js`)**:
   - Setiap permintaan API menyertakan header `X-Device-Id` dan cookie `ull_did` (`HttpOnly`, `SameSite=Lax`, berumur 1 tahun) yang ditandatangani dengan HMAC-SHA256 di server sehingga tidak dapat dipalsukan melalui JavaScript klien.
   - Server menyimpan hash satu arah `device_hash` (dengan *unique index*) dan `ip_hash` pada tabel `players`.
   - Jika satu perangkat atau alamat IP yang sudah memiliki akun mencoba mendaftarkan *username* baru lainnya, server menolak dengan status `403 DEVICE_LIMIT`.
   - Namun, apabila pengguna hanya kehilangan data peramban dan memasukkan kembali *username* miliknya sendiri pada perangkat yang sama, server mengenali kecocokan tersebut dan **memulihkan akun lamanya** beserta seluruh progresnya. Perangkat baru dapat membuat *username* berbeda apabila akun sebelumnya telah dihapus oleh Admin.

2. **Validasi Anti-Cheat Skor di Server (`api/matches/index.js`)**:
   Server tidak mempercayai angka skor mentah dari klien, melainkan memverifikasi konsistensi aturan permainan secara ketat:
   - Panjang akhir ular wajib memenuhi persamaan: $\text{snake\_length} = 3 + \text{food\_eaten}$ dan tidak boleh melebihi kapasitas petak arena ($\text{grid\_size}^2 = 225$).
   - Jumlah seluruh item pada rincian array `foods` wajib sama persis dengan nilai `food_eaten`.
   - Nilai `score` wajib sama persis dengan hasil perkalian jumlah masing-masing buah terhadap bobot poin resminya ($\sum \text{qty}_i \times \text{poin}_i$). Pengiriman skor rekayasa melalui skrip eksternal akan langsung ditolak dengan status `400 INVALID_MATCH`.

3. **Keamanan Panel Admin & Sinkronisasi Penghapusan Akun**:
   - Kata sandi admin (`ADMIN_PASSWORD`) disimpan eksklusif di lingkungan server tanpa awalan `VITE_` sehingga tidak pernah masuk ke bundel kode peramban.
   - Pemeriksaan kata sandi menggunakan fungsi kriptografi `crypto.timingSafeEqual` di atas hash HMAC-SHA256 untuk mencegah *timing attack*, ditambah penundaan sengaja selama `700 ms` ketika sandi salah untuk menghambat percobaan *brute-force*.
   - Di sisi pemain, hook `useAccountGuard` memeriksa keabsahan akun ke server setiap kali aplikasi dibuka, berpindah halaman, tab kembali aktif, koneksi menyala, dan secara berkala tiap 30 detik. Jika akun telah dihapus oleh Admin (kode khusus `404 PLAYER_NOT_FOUND`), fungsi `wipeRemovedAccount` langsung membersihkan seluruh progres lokal dan mengembalikan pemain ke layar *Onboarding*.

---

## 10. Perancangan Antarmuka (UI/UX), Navigasi, & Fitur Unggulan

### 10.1. Sistem Desain & Palet Warna
Antarmuka dirancang dengan pendekatan **Mobile-First** (satu kolom terpusat, lebar maksimum `480px`) bertema hutan hijau gelap yang memberi kontras tinggi terhadap papan permainan berwarna rumput cerah dan aksen oranye ular:

| Token CSS | Kode Hex | Penggunaan pada UI |
|---|---|---|
| `--bg` | `#173404` | Latar belakang utama aplikasi & tema PWA |
| `--surface` / `--surface-2` | `#27500A` / `#2f5f0e` | Permukaan kartu, modal, tombol sekunder, dan *Bottom Navigation Bar* |
| `--border` | `#3B6D11` | Garis tepi kartu, tombol, dan bingkai luar papan permainan |
| `--board-a` / `--board-b` | `#97C459` / `#A8D06A` | Pola kotak-kotak papan catur arena permainan |
| `--accent` / `--on-accent` | `#97C459` / `#173404` | Tombol aksi utama (*Primary CTA*), indikator menu aktif, dan bilah progres |
| `--text` / `--text-muted` | `#EAF3DE` / `#C0DD97` | Teks utama kontras tinggi dan teks keterangan pendukung |
| `--snake-orange` | `#E8703F` | Warna aksen peringatan halus, border input salah sandi admin, dan aksi hapus akun |
| `--danger` | `#E24B4A` | Indikator *offline* dan status error jaringan |

### 10.2. Peta Alur Navigasi Aplikasi

```mermaid
flowchart TD
    Entry(["Buka Aplikasi"]) --> CheckPath{"Path URL?"}
    CheckPath -->|"/admin/*"| AdminAuth{"Sesi Admin Valid?"}
    AdminAuth -->|Belum| AdminLogin["Login Admin (/admin)<br/>Input Kata Sandi"]
    AdminLogin -->|Berhasil| AdminDash["Dashboard Admin (/admin)<br/>Statistik Real-Time, Cari/Urut, Hapus Semua"]
    AdminAuth -->|Sudah| AdminDash
    AdminDash -->|"Klik Akun"| AdminDetail["Detail Akun Admin<br/>(/admin/players/:playerId)"]

    CheckPath -->|"/share/:shareCode"| SharePage["Halaman Publik Highscore Pemain<br/>(/share/:shareCode)"]

    CheckPath -->|"Rute Utama"| HasPlayer{"Sudah Punya<br/>Username?"}
    HasPlayer -->|Belum / Dihapus Admin| Onboarding["Onboarding Modal<br/>Buat Username"]
    Onboarding -->|Terdaftar| Home

    HasPlayer -->|Sudah| Home["1. Main / Beranda (/)<br/>Install PWA, Share Highscore, Pengaturan"]
    Home <-->|"Swipe / BottomNav"| LB["2. Peringkat (/leaderboard)"]
    LB <-->|"Swipe / BottomNav"| Hist["3. Riwayat (/history)"]
    Hist <-->|"Swipe / BottomNav"| Skins["4. Skin (/skins)"]
    Skins <-->|"Swipe / BottomNav"| About["5. Tentang (/about)"]

    Home -->|"Klik Main"| Play["Arena Permainan Fullscreen (/play)"]
    Home -->|"Klik Ikon Gear"| Settings["Pengaturan (/settings)"]
    Play -->|"Game Over -> Detail Permainan"| MatchDetail
    LB -->|"Klik Baris Pemain"| PlayerDetail["Detail Pemain (/leaderboard/:playerId)"]
    Hist -->|"Klik Baris Match"| MatchDetail["Detail Match (/history/:matchId)"]
    Skins -->|"Klik Kartu Skin"| SkinDetail["Detail Skin (/skins/:skinId)"]
```

### 10.3. Navigasi Geser (*Horizontal Swipe Navigation*) & Share Highscore Unik
1. **Navigasi Geser Antar-Menu Utama (`useSwipeNav.js`)**:
   Selain menekan ikon pada `BottomNav`, pengguna dapat menggeser layar secara horizontal (dari kanan ke kiri untuk maju ke menu berikutnya, dan dari kiri ke kanan untuk kembali ke menu sebelumnya) baik menggunakan sentuhan jari di ponsel maupun *drag* tetikus di komputer. Sistem menerapkan rasio sudut horizontal (`|dx| >= 1.35 * |dy|`, jarak minimal `56px`) sehingga tidak pernah berbenturan dengan pengguliran (*scroll*) vertikal halaman, dilengkapi transisi animasi geser halus.
2. **Mekanisme Share Highscore Bertautan Unik (`src/utils/share.js`)**:
   Ketika pengguna menekan tombol **Share** pada kartu *Skor terbaik* di Beranda maupun di halaman Detail Pemain, fungsi `createShareUrl` mengenkode UUID 128-bit pemain menjadi string ringkas **Base64URL** sepanjang 22 karakter lalu menggabungkannya dengan **8 karakter kriptografis acak (`crypto.getRandomValues`)**:
   - Format URL: `https://<domain>/share/<22-char-encoded-uuid>-<8-char-random-nonce>`
   - Setiap kali tombol *Share* ditekan, *nonce* baru dibangkitkan sehingga menghasilkan URL unik yang selalu berbeda, otomatis disalin ke *clipboard*, memicu dialog berbagi bawaan sistem operasi (`navigator.share`), dan dapat dibuka secara publik tanpa mengharuskan penerima memiliki akun terlebih dahulu.

---

## 11. Struktur Direktori Proyek

```text
UlarLariLurus/
├── api/                          # Custom REST API (Vercel Serverless Functions)
│   ├── _lib/                     # Modul internal server (bukan endpoint publik)
│   │   ├── admin.js              # Autentikasi kata sandi & token HMAC-SHA256 admin
│   │   ├── db.js                 # Inisialisasi koneksi Neon Serverless Postgres
│   │   ├── device.js             # Identifikasi perangkat, IP hash, & signed cookie ull_did
│   │   ├── http.js               # Pembungkus response JSON, pembaca body, & normalisasi error
│   │   └── validate.js           # Validasi UUID, username, bilangan bulat, & limit query
│   ├── admin/
│   │   ├── index.js              # POST login, GET ringkasan & daftar akun, DELETE semua akun
│   │   └── players/[id].js       # GET analitik detail akun & DELETE satu akun pemain
│   ├── matches/
│   │   ├── index.js              # GET daftar match & POST simpan match (+ validasi anti-cheat)
│   │   └── [id].js               # GET detail satu match beserta rincian buah
│   ├── players/
│   │   ├── index.js              # GET cek username & POST registrasi (1 perangkat = 1 akun)
│   │   └── [id].js               # GET detail pemain & PATCH ganti username/skin
│   ├── skins/
│   │   ├── index.js              # GET daftar skin
│   │   └── [id].js               # GET detail satu skin
│   ├── foods.js                  # GET daftar makanan & parameter bonus
│   ├── health.js                 # GET pengecekan kesehatan API & database
│   └── leaderboard.js            # GET daftar peringkat global
├── db/
│   └── schema.sql                # DDL lengkap: tabel, indeks, trigger, view, & seed data
├── docs/
│   ├── ERD.md                    # Dokumentasi skema basis data & endpoint REST
│   └── KONTEKS_PERANCANGAN.md    # Dokumen konteks perancangan lengkap untuk makalah TA
├── public/                       # Aset statis & ikon PWA (favicon.svg, icon-192, icon-512)
├── scripts/
│   └── vite-plugin-api.js        # Middleware Vite peniru Vercel Functions saat dev & preview lokal
├── src/
│   ├── components/               # Komponen UI reusable (BottomNav, GameCanvas, SnakePreview,
│   │                             # FoodIcon, OnboardingModal, MatchListItem, PWABadge, dll.)
│   ├── config/
│   │   └── api.js                # Konfigurasi Axios, header X-Device-Id, & class ApiError
│   ├── game/                     # Mesin permainan terisolasi dari React/DOM
│   │   ├── constants.js          # Konstanta grid, kecepatan, serta fallback makanan & skin
│   │   ├── engine.js             # State machine murni, belok instan, & logika Buff Shield
│   │   ├── input.js              # Pemetaan tombol keyboard & deteksi gestur swipe arena
│   │   ├── renderer.js           # Penggambaran Canvas 2D, interpolasi 60fps, & aura Shield
│   │   └── sound.js              # Efek suara synthesizer WebAudio & getaran haptik
│   ├── hooks/                    # Custom React Hooks (usePlayer, useAccountGuard, useSwipeNav,
│   │                             # useFetch, usePolling, useInstallPrompt, useAdminSession, dll.)
│   ├── pages/                    # Komponen halaman aplikasi
│   │   ├── admin/                # Area Admin (AdminApp, AdminLogin, AdminDashboard,
│   │   │                         # AdminPlayerDetail, DeleteAccountDialog, Admin.css)
│   │   ├── Home.jsx              # Beranda utama, tombol Install, & Share Highscore
│   │   ├── Play.jsx & Play.css   # Halaman permainan layar penuh, HUD, D-Pad, & modal Game Over
│   │   ├── Leaderboard.jsx       # Daftar peringkat global
│   │   ├── PlayerDetail.jsx      # Detail statistik pemain & tampilan publik tautan /share/:code
│   │   ├── History.jsx           # Riwayat permainan pribadi & status antrean offline
│   │   ├── MatchDetail.jsx       # Rincian satu permainan & kontribusi poin per buah
│   │   ├── Skins.jsx             # Katalog grid skin ular
│   │   ├── SkinDetail.jsx        # Pratinjau papan skin, progres skor, & pemasangan skin
│   │   ├── About.jsx             # Informasi aplikasi, panduan makanan, & profil pembuat
│   │   ├── Settings.jsx          # Pengaturan username, audio, getar, kecepatan, & reset lokal
│   │   └── NotFound.jsx          # Halaman 404 rute tidak ditemukan
│   ├── services/                 # Lapisan komunikasi API, localStorage, & antrean sinkronisasi
│   ├── utils/                    # Utilitas format angka/tanggal, generator UUID, & kode Share
│   ├── App.jsx & App.css         # Root komponen, konfigurasi rute, & gaya antarmuka utama
│   └── main.jsx & index.css      # Titik masuk React & variabel token desain global
├── .env.example                  # Contoh konfigurasi DATABASE_URL & ADMIN_PASSWORD
├── vercel.json                   # Aturan rewrite SPA untuk Vercel
└── vite.config.js                # Konfigurasi Vite, plugin API lokal, & Workbox PWA
```
