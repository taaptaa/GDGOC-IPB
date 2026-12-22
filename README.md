# Laris — Ruang usaha UMKM

Prototype web F&B berbahasa Indonesia, React + Vite. Jalankan `npm install`, lalu `npm run dev`. Build produksi: `npm run build`, preview: `npm run preview`.

## Login dan peran

Setiap pengguna memilih peran di halaman login lalu masuk dengan akun demo. Navigasi, halaman awal, tombol fitur, dan akses URL langsung mengikuti matriks peran berikut:

| Peran | Dashboard dan fitur yang terlihat | Akun demo |
| --- | --- | --- |
| Owner | Ringkasan, Stok & bahan, Pemasaran, Kasir, Laporan, Pengaturan | `owner@laris.demo` / `owner1234` |
| Kasir | Kasir dan Riwayat pembayaran; transaksi mengurangi stok sesuai resep | `kasir@laris.demo` / `kasir1234` |
| Manajer logistik | Stok & bahan, saran pembelian, takaran, mutasi, penerimaan barang | `logistik@laris.demo` / `stok1234` |
| Tim marketing | Pemasaran dan Laporan penjualan menu | `marketing@laris.demo` / `promo1234` |

Sesi login disimpan di `sessionStorage` tab. Keluar menghapus sesi; refresh mempertahankan sesi di tab tersebut. URL yang tidak diizinkan dikembalikan ke halaman awal peran. Data usaha yang sudah ada tetap tersimpan di `localStorage` browser.

**Batas keamanan prototype:** semua akun dan kata sandi demo ada di kode frontend. `sessionStorage` dan `localStorage` bisa diubah lewat alat pengembang browser. Karena itu pembatasan saat ini adalah pengalaman dan navigasi peran untuk demo, **belum kontrol akses aman untuk pengguna sungguhan**. Agar empat pihak benar-benar terisolasi dalam operasional, implementasi produksi perlu backend autentikasi, sandi yang di-hash, cookie sesi aman, pemeriksaan hak akses pada setiap API, dan penyimpanan database server. Jangan gunakan akun demo ini untuk data usaha sebenarnya.

## Cakupan
Ringkasan penjualan kasir, stok dan pencarian/filter, penambahan bahan, review jumlah/biaya pembelian, penolakan saran, persetujuan kampanye dengan tanggal dan caption, aktivitas, laporan CSV, nama usaha, serta pilihan teks lebih besar. Data dan persetujuan disimpan di localStorage browser dengan skema versi 1.

Stok awal, harga, resep, saran AI, dan peluang pemasaran adalah data awal contoh. Penjualan dashboard dan laporan dihitung dari pembayaran yang benar-benar dicatat melalui kasir lokal. Tidak ada integrasi AI, database server, autentikasi produksi, pesanan pemasok, payment gateway, atau publikasi media sosial. Persetujuan pembelian tidak langsung mengubah stok; penerimaan dicatat lewat penyesuaian stok aktual. Prediksi waktu habis mengikuti asumsi laju pemakaian awal, bukan model AI nyata. Sebelum penggunaan produksi lintas perangkat diperlukan autentikasi, backend, validasi server, database transaksional, backup, serta integrasi layanan yang dibutuhkan.

## Kasir dan integrasi resep

Navigasi **Aktivitas** diganti menjadi **Kasir**, berisi tab Kasir, Riwayat pembayaran, dan Aktivitas usaha. Aktivitas/persetujuan lama dipertahankan. Data lama dimigrasikan otomatis tanpa mereset persediaan, ditambah stok awal roti 30 pcs agar menu makanan bisa dicoba.

- Enam menu awal: Americano, Kopi Susu Aren, Caffè Latte, Cokelat Susu, Roti Panggang, dan Paket Kopi & Roti.
- Nama pelanggan, jenis layanan, nomor meja, catatan, jumlah item, penghapusan item, diskon nominal, subtotal dan total.
- Tunai: validasi uang diterima dan perhitungan kembalian. QRIS/debit: pencatatan manual dengan nomor referensi dan konfirmasi kasir bahwa dana diterima. Aplikasi tidak menghasilkan QR pembayaran atau menghubungi bank.
- Pembayaran selesai membuat struk, snapshot harga/resep, mutasi bahan, dan pengurangan stok dalam satu snapshot penyimpanan. Kegagalan menyimpan tidak menyelesaikan transaksi. ID transaksi dan pengunci submit mencegah pencatatan ganda. Web Locks mengurutkan perubahan antartab bila didukung; konflik versi meminta reload. Penyimpanan ini tetap terbatas pada origin/browser yang sama, bukan sistem kasir multi-perangkat.
- Keranjang dan dialog yang dibatalkan tidak mengurangi bahan. Keranjang bertahan saat pindah halaman selama aplikasi belum direload. Stok diperiksa ulang pada saat pembayaran berdasarkan kebutuhan gabungan seluruh menu; stok tidak boleh negatif.
- Struk bisa dibuka kembali dari riwayat dan dicetak melalui dialog cetak browser. Tidak ada dukungan perangkat EDC/printer ESC/POS langsung atau refund.
- Takaran/harga dapat diubah dari **Stok & bahan → Takaran menu**. Perubahan tidak mengubah struk lama. Resep mengacu pada gram/ml/pcs: kopi/cokelat dikonversi ke kg, susu ke liter, gula ke kemasan 500 g. Contoh satu Kopi Susu Aren: 18 g kopi, 20 g gula (0,04 kemasan), 150 ml susu, dan satu cup. Semua varian layanan memakai resep yang sama; catatan bebas tidak otomatis mengubah takaran.
- **Stok aktual & penerimaan bahan** mencatat total bahan yang benar-benar tersedia beserta alasan penyesuaian. Seluruh perubahan tercatat di Mutasi stok.

