# Arah desain Laris

Laris adalah ruang kerja F&B untuk owner, kasir, manajer logistik, dan tim marketing. Desainnya mengambil inspirasi visual editorial hospitality dari dokumen referensi yang diberikan pengguna, lalu menyesuaikannya untuk pekerjaan harian yang padat data.

## Prinsip visual

- Permukaan kertas `#F4EBDD`, kartu krem `#FFF4E6`, teks utama `#1B1814`, dan teks pendukung `#656058`.
- Terracotta `#A4461F` dipakai sebagai aksen kecil pada label dan penanda. Warna status tetap memiliki teks yang menjelaskan maknanya.
- Gloock digunakan untuk judul dan angka sorotan; Figtree untuk navigasi, tabel, formulir, dan teks kerja.
- Foto makanan dan suasana kedai menjadi aksen pada login, ringkasan, dan pemasaran. Aset foto disimpan di `public/images` agar tidak bergantung pada layanan gambar saat aplikasi dijalankan.
- Garis pemisah tipis dan perbedaan warna permukaan membangun hierarki. Bayangan hanya muncul saat interaksi yang memang perlu terasa terangkat.

## Penyesuaian untuk dashboard

- Ukuran judul editorial dibatasi agar tabel, takaran bahan, dan alur pembayaran tetap terbaca.
- Navigasi tetap menunjukkan halaman aktif; tiap peran hanya melihat halaman yang sesuai wewenangnya.
- Tombol dan pilihan berbentuk pil dengan target sentuh minimal 44 piksel. Fokus keyboard terlihat jelas.
- Data penjualan dan stok menggunakan angka tabular. Warna tidak menjadi satu-satunya penanda status.
- Gerak kecil hanya muncul pada perangkat yang mendukung hover. Preferensi `prefers-reduced-motion` menonaktifkan animasi.
- Struk cetak menggunakan tipografi sederhana agar cocok untuk printer kasir.

Referensi asli ditujukan untuk travel dan hospitality. Pola seperti hero layar penuh, marquee, dan grid editorial empat kolom tidak dipaksakan ke halaman kasir karena menghambat tugas operasional.

## Interaksi dari referensi Nera

Rekaman Nera memperlihatkan navigasi yang memberi tanda halaman aktif, hero oranye dengan cahaya lembut, dan respons hover yang singkat. Di Laris pola itu diterapkan pada halaman pemasaran, navigasi peran, tombol aksi, serta pilihan periode dan tab takaran bahan. Seluruh tombol memberi respons tekan yang halus; pilihan dua arah memakai indikator kapsul yang bergeser dan keadaan aktifnya diumumkan lewat `aria-pressed`.

Animasi tidak mengubah data usaha. Dialog tetap dibuka oleh tindakan pengguna, sedangkan persetujuan pembelian dan kampanye tetap memerlukan klik akhir yang jelas. Gerak dihentikan ketika pengguna memilih reduced motion. Bola logo bank, maskot Nera, dan ilustrasi dompet tidak digunakan karena Laris tidak memiliki integrasi tersebut.
