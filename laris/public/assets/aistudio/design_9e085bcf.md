# DESIGN.md — Laris: Ruang Usaha UMKM F&B

Dokumen ini merangkum arsitektur desain, sistem visual, alur pengguna, spesifikasi tiap halaman, aturan bisnis, serta skema data aplikasi web **Laris — Ruang usaha UMKM** berdasarkan implementasi prototype terbaru (`laris.html`).

---

## 1. Visi Produk & Arah Desain

**Laris** adalah aplikasi operasional terpadu untuk usaha kuliner skala UMKM (kedai kopi dan makanan ringan) yang menyatukan pencatatan kasir, manajemen inventori berbasis resep, pembukuan pembelian sesuai standar **SAK EMKM**, perencanaan promosi berbasis alasan, dan laporan penjualan dalam satu antarmuka hangat yang mudah dipakai di desktop maupun tablet/mobile.

### Prinsip Desain Utama
- **Hangat & Editorial**: Mengutamakan kanvas putih bersih (`#FFFFFF`), permukaan krem hangat (`#F6F1EA` / `#EFE7DC`), tipografi cokelat espresso gelap (`#2B1E16`), dan aksen oranye terakota (`#E05A2B`) yang selaras dengan karakter kafe Indonesia.
- **Navigasi Langsung Berbasis Sidebar**: Menghindari tab ganda di dalam halaman kerja utama; setiap fungsi besar (**Kasir**, **Riwayat pembayaran**, **Daftar stok**, **Saran pembelian**, **Catatan pembelian**, **Takaran menu**, **Penerimaan & mutasi**, **Aktivitas usaha**, **Pemasaran**, **Laporan**, **Pengaturan**) ditempatkan langsung di sidebar kiri sesuai peran pengguna.
- **Aksesibilitas Praktis**: Mendukung kontras tinggi, fokus keyboard terlihat (`outline: 2.5px`), dialog native `<dialog>` dengan tombol `Escape` dan pengembalian fokus, tabel yang dapat digulir horizontal di dalam panel, opsi **Teks lebih besar**, serta penghormatan terhadap preferensi `prefers-reduced-motion`.
- **Transparansi Alasan & Status**: Tidak ada saran beli, rekomendasi kampanye, atau angka laporan yang muncul tanpa dasar; setiap keputusan disertai indikator status, sumber sinyal, dan batasan prototype yang jelas.

---

## 2. Sistem Visual (Design Tokens)

### 2.1 Palet Warna

| Token CSS | Nilai Hex | Penggunaan Utama |
| --- | --- | --- |
| `--bg-canvas` | `#FFFFFF` | Permukaan kartu utama, tabel, dialog, dan input |
| `--bg-warm` | `#F6F1EA` | Latar belakang utama aplikasi, baris tabel sekunder, kotak ringkasan |
| `--bg-panel` | `#EFE7DC` | Latar panel hangat, segmented control, badge netral |
| `--border` | `#E3D6C6` | Garis tepi kartu, divider, border input & tabel |
| `--text` | `#2B1E16` | Teks utama, judul, angka KPI |
| `--text-muted` | `#6C5A4D` | Teks sekunder, label, caption, metadata |
| `--accent` | `#E05A2B` | Tombol utama (CTA), indikator aktif sidebar, batang grafik pendapatan |
| `--accent-hover` | `#C5481C` | State hover tombol utama dan teks aksen gelap |
| `--accent-soft` | `#FDECE5` | Latar menu sidebar aktif, badge tren media sosial, sorotan ringan |
| `--success` / `-soft` | `#1D6B47` / `#E6F4EC` | Status aman, lunas, disetujui, top gainer, kembalian valid |
| `--warn` / `-soft` | `#A65409` / `#FEF2E1` | Status menipis, menunggu tinjauan, utang belum lunas |
| `--danger` / `-soft` | `#B42318` / `#FDEAE8` | Status kritis, ditolak, stok kurang, diskon, penurunan penjualan |

### 2.2 Tipografi

