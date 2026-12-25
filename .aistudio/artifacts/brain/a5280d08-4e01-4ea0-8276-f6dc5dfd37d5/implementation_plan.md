# Laris — Interaksi Spasial & Kedalaman Liquid Glass

Rencana ini menambahkan enam efek interaktif premium—**Magnetic Button**, **Spotlight Card**, **3D Tilt Card**, **Scroll Reveal**, **Floating Pill Navigation** (termasuk sidebar mengambang terpisah), serta **Parallax Scroll Depth** berlapis—di seluruh halaman aplikasi utama maupun file HTML mandiri (`laris.html`), dengan karakter gerak yang halus, presisi, dan tetap ringan.

## Keputusan Utama & Konfirmasi Pengguna

> [!IMPORTANT] Seluruh pilihan di bawah ini telah dikonfirmasi oleh pengguna dan menjadi acuan utama pelaksanaan.

- **Cakupan Penerapan**: **Penuh di seluruh halaman** — baik landing page, halaman registrasi peran, seluruh 12 halaman operasional (Ringkasan, Kasir, Riwayat, Stok, Saran Beli, Pembelian, Mutasi, Takaran Menu, Pemasaran, Laporan, Aktivitas, Pengaturan), hingga modal dan panel utama.
- **Intensitas Gerak**: **Halus & elegan** seperti produk kelas premium — tarikan magnet ringan, sudut miring 3D lembut (tanpa pusing atau mengganggu klik), cahaya spotlight halus berwarna perak-es (`#EEF3FA`), serta parallax berlapis yang natural.
- **Gaya Navigasi Floating Pill**: **Semua navigasi mengambang terpisah** — header landing berbentuk kapsul mengambang (`floating pill`), bar atas mobile berbentuk kapsul mengambang, dan sidebar desktop mengambang dengan jarak lega dari tepi layar dalam balutan Liquid Glass.
- **Sinkronisasi HTML Mandiri**: **Ya** — seluruh keenam efek juga disinkronkan secara penuh ke file standalone `laris.html` (dengan mempertahankan seluruh ilustrasi base64 offline).

---

## 1. Gambaran Umum & Tujuan

- **Apa yang Dibangun**: Sistem fisika interaksi terpadu di atas tema **Deep Navy (`#1C1C28`) Liquid Glass** dan tipografi **Plus Jakarta Sans** yang sudah ada.
- **Target Pengguna**: Juri lomba, pemilik UMKM F&B, tim logistik, tim pemasaran, dan kasir yang menggunakan aplikasi setiap hari.
- **Nilai Utama**: Memberikan kesan kedalaman spasial dan responsivitas tinggi pada setiap sentuhan kursor dan guliran layar tanpa mengorbankan keterbacaan angka, kecepatan input kasir, atau aksesibilitas (`prefers-reduced-motion`).

---

## 2. Pengalaman Pengguna & Desain Visual

### Enam Efek Inti & Perilakunya

