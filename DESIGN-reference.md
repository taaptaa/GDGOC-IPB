# DESIGN.md — Glassy Dashboard V2

Dokumen spesifikasi desain (*design system*) untuk membangun ulang antarmuka web **Glassy Dashboard V2** (referensi visual dari video `@paulcodes4`). Antarmuka ini mengusung gaya **spatial frosted glassmorphism** (kaca buram berlapis) yang mengambang di atas latar belakang interior bernuansa hangat, lengkap dengan navigasi *floating pill*, tipografi bersih, dan visualisasi data finansial multi-halaman.

---

## 1. Filosofi Visual & Arah Estetika

- **Gaya Utama:** Spatial Glassmorphism (terinspirasi macOS / visionOS) dengan kontras lembut antara lapisan kaca buram terang dan latar belakang fotografi ruangan hangat (kayu, krem, abu arang).
- **Hierarki Kedalaman (Layering):**
  1. **Latar Belakang (L0):** Foto ruangan/meja kerja bernuansa hangat dengan kedalaman dangkal (opsional blur ringan).
  2. **Shell Utama (L1):** Panel jendela besar semi-transparan dengan `backdrop-filter: blur(32px)`, sudut membulat besar, dan garis tepi cahaya tipis (`1px`).
  3. **Kartu & Panel (L2):** Permukaan kaca lebih terang (`rgba(255,255,255,0.48–0.65)`) untuk memisahkan modul KPI, grafik, dan tabel.
  4. **Elemen Aktif & Navigasi Floating (L3):** Pill putih solid (`#ffffff`), tombol utama charcoal gelap (`#2b2624`), serta kartu *featured* emerald-teal untuk fokus visual utama.
- **Kesan:** Minimalis, modern, tenang, dan premium untuk aplikasi *fintech*, *personal finance*, atau analitik bisnis.

---

## 2. Palet Warna (Color Tokens)

Nilai warna di bawah diambil langsung dari sampel frame video dan disesuaikan agar tetap memenuhi rasio kontras keterbacaan (WCAG AA ≥ 4.5:1) pada implementasi web nyata.

### 2.1 Surface & Glass Tokens

| Token | Nilai | Penggunaan |
|---|---|---|
| `--glass-shell-bg` | `rgba(218, 205, 194, 0.42)` | Latar panel jendela dashboard utama |
| `--glass-shell-border` | `rgba(255, 255, 255, 0.34)` | Border 1px luar shell utama |
| `--glass-card-bg` | `rgba(255, 255, 255, 0.48)` | Latar standar kartu KPI, grafik, dan panel |
| `--glass-card-bg-strong` | `rgba(255, 255, 255, 0.68)` | Sub-panel, kartu dompet, atau hover state |
| `--glass-card-border` | `rgba(255, 255, 255, 0.42)` | Border halus setiap kartu kaca |
| `--glass-nav-bg` | `rgba(92, 78, 69, 0.38)` | Latar top bar, sidebar rail kiri, dan bottom dock |
| `--surface-solid-light` | `#ffffff` | Pill navigasi aktif, tombol `+`, lingkaran ikon aktif |
| `--surface-solid-dark` | `#24201f` | Tombol primer (`Transfer`, `New goal`, `Export CSV`, filter aktif) |

### 2.2 Typography & Icon Colors

| Token | Nilai | Penggunaan |
|---|---|---|
| `--text-primary` | `#1f1a18` | Judul halaman, nominal saldo besar, teks utama di atas kaca terang |
| `--text-secondary` | `#5d544f` | Subjudul, label kartu, header tabel, keterangan tanggal |
| `--text-muted` | `#7c726c` | Axis grafik, placeholder pencarian, teks sekunder halus |
| `--text-on-dark` | `#ffffff` | Teks di atas tombol hitam, kartu emerald, dan top bar gelap |

### 2.3 Brand & Semantic Accents

| Token | Nilai | Penggunaan |
|---|---|---|
| `--accent-emerald` | `#169c86` | Kartu *featured* **Total Earnings**, bar *Profit*, progress *Spending Limit*, badge positif |
| `--accent-emerald-soft` | `#78c7ba` | Highlight gradasi ringan pada kartu teal/emerald |
| `--accent-coral` | `#ef6e4e` | Aksen utama halaman **Savings & Goals** (bar bulan aktif, toggle *Auto-save*, ring progres), garis *Income* di **Reports**, kategori *Travel* |
| `--accent-amber` | `#efab09` | Segmen kategori *Software* pada donut chart |
| `--accent-blue` | `#4f70dc` | Segmen kategori *Misc* pada donut chart & aura orb AI |
| `--accent-green` | `#4d946a` | Segmen kategori *Food* pada donut chart & status positif |
| `--accent-charcoal` | `#1f1513` | Bar *Loss*, garis *Expenses*, segmen kategori *Shopping* |