| Peran | Font Family | Bobot | Catatan |
| --- | --- | --- | --- |
| Display / Heading | `Manrope` | `600`, `700`, `800` | `letter-spacing: -0.02em`, tegas dan ramah dibaca |
| Body / UI | `Figtree` | `400`, `500`, `600`, `700` | Bersih untuk angka kasir (`tabular-nums`), tabel, dan paragraf |
| Monospace | System Mono | `400`, `700` | Nomor struk (`TRX-...`), nomor faktur (`INV-...`), kode akun (`1103`) |

Skala dasar:
- Mode normal: `html { font-size: 15px; }`
- Mode teks lebih besar (diaktifkan dari **Pengaturan**): `html.text-scale-lg { font-size: 17.5px; }`

### 2.3 Sudut, Bayangan & Elevasi
- Kartu utama (`.surface-card`): `border-radius: 18px`, `border: 1px solid var(--border)`, `box-shadow: 0 1px 2px rgba(43, 30, 22, 0.05)`
- Dialog modal (`dialog.laris-dialog`): `border-radius: 20px`, `box-shadow: 0 24px 64px rgba(43, 30, 22, 0.22)` dengan backdrop blur `3px`
- Tombol & input: `border-radius: 10px–12px`
- Pill & segmented control: `border-radius: 999px`

### 2.4 Prinsip Gerak (Micro-interactions)
- **Respons Tekan (`.btn-press`)**: `transform: scale(0.97)` selama `140ms` dengan kurva `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Pergeseran Panah CTA (`.btn-cta .cta-arrow`)**: Panah bergeser `+4px` ke kanan saat tombol di-hover.
- **Indikator Segmented Control (`.segmented-thumb`)**: Pill putih bergeser mulus `240ms` mengikuti tab/opsi aktif (`grid-auto-flow: column` agar selalu mendatar).
- **Penanda Navigasi Aktif (`.nav-btn.is-active`)**: Latar `--accent-soft` dengan bilah vertikal oranye `4px × 22px` di sisi kiri.
- **Aksesibilitas Gerak**: Semua animasi dan transisi otomatis dipangkas ke `0.01ms` ketika `prefers-reduced-motion: reduce` aktif.

---

## 3. Aset Visual & Sistem Maskot

### 3.1 Maskot Laris
Karakter maskot **Laris** adalah cangkir/biji kopi terakota ramah dengan syal batik cokelat dan celemek barista oranye di atas lingkaran krem hangat, dengan 5 pose konsisten:
1. **Beranda (Home Screen)**: Melambaikan tangan menyapa pengguna.
2. **General Manager (Owner)**: Memegang clipboard grafik naik sambil mengacungkan jempol.
3. **Supply Chain Management (Manajer logistik)**: Membawa kardus pasokan berisi biji kopi dan susu.
4. **Marketing Executive (Tim marketing)**: Memegang megafon oranye dengan aksen kilau bintang.
5. **Cashier (Kasir)**: Menyajikan gelas es kopi takeaway di satu tangan dan struk pembayaran di tangan lain.

### 3.2 Fotografi Menu (Rasio `4:3`)
Enam menu awal dilengkapi foto produk bergaya editorial pagi hari di atas meja krem/kayu hangat:
- **Americano** (`#kopi`)
- **Kopi Susu Aren** (`#kopi`)
- **Caffè Latte** (`#kopi`)
- **Cokelat Susu** (`#non-kopi`)
- **Roti Panggang** (`#makanan`)
- **Paket Kopi & Roti** (`#paket`)

Seluruh gambar dikompresi (lebar maks `720px`, JPEG kualitas `82%`) dan disematkan langsung sebagai data URI `base64` agar aplikasi dapat berjalan mandiri dalam satu file HTML tanpa koneksi asset eksternal.

---

## 4. Arsitektur Informasi & Matriks Akses Peran

### 4.1 Alur Pra-Login (3 Layar)
Alur awal mengikuti wireframe pengguna tanpa catatan label biru:

```text
[Halaman 1: Beranda]
   Header: Logo Laris (kiri) · Tombol "Masuk" (kanan)
   Hero: "Selamat datang di Laris" + Maskot menyapa + Penjelasan brand & CTA
          │
          ▼
[Halaman 2: Pilih Jabatan]
   Header: Logo Laris (kiri) · Tombol "← Beranda" (kanan)
   Grid 4 kartu vertikal sejajar:
     1. General Manager (Owner)
     2. Supply Chain Management (Manajer logistik)
     3. Marketing Executive (Tim marketing)
     4. Cashier (Kasir)
          │
          ▼
[Halaman 3: Login Form per Jabatan]
   Header: Logo Laris (kiri) · Tombol "← Ganti jabatan" (kanan)
   Kiri: Pose maskot khusus jabatan terpilih + daftar fitur utama
   Kanan: Form login email & kata sandi (terisi otomatis akun demo) + catatan keamanan
```

### 4.2 Matriks Peran, Akun Demo & Menu Sidebar

| Jabatan (UI) | Peran Internal | Email / Sandi Demo | Halaman Awal | Menu Sidebar yang Diizinkan |
| --- | --- | --- | --- | --- |
| **General Manager** | `owner` | `owner@laris.demo` / `owner1234` | `ringkasan` | Ringkasan, Daftar stok, Saran pembelian, Catatan pembelian, Takaran menu, Penerimaan & mutasi, Pemasaran, Kasir, Riwayat pembayaran, Aktivitas usaha, Laporan, Pengaturan |
| **Supply Chain Management** | `logistik` | `logistik@laris.demo` / `stok1234` | `stok` | Daftar stok, Saran pembelian, Catatan pembelian, Takaran menu, Penerimaan & mutasi |
| **Marketing Executive** | `marketing` | `marketing@laris.demo` / `promo1234` | `pemasaran` | Pemasaran, Laporan |
| **Cashier** | `kasir` | `kasir@laris.demo` / `kasir1234` | `kasir` | Kasir, Riwayat pembayaran |

**Pengamanan Navigasi Demo**:
- Sesi login disimpan di `sessionStorage` (`laris_session_v1`) sehingga tahan refresh per tab dan terhapus saat **Keluar sesi**.
- Akses hash URL langsung (misal `#/pengaturan` oleh Kasir) otomatis diarahkan kembali ke halaman awal peran disertai notifikasi toast.

---

## 5. Spesifikasi Detail Per Halaman

### 5.1 Ringkasan (`ringkasan` — Owner)
- **Header**: Judul nama usaha aktif + tombol CTA **Buka Kasir**.
- **4 Kartu KPI**: Omzet hari ini (dengan jumlah porsi), Transaksi (dengan rata-rata nota), Stok perlu perhatian (dengan jumlah saran beli menunggu), dan Kampanye menunggu.
- **Prioritas Stok & Pembelian**: Daftar bahan berstatus `Kritis` / `Menipis` disertai perkiraan hari habis dan saran beli pending dengan tombol **Tinjau** yang langsung membuka menu `saran-beli`.
- **Aktivitas Terbaru**: 6 log aktivitas terakhir dengan tautan **Lihat semua** menuju `aktivitas`.

### 5.2 Daftar Stok (`stok` — Owner, Logistik)
- Pencarian nama/kategori bahan + filter status (`Semua`, `Aman`, `Menipis`, `Kritis`).
- Tombol **Tambah bahan** membuka modal `<dialog>` dengan konversi satuan otomatis (`kg` → `1000 g`, `liter` → `1000 ml`, `kemasan` → `500 g`, `pcs` → `1 pcs`).
- Tabel menampilkan sisa stok, batas aman, estimasi habis (`stock / dailyUsage`), harga/satuan, status badge, dan tombol **Sesuaikan** yang mengarahkan ke halaman `mutasi`.