- **Magnetic Button**: Seluruh tombol utama (`.btn-coral`) dan tombol sekunder kaca (`.btn-glass`) merespons kedekatan kursor dengan tarikan magnet spring yang lembut (pergeseran halus sekitar 4–6 px ke arah pointer dan kembali mulus saat kursor menjauh). Tetap nonaktif pada kondisi `disabled` dan tidak memengaruhi area klik pada perangkat sentuh.
- **Spotlight Card**: Setiap kartu kaca (KPI, kartu menu, kartu saran beli, kartu kampanye, kartu peran, kartu carousel 3D, dan panel grafik/tabel utama) memancarkan pendaran cahaya radial perak-es lembut (`rgba(238, 243, 250, 0.14)`) yang mengikuti posisi kursor tepat di permukaan kaca serta menajamkan garis tepi specular di sisi yang tersorot.
- **3D Tilt Card**: Kartu-kartu utama (KPI, kartu menu kasir, kartu takaran menu, kartu kampanye, saran beli, kartu peran, dan kartu showcase carousel 3D) miring secara perspektif 3D lembut (±4°–6°) mengikuti posisi kursor dengan pantulan kilau halus di permukaan, lalu kembali datar dengan pegas teredam saat kursor dilepas. Tabel data panjang dan form input panjang cukup menggunakan **Spotlight Card** tanpa tilt agar tetap nyaman saat mengetik dan membaca baris angka.
- **Scroll Reveal**: Setiap bagian halaman, judul, baris kartu KPI, daftar kartu, dan blok analitik muncul bertahap (stagger) dengan kombinasi sapuan `clip-path` mask reveal dan pergeseran halus saat masuk ke area pandang saat digulir.
- **Floating Pill Navigation & Floating Sidebar**:
  - Header landing berubah menjadi **kapsul kaca mengambang terpusat** (jarak dari atas layar, sudut membulat penuh, bayangan dalam lembut, tautan aktif beranimasi pill kaca).
  - Header atas mobile di dalam workspace menjadi **kapsul mengambang** terpisah dari tepi atas layar.
  - Sidebar desktop mengambang dengan margin dari tepi kiri/atas/bawah (`rounded-3xl`, Liquid Glass penuh dengan rim specular keliling 360°), terpisah tegas dari area konten utama.
- **Parallax Scroll Depth**:
  - Pada **Landing Page**: kedalaman 4 lapis yang bergerak dengan kecepatan berbeda (orb atmosfer belakang bergerak paling lambat, panorama latar belakang bergeser sedang, judul/konten hero meluncur lebih cepat, serta ilustrasi bagian ekosistem bawah dan kartu showcase memiliki offset vertikal halus terhadap scroll).
  - Pada **Seluruh Halaman Aplikasi**: latar orb atmosferik Deep Navy serta lapisan kedalaman halus pada kanvas kerja bereaksi terhadap posisi scroll kontainer utama sehingga setiap halaman terasa memiliki ruang 3D saat digulir.

### Alur Konsistensi & Aksesibilitas

- Seluruh efek fisik hanya aktif pada perangkat dengan pointer halus (`hover: hover` & `pointer: fine`) agar pengalaman layar sentuh di tablet/HP tetap responsif tanpa efek menempel.
- Mendukung penuh preferensi sistem `prefers-reduced-motion`: gerak magnet, tilt, parallax, dan reveal otomatis diredam secara aman.
- Pratinjau cetak struk thermal (`#receipt-print-area`) tetap 100% hitam-putih polos tanpa efek kaca, spotlight, ataupun tilt.

---

## 3. Keputusan Produk & Pertimbangan Teknis

- **Pemisahan Efek pada Tabel & Form vs Kartu**
  - *Pendekatan*: Semua kartu ringkas & interaktif mendapat **Spotlight + 3D Tilt halus**, sedangkan pembungkus tabel panjang (Daftar Stok, Riwayat, Jurnal SAK EMKM) dan modal form mendapat **Spotlight + Scroll Reveal** tanpa rotasi 3D.
  - *Alasan*: Menjaga presisi klik pada tombol aksi di dalam baris tabel dan kenyamanan mengetik input angka, sambil tetap menghadirkan kilau kaca seragam di setiap permukaan.
  - *Alternatif*: Memberi tilt pada tabel & form → berisiko membuat teks buram di layar DPI standar dan menyulitkan pemilihan kolom input.

- **Performa Berbasis GPU & CSS Variables**
  - *Pendekatan*: Posisi spotlight (`--mx`, `--my`) dan transformasi parallax/tilt digerakkan lewat nilai gerak GPU (`transform`, `opacity`, `clip-path`, dan CSS custom property) tanpa memicu re-render React di setiap gerakan mouse atau frame scroll.
  - *Alasan*: Mempertahankan 60fps yang mulus bahkan ketika seluruh halaman dashboard dan kasir menampilkan puluhan kartu sekaligus.