---

## 3. Tipografi

- **Font Family:** Sans-serif geometris/humanis modern seperti `Inter`, `Plus Jakarta Sans`, atau `SF Pro Display` (dengan fallback `system-ui, sans-serif`).
- **Angka Finansial:** Wajib mengaktifkan `font-variant-numeric: tabular-nums` agar nominal mata uang di kartu KPI dan tabel sejajar rapi secara vertikal.

| Level | Ukuran | Ketebalan | Tracking | Penggunaan |
|---|---|---|---|---|
| Page Title | `28px – 32px` | `600 (SemiBold)` | `-0.02em` | `Good morning, Code XR`, `Savings & Goals`, `Reports` |
| Hero Balance | `30px – 36px` | `700 (Bold)` | `-0.03em` | Nominal saldo utama (`$642,798.12`, `$11,921.41`) |
| KPI Value | `22px – 26px` | `700 (Bold)` | `-0.02em` | Angka kartu statistik (`$896`, `$422.6k`, `25.3%`) |
| Card Title | `14px – 15px` | `600 (SemiBold)` | `-0.01em` | `Total Balance`, `Auto-save`, `Spending by category` |
| Body / Table | `12px – 13px` | `400 – 500` | `0` | Baris aktivitas, daftar tujuan, label form |
| Badge / Axis | `10px – 11px` | `500 – 600` | `+0.01em` | Persentase perubahan (`+8%`), tanggal target, label sumbu |

---

## 4. Tata Letak, Grid & Navigasi Floating

Dashboard menggunakan **kerangka 3 elemen navigasi mengambang** (*floating chrome*) di sekitar jendela utama dengan sudut membulat besar:

```text
+-------------------------------------------------------------------+
| [Avatar Welcome, Name]   [ (●) AI Prompt Bar... ]        [ 🔔 ]  |  <- Top Floating Bar
+-------------------------------------------------------------------+
| (•) |  Page Title                               [Controls / CTA]  |
|  *  |                                                             |
|  #  |  [  Content Area: Asymmetric Bento Grid Cards  ]            |
|  !  |                                                             |
|  ⚙  |  [  Charts / Tables / Goal Progress Ring Cards  ]           |
|     |                                                             |
|     |        [ Overview | Activity | Manage | ... | Reports ] (+) |  <- Bottom Dock
+-------------------------------------------------------------------+
```

1. **Top Floating Header Bar** (`height: 48px–52px`, `border-radius: 9999px`):
   - **Kiri:** Avatar lingkaran kecil + teks `Welcome, Code XR`.
   - **Tengah:** Input **AI Command Bar** dengan ikon orb gradasi ungu-biru dan placeholder perintah (contoh: *"Can you send $250 to Jenny Wilson..."*).
   - **Kanan:** Tombol lingkaran putih solid (`#ffffff`) untuk utilitas cepat (notifikasi/edit).
2. **Left Floating Vertical Icon Rail** (`width: 48px`, `border-radius: 9999px`, mengambang di tepi kiri dalam shell):
   - Berisi 6–7 ikon garis tipis (`lucide-react`): Home/Overview, Spark/AI, Wallet/Savings, Bell/Activity, Chart/Reports, Card/Account, dan Settings.
   - Item aktif dibungkus lingkaran putih solid (`#ffffff`) dengan ikon gelap dan menampilkan *tooltip pill* putih di sisi kanannya saat dipilih atau di-*hover*.
3. **Bottom Floating Dock** (`height: 46px–50px`, `border-radius: 9999px`, mengambang di bawah tengah):
   - Tab teks: `Overview`, `Activity`, `Manage`, `Program`, `Account`, `Reports`.
   - Tab aktif menggunakan latar pill putih solid (`#ffffff`) dengan teks gelap.
   - Ujung kanan dock menampilkan tombol lingkaran putih solid berisi ikon `+` (*Quick Action*).

### Sistem Jarak & Radius

- **Radius:** Shell utama `28px`, kartu kaca `18px–20px`, sub-panel/dompet `12px–14px`, tombol & navigasi `9999px` (pill).
- **Spacing:** Gap antar kartu bento `14px–16px`; padding internal kartu `18px–22px` (`p-5` / `p-6`); padding tepi dalam shell `20px–28px` (memberi ruang ekstra di kiri untuk *icon rail* dan bawah untuk *dock*).

---

## 5. Spesifikasi Halaman & Modul (Berdasarkan Video)