### 5.3 Saran Pembelian (`saran-beli` — Owner, Logistik)
- Badge angka kuning pada sidebar menunjukkan jumlah saran yang berstatus `Menunggu`.
- Setiap kartu menampilkan alasan, jumlah saran, estimasi biaya, dan tombol **Tinjau & setujui** (modal ubah jumlah/biaya + catatan) atau **Tolak**.
- **Aturan Bisnis**: Menyetujui saran **tidak langsung menambah stok**; stok bertambah hanya saat dicatat di **Penerimaan & mutasi** atau saat mencentang *"Barang sudah diterima"* di **Catatan pembelian**.

### 5.4 Catatan Pembelian (`pembelian` — Owner, Logistik)
Dirancang mengikuti kaidah akuntansi berpasangan UMKM (**SAK EMKM**):
- **4 Kartu KPI**: Total perolehan persediaan, Sudah dibayar (Kas), Utang usaha belum lunas, Total faktur tercatat.
- **Rumus Harga Perolehan Persediaan**:
  $$\text{Total Harga Perolehan} = (\text{Qty} \times \text{Harga Satuan}) - \text{Diskon Pembelian} + \text{Biaya Angkut}$$
- **Form Modal "Catat pembelian"**: Tanggal transaksi, No. Faktur pemasok, Nama pemasok, Pilihan bahan, Qty, Harga satuan (auto-fill dari master bahan), Diskon, Ongkir, Metode (`Tunai` atau `Kredit` + Tanggal jatuh tempo), dan centang *Barang sudah diterima*.
- **Buku Catatan Pembelian**: Menampilkan daftar faktur dengan tombol **Lunasi** khusus faktur kredit yang belum lunas.
- **Jurnal Umum Pembelian (Double-Entry)**:
  - Pembelian **Tunai**: Debit `1103 Persediaan Bahan Baku` / Kredit `1101 Kas / Bank`.
  - Pembelian **Kredit**: Debit `1103 Persediaan Bahan Baku` / Kredit `2101 Utang Usaha`.
  - Saat **Pelunasan Utang**: Debit `2101 Utang Usaha` / Kredit `1101 Kas / Bank`.
  - Baris footer menampilkan total Debit vs total Kredit serta badge status **Seimbang (Balance)**.
- **Ekspor CSV**: Mengunduh `jurnal-pembelian-laris-YYYY-MM-DD.csv` (UTF-8 dengan BOM).

### 5.5 Takaran Menu (`takaran` — Owner, Logistik)
- Grid kartu visual 6 menu lengkap dengan foto, kategori, harga jual, dan rincian resep dalam satuan resep (`g`/`ml`/`pcs`) serta konversi ke satuan stok.
- Modal **Ubah harga & takaran** memperbarui harga dan komposisi menu untuk transaksi baru tanpa mengubah snapshot pada struk lama.

### 5.6 Penerimaan & Mutasi (`mutasi` — Owner, Logistik)
- Kolom kiri: Form **Stok aktual & penerimaan** untuk mencatat jumlah fisik terbaru beserta alasan (`Penerimaan pemasok`, `Stok opname`, `Rusak/terbuang`, `Koreksi pencatatan`).
- Kolom kanan: Tabel **Mutasi stok** kronologis mencatat setiap penambahan/pengurangan dari stok awal, migrasi, penjualan kasir, pembelian diterima, maupun penyesuaian manual.

### 5.7 Pemasaran (`pemasaran` — Owner, Marketing)
Setiap rekomendasi kampanye wajib dipicu oleh salah satu dari **2 kondisi pemicu**:
1. **Kondisi 1 — Menu menurun atau penjualan sangat sedikit**: Dihitung otomatis dari laporan kasir periode aktif (menu mengalami penurunan porsi atau terjual `<= 2` porsi).
2. **Kondisi 2 — Tren baru berskala besar di media sosial**: Menampilkan sinyal tren populer yang relevan dengan bahan baku tersedia, disertai kotak **Referensi konten medsos** berisi tautan langsung yang terverifikasi ke **YouTube** dan **Lemon8**, serta tautan pencarian cepat ke **TikTok** dan **Instagram**.