## Analisis penjualan

**Laporan** memuat porsi terjual, omzet setelah diskon, kontribusi omzet dan perbandingan penjualan per menu. Pilihan periode: hari ini vs kemarin, 7 hari vs 7 hari sebelumnya, atau 30 hari vs 30 hari sebelumnya, menggunakan kalender lokal browser termasuk hari berjalan.

Top gainer/loser diurutkan berdasarkan selisih jumlah porsi, dengan persentase perubahan sebagai informasi tambahan. Menu tanpa basis pembanding ditandai `Baru terjual`; aplikasi tidak menampilkan persentase tak terhingga. Tidak ada top loser bila tidak ada penurunan. Laporan awal kosong sampai kasir mencatat pembayaran. Diskon pesanan dialokasikan secara proporsional ke tiap baris dengan sisa pembulatan pada baris terakhir, sehingga total omzet menu tepat sama dengan total struk. Ekspor CSV penjualan tersedia di Laporan.

## Arah desain
Mengadaptasi [arah desain Laris](DESIGN-reference.md) dari dokumen Nera terbaru: kanvas putih, panel beige hangat, teks cokelat gelap, aksen oranye, dan fotografi F&B. Font Manrope Variable dan Figtree dibundel lokal dari Fontsource tanpa Inter; foto disimpan di `public/images` sehingga tidak memerlukan koneksi ke layanan gambar saat aplikasi berjalan. Label navigasi eksplisit, dialog native dengan Escape dan fokus kembali, fokus keyboard terlihat, area sentuh besar, reduced motion, tabel bisa digulir di dalam panel, dan pilihan teks besar.

Gerak tombol mengikuti referensi video Nera: respons saat ditekan, perpindahan indikator pada pilihan dua arah, panah yang bergeser ringan pada CTA, dan penanda navigasi aktif. Gerak tersebut hanya memberi umpan balik visual; transaksi dan persetujuan tetap mengikuti logika aplikasi yang sama.

Figma: https://www.figma.com/design/DOGRZdT5Gqmb9NDnKutG2l/GDGOC-IPB?node-id=7-502
Pembacaan ulang Figma ditolak oleh batas MCP Starter. Implementasi mengacu pada spesifikasi terlampir dan layar yang telah dibuat di percakapan, bukan ekspor pixel-perfect terbaru.

## Referensi skill
Panduan pada repositori berikut digunakan saat menyusun desain dan implementasi. Popularitas adalah bintang **repositori**, bukan nilai kualitas setiap skill; angka berikut adalah snapshot hasil pemeriksaan, tidak menjamin peringkat tertinggi global.

- Anthropic frontend-design — https://github.com/anthropics/skills (~210k stars): identitas visual, tipografi, editorial review, dan menghindari UI generik.
- UI/UX Pro Max — https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (~166k stars): prioritas aksesibilitas, label, interaksi, dan kenyamanan. Mesin pencarian/data lengkap tidak dipasang atau dijalankan.
- Vercel web-design-guidelines — https://github.com/vercel-labs/agent-skills (~36k stars): panduan review antarmuka dan aksesibilitas.
- Vercel react-best-practices — repositori yang sama: state lokal, pembacaan localStorage saat inisialisasi, ukuran bundle dan derivasi state.

Empat panduan dipilih karena sesuai tugas; jumlah skill tidak dijadikan pengganti review desain. Tidak ada klaim sertifikasi WCAG atau standar corporate formal.

## Pemeriksaan
`npm test` menguji perhitungan kasir serta matriks hak akses dan kecocokan akun demo. `node verify-roles.mjs` menguji empat login, menu yang terlihat, URL langsung, refresh, logout, dan alur tugas sesuai peran. `node verify-pos.mjs` menguji kasir melalui Edge headless terhadap server lokal port 5174, termasuk struk/cetak, perubahan resep, stok, persistensi, dan tampilan mobile. `node verify.mjs` memeriksa regresi persetujuan stok dan pemasaran. Screenshot tersimpan di artifacts/. Pengujian browser memakai profil terisolasi; transaksi pengujian tidak masuk ke data browser pengguna.