### 5.1 Overview (`Good morning, Code XR`)
- **Baris Atas (Grid 3 Kolom Asimetris: ~30% / 33% / 37%):**
  1. **Total Balance Card:** Selector mata uang (`USD` dropdown pill), saldo utama besar, pill tren positif, 2 tombol sejajar (`Transfer` gelap solid & `Request` putih kaca), dan sub-panel **Wallets** berisi 3 mini-kartu mata uang (`USD`, `EUR`, `GBP`) dengan bendera kecil.
  2. **2×2 KPI Grid:** 4 kartu metrik ringkas:
     - *Total Earnings* (kartu aksen gradasi emerald-teal `#169c86` → `#78c7ba`, teks putih).
     - *Total Spending*, *Total Income*, *Total Revenue* (kaca terang, teks gelap, ikon lingkaran putih di kanan atas, pill persentase di kiri bawah).
  3. **Total Income — Profit and Loss:** *Stacked bar chart* bulanan (Jan–Aug) membandingkan *Profit* (teal `#169c86`) di atas dan *Loss* (charcoal `#1f1a18`) di bawah dengan sudut bar membulat.
- **Baris Bawah (Grid 2 Kolom Asimetris: ~32% / 68%):**
  1. **Kolom Kiri:**
     - **Monthly Spending Limit:** Horizontal progress bar tipis dengan indikator teal/emerald di atas track abu transparan.
     - **My Cards:** Header dengan tombol pill `+ Add new` dan 2 kartu virtual (satu gelap/hitam, satu gradasi emerald-teal).
  2. **Kolom Kanan — Recent Activities:** Tabel kaca dengan header `Search` dan `Filter`, kolom `Order ID`, `Activity` (dilengkapi ikon kategori berwarna), `Price`, `Status` (dot indikator *Completed*, *Pending*, *In Progress*), dan `Date`.

### 5.2 Savings & Goals
- **Header:** Judul `Savings & Goals` dengan subjudul singkat di kiri; tombol pill hitam solid `+ New goal` di kanan atas.
- **Baris Atas (2 Kolom: ~62% / 38%):**
  1. **Total Saved & Monthly Contributions:** Kiri menampilkan saldo tabungan (`$11,921.41`), badge perubahan, dan progress bar oranye-coral (`#ef6e4e`); kanan menampilkan *vertical bar chart* 6 bulan dengan batang bulan terbaru disorot warna oranye-coral (`#ef6e4e`).
  2. **Auto-save Panel:** Daftar 3 aturan otomatis (*Round-ups*, *Payday boost*, *Weekly $50*), masing-masing memiliki ikon kotak kecil di kiri, judul + deskripsi singkat, serta *toggle switch* pill (`#ef6e4e` saat aktif).