Setiap kartu kampanye memuat:
- Badge pemicu & kanal promosi
- Kotak **Mengapa disarankan?** beserta sumber sinyal
- Detail target menu, tanggal rencana tayang, potensi dampak, dan draf caption
- Tombol **Atur & setujui** (modal tanggal & editor caption), **Salin** caption (dengan fallback `execCommand('copy')`), dan **Tolak**.

### 5.8 Kasir (`kasir` — Owner, Kasir)
- **Katalog Menu (kiri)**: Filter kategori (`Semua`, `Kopi`, `Non-kopi`, `Makanan`, `Paket`), kartu foto menu dengan badge stok maksimum (`Maks X` / `Stok habis`) dan badge jumlah di pesanan.
- **Panel Pesanan Aktif (kanan, sticky di desktop)**:
  - Segmented switch mendatar: **Makan di tempat** (memunculkan input Meja) / **Bawa pulang**.
  - Nama pelanggan, daftar item dengan tombol `-`, `+`, hapus, catatan bebas, dan input **Diskon nominal (Rp)** tervalidasi (`0 <= diskon <= subtotal`).
  - Pemeriksaan stok gabungan seluruh keranjang secara real-time; tombol **Lanjut pembayaran** otomatis nonaktif bila stok gabungan tidak cukup.
  - Keranjang tetap bertahan saat berpindah halaman sidebar selama tab tidak di-reload.
- **Modal Pembayaran (`<dialog>`)**:
  - **Tunai**: Input **Uang diterima (Rp)** dan kolom **Uang kembalian (Rp)** otomatis (tanpa tombol cepat nominal tetap). Menampilkan pesan peringatan bila uang diterima kurang dari total.
  - **QRIS / Debit**: Pencatatan manual dengan input nomor referensi dan checkbox wajib konfirmasi dana diterima.
- **Transaksi Atomik**: Menulis struk (dengan snapshot harga & resep), mutasi stok, pengurangan bahan, dan aktivitas usaha dalam satu penyimpanan `localStorage`; dilengkapi pengunci submit ganda (`isSubmittingTx`).
- **Struk & Cetak**: Dialog struk muncul otomatis setelah pembayaran selesai dan dapat dicetak bersih melalui `@media print`.

### 5.9 Riwayat Pembayaran (`riwayat` — Owner, Kasir)
- Pencarian berdasarkan nomor struk, nama pelanggan, atau metode pembayaran.
- Tombol **Struk** membuka ulang snapshot struk lama dan opsi cetak.

### 5.10 Aktivitas Usaha (`aktivitas` — Owner)
- Log audit kronologis mencakup inisialisasi, penjualan kasir, penyesuaian stok, pembaruan resep, persetujuan/penolakan pembelian & kampanye, serta jurnal pelunasan utang.

### 5.11 Laporan (`laporan` — Owner, Marketing)
- **Header & Pemilih Tanggal Kustom**: Input tanggal mulai dan tanggal selesai (`Dari` – `Sampai`) di samping tombol **Ekspor CSV**. Seluruh metrik dan grafik otomatis dibandingkan dengan periode sebelumnya yang sama panjang.
- **4 Kartu KPI**: Omzet setelah diskon, Top Gainer (diurutkan berdasarkan selisih porsi; ditandai `Baru terjual` bila pembanding 0), Top Loser (menampilkan *"Tidak ada penurunan penjualan"* jika tidak ada yang turun), dan Transaksi pembanding.
- **Grafik 1 — Performa Pendapatan & Jumlah Customer**: Chart.js dual-axis (batang oranye = Pendapatan Rp pada sumbu kiri; garis espresso = Jumlah customer pada sumbu kanan) dilengkapi tombol cepat `7 hari`, `14 hari`, `30 hari`, serta input rentang tanggal yang sinkron.
- **Grafik 2 — Kontribusi Omzet per Menu**: Chart.js bar chart.
- **Tabel Rincian Penjualan per Menu**: Porsi, Pembanding, Selisih, Omzet bersih, Kontribusi (%), dan Status.
- **Alokasi Diskon Proporsional**: Diskon pesanan dibagi proporsional ke tiap baris menu; sisa pembulatan diletakkan pada baris terakhir sehingga jumlah omzet seluruh menu selalu tepat sama dengan total struk.