- **Navigasi Sidebar Mengambang**
  - *Pendekatan*: Sidebar desktop mempertahankan tinggi penuh `calc(100vh - 2rem)` dengan posisi `sticky top-4` dan margin kiri `ml-4`, sedangkan scroll terjadi mulus pada jendela utama sehingga efek Parallax Depth tetap tersinkronisasi di seluruh halaman.
  - *Alasan*: Memberikan siluet Floating Liquid Glass yang khas tanpa mematahkan tata letak responsif atau posisi sticky pada panel keranjang kasir.

---

## 4. Arsitektur Teknis & Alur Data

```
┌────────────────────────────────────────────────────────────────┐
│                    Pengguna (Mouse / Scroll)                   │
└──────────────┬──────────────────────────────────┬──────────────┘
               │                                  │
               ▼                                  ▼
   ┌────────────────────────┐        ┌────────────────────────┐
   │  Pointer Motion Layer  │        │  Scroll Depth Engine   │
   │  (CSS vars + spring    │        │  (useScroll / transform│
   │   x, y, rotateX/Y)     │        │   multi-layer parallax)│
   └───────────┬────────────┘        └───────────┬────────────┘
               │                                 │
               ▼                                 ▼
   ┌──────────────────────────────────────────────────────────┐
   │            Motion Primitives & Liquid Glass              │
   │  • MagneticButton   • SpotlightCard   • TiltCard (3D)    │
   │  • ScrollReveal     • AnimatedNumber  • MaskReveal       │
   └───────────┬─────────────────────────────────┬────────────┘
               │                                 │
      ┌────────┴─────────┐              ┌────────┴─────────┐
      ▼                  ▼              ▼                  ▼
┌───────────┐      ┌───────────┐  ┌───────────┐      ┌───────────┐
│  Landing  │      │ Floating  │  │ 12 Modul  │      │ Standalone│
│  4-Layer  │      │ Pill Nav  │  │ Operasional│     │ laris.html│
│  Parallax │      │ & Sidebar │  │ (POS/Stok)│      │ (Vanilla) │
└───────────┘      └───────────┘  └───────────┘      └───────────┘
```

### Pemetaan Komponen Interaktif

- **Lapisan Primitif Gerak**: Menyediakan komponen pembungkus terpusat untuk magnet tombol, spotlight kursor radial, kemiringan perspektif 3D dengan kilau dinamis, reveal bertahap saat digulir, dan latar atmosfer parallax yang membaca progres scroll halaman secara real-time.
- **Lapisan Gaya Kaca (`CSS`)**: Memperluas sistem `.surface`, `.btn-coral`, `.btn-glass`, dan `.floating-pill` dengan layer radial spotlight berbasis variabel posisi kursor, highlight garis tepi reaktif, serta perspektif 3D halus.
- **Cangkang Navigasi Utama**: Mengubah sidebar desktop menjadi panel kaca mengambang terpisah dengan kategori menu yang sudah rapi, serta bar atas mobile menjadi kapsul mengambang. Transisi antar 12 halaman tetap menggunakan mask reveal + pergeseran halus.
- **Landing & Auth**: Header landing berubah menjadi Floating Pill kaca terpusat; hero, visi, carousel 3D, dan ekosistem bawah terhubung dengan kedalaman parallax 4 lapis dan spotlight/tilt halus; kartu registrasi peran mendukung tilt & spotlight penuh.
- **Seluruh Modul Operasional**: Kartu KPI, kartu menu kasir, kartu takaran resep, kartu saran pembelian, dan kartu kampanye memakai Tilt + Spotlight + Scroll Reveal; panel grafik, tabel jurnal, daftar stok, riwayat, aktivitas, dan pengaturan memakai Spotlight + Scroll Reveal.
- **File Standalone (`laris.html`)**: Menyertakan skrip ringan vanilla JS yang mereplikasi keenam efek secara setara (magnetic button, spotlight card, 3D tilt, scroll reveal, floating pill navbar, dan parallax scroll depth berlapis) tanpa dependensi eksternal dan tetap menjaga seluruh gambar base64 offline.