- **Baris Bawah (Grid 6 Kolom Sejajar):**
  - 5 kartu tujuan tabungan (*New MacBook Pro*, *Trip to Bali*, *Emergency fund*, *New car*, *Mom's birthday gift*) berisi: ikon kategori berwarna + pill tanggal target di atas, **donut progress ring** oranye-coral dengan angka persentase di tengah, label nominal (`saved of target`), dan tombol `+ Add money` pill terang.
  - 1 kartu *ghost/dashed* di paling kanan untuk aksi `+ New goal`.

### 5.3 Reports
- **Header:** Judul `Reports` di kiri; kontrol kanan atas berupa *segmented control* (`This week` | `This month` aktif hitam | `This year`) dan tombol hitam solid `Export CSV`.
- **Baris Atas (4 Kolom Simetris):** Kartu KPI untuk **Income** (`$422.6k`), **Expenses** (`$310.5k`), **Net profit** (`$109.6k`), dan **Savings rate** (`25.3%`), masing-masing dilengkapi ikon bulat *tinted* di kiri atas dan pill perubahan persentase.
- **Baris Tengah (2 Kolom: ~63% / 37%):**
  1. **Income vs expenses:** *Smooth dual-line / area chart* perbandingan *Income* (garis oranye-coral dengan fill gradasi lembut) dan *Expenses* (garis charcoal gelap).
  2. **Spending by category:** *Donut chart* multi-segmen (coral, charcoal, kuning, biru, hijau) dengan total di tengah (`$209.7k`), diikuti daftar legenda 5 kategori (*Travel*, *Shopping*, *Software*, *Misc*, *Food*) dengan progress bar horizontal tipis dan persentase di kanan.
- **Baris Bawah:** Panel **Statements** yang menampilkan daftar laporan siap unduh/PDF (mis. *April 2026 statement*).

### 5.4 Settings
- Pada cuplikan video, halaman **Settings** tertangkap saat transisi *blur* sehingga hanya struktur besarnya yang terlihat: tetap menggunakan shell kaca, sidebar ikon kiri (ikon roda gigi aktif dengan tooltip `Settings`), dan dock bawah, dengan panel navigasi kecil di kiri serta panel konten pengaturan utama di tengah/kanan.
- *Rekomendasi implementasi:* Gunakan grid 2 kolom (daftar kategori pengaturan seperti Profile, Security, Notifications, Billing di kiri; form input kaca dan *toggle switch* oranye-coral `#ef6e4e` di kanan).

---

## 6. Spesifikasi CSS & Komponen (Stack Video)

Video menampilkan cuplikan implementasi menggunakan **React.js, Tailwind CSS, `framer-motion`, dan `lucide-react`**.

### Utility CSS Glassmorphism

```css
.glass-shell {
  background: rgba(218, 205, 194, 0.42);
  backdrop-filter: blur(32px) saturate(140%);
  -webkit-backdrop-filter: blur(32px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.34);
  border-radius: 28px;
  box-shadow: 0 24px 60px rgba(24, 18, 15, 0.24);
}

.glass-card {
  background: rgba(255, 255, 255, 0.48);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(31, 26, 24, 0.06);
}

.glass-card-featured {
  background: linear-gradient(135deg, #169c86 0%, #0f766e 100%);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 18px;
  color: #ffffff;
}

.glass-pill-bar {
  background: rgba(92, 78, 69, 0.38);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 9999px;
}
```

### Pola Komponen `StatsCard` (Diadaptasi dari Video)

Pada cuplikan kode di video, `StatsCard` memakai teks putih (`text-white`) untuk varian kartu gelap/berwarna. Untuk penggunaan di atas `.glass-card` terang, gunakan teks gelap agar kontras tetap tinggi:

```jsx
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

export function StatsCard({ title, value, change, icon: Icon, featured = false }) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={
        featured
          ? 'glass-card-featured p-5'
          : 'glass-card p-5 text-[#1f1a18]'
      }
    >
      <div className="flex items-start justify-between">
        <p className={`text-xs font-medium ${featured ? 'text-white/80' : 'text-[#5d544f]'}`}>
          {title}
        </p>
        {Icon && (
          <span className={`grid h-7 w-7 place-items-center rounded-full ${featured ? 'bg-white/20 text-white' : 'bg-white/75 text-[#1f1a18]'}`}>
            <Icon size={14} />
          </span>
        )}
      </div>
      <h3 className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{value}</h3>
      <p
        className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
          featured ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-800'
        }`}
      >
        <ArrowUpRight size={12} /> {change}%
      </p>
    </motion.div>
  );
}
```

---

## 7. Animasi, Interaksi & Responsivitas

- **Mikro-interaksi Kartu:** Elevasi halus saat *hover* (`whileHover={{ y: -5 }}` dengan spring stiffness ~320, damping ~24).
- **Transisi Halaman:** Pergantian tab pada *left rail* atau *bottom dock* menggunakan efek *fade + subtle backdrop blur shift* (`200ms–300ms ease-out`).
- **Indikator Aktif:** Gunakan `layoutId` dari `framer-motion` pada pill putih aktif di dock bawah dan indikator lingkaran aktif di rail kiri agar perpindahan terasa cair.
- **Responsivitas:**
  - **Desktop (≥ 1200px):** Pertahankan tata letak penuh 3-kolom Overview, 6-kartu Goals, serta floating rail kiri + dock bawah.
  - **Tablet (768px – 1199px):** Grid Overview menjadi 2 kolom (Total Income turun ke baris bawah penuh); kartu Goals menjadi 3 kolom × 2 baris.
  - **Mobile (< 768px):** Sembunyikan *left icon rail* atau gabungkan ke menu drawer/overflow; *bottom dock* diubah menjadi *scrollable pill bar* dengan ikon/label ringkas; seluruh kartu bento dan tabel aktivitas menjadi 1 kolom vertikal.

---

## 8. Aturan Implementasi (Do's & Don'ts)

- **Lakukan:**
  - Gunakan latar belakang foto hangat/bertekstur lembut agar efek `backdrop-filter: blur` benar-benar terasa hidup.
  - Pertahankan kontras tinggi (`#1f1a18` pada kartu kaca terang, `#ffffff` hanya pada kartu emerald/tombol gelap).
  - Gunakan `tabular-nums` pada seluruh nominal uang dan persentase.
  - Beri `prefers-reduced-motion` fallback dan background semi-solid fallback untuk browser tanpa dukungan `backdrop-filter`.
- **Hindari:**
  - Menumpuk terlalu banyak warna aksen cerah di satu halaman (batasi emerald-teal di **Overview**, oranye-coral di **Savings & Goals**, dan palet multi-kategori hanya pada chart **Reports**).
  - Menggunakan teks putih di atas kartu kaca terang.
  - Memakai border tebal solid yang merusak ilusi kaca mengambang.