### 5.12 Pengaturan (`pengaturan` — Owner)
- Ubah **Nama usaha** (memperbarui header sidebar dan kop struk cetak).
- Toggle **Teks lebih besar** (langsung menerapkan kelas `.text-scale-lg`).
- Tabel referensi matriks akun demo.
- Tombol **Reset data prototype** dengan dialog konfirmasi in-page.

---

## 6. Model Data & Persistensi Browser

### 6.1 Storage Keys
- `sessionStorage['laris_session_v1']`: `{ roleId, name, email }`
- `localStorage['laris_data_v1']`: Objek state utama (`schemaVersion: 1`)

### 6.2 Struktur Objek Utama (`laris_data_v1`)
```json
{
  "schemaVersion": 1,
  "version": 1,
  "settings": { "businessName": "Kopi Senja Nusantara", "largeText": false },
  "ingredients": [
    { "id": "gula", "name": "Gula Aren Organik (500 g)", "stock": 3.0, "unit": "kemasan", "recipeUnit": "g", "conversionFactor": 500, "minStock": 2.0, "dailyUsage": 0.7, "costPerUnit": 28000 }
  ],
  "menus": [
    { "id": "kopi-susu-aren", "name": "Kopi Susu Aren", "category": "Kopi", "price": 24000, "image": "...", "recipe": [{ "ingredientId": "kopi", "qty": 18 }, { "ingredientId": "gula", "qty": 20 }] }
  ],
  "purchaseSuggestions": [],
  "purchases": [],
  "campaigns": [],
  "transactions": [],
  "stockMutations": [],
  "activities": []
}
```

### 6.3 Migrasi Otomatis
Saat `loadData()` berjalan pada data lama:
- Jika bahan `roti` belum ada, otomatis ditambahkan **30 pcs Roti Tawar Tebal** beserta catatan mutasi migrasi tanpa mereset bahan lain.
- Jika array `purchases` belum ada, otomatis diinisialisasi sebagai `[]`.

---

## 7. Responsivitas & Print Layout
- **Desktop (`>= 1024px`)**: Sidebar kiri `256px` tetap (`sticky top-0 h-screen`), area konten maks `1380px`, grid katalog menu & keranjang kasir berdampingan.
- **Tablet & Mobile (`< 1024px`)**: Sidebar berubah menjadi laci geser (drawer) dengan tombol hamburger di topbar; seluruh tabel dibungkus `.table-wrap` (`overflow-x: auto`); 4 kartu jabatan tersusun 2 kolom (tablet) atau 1 kolom (mobile).
- **Mode Cetak (`@media print`)**: Menyembunyikan seluruh antarmuka kecuali `#receipt-print-area` (lebar maks `340px`, gaya struk thermal bersih).

---

## 8. Batas Keamanan Prototype & Roadmap Produksi
- Aplikasi saat ini berjalan **100% di sisi browser** (akun demo, penyimpanan lokal, tanpa API pembayaran, tanpa backend autentikasi, tanpa API media sosial langsung).
- Untuk penggunaan produksi nyata lintas perangkat diperlukan:
  1. Backend autentikasi dengan kata sandi ter-hash (`Argon2` / `bcrypt`), cookie sesi aman (`HttpOnly`), dan RBAC di sisi server.
  2. Database transaksional (mis. PostgreSQL) untuk menjamin konsistensi stok, faktur pembelian, dan jurnal akuntansi antarkasir.
  3. Integrasi API media sosial resmi untuk pemeringkatan otomatis konten tren berdasarkan jumlah views real-time.
  4. Integrasi payment gateway (QRIS dinamis), EDC, dan printer thermal ESC/POS.
