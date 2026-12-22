# Arah desain Laris

Laris adalah dashboard F&B untuk owner, kasir, manajer logistik, dan tim marketing. Tampilan terbarunya mengambil prinsip visual dari dokumen `nerafinance.id-DESIGN.md` dan rekaman Nera yang diberikan pengguna. Pola halaman publik disesuaikan untuk pekerjaan operasional yang padat data.

## Warna dan permukaan

- Kanvas putih `#FFFFFF`, panel beige `#F5F3EF`, serta bidang selingan `#F4EBE0`.
- Teks utama cokelat gelap `#291F18`; teks pendukung `#605549`.
- Oranye `#FF6A00` menandai aksen dan fokus visual. Tombol utama memakai oranye lebih gelap agar teks putih tetap terbaca.
- Kartu menggunakan batas tipis, sudut 14–16 piksel, dan bayangan hangat yang ringan. Kartu yang dapat diklik merespons hover.
- Hero pemasaran memakai gradasi oranye dan cahaya lembut. Foto F&B tetap muncul pada login, kartu ringkasan, dan kampanye; asetnya disimpan di `public/images`.

## Tipografi

- Manrope Variable dipakai untuk judul, angka sorotan, dan merek. Ini memberi bentuk sans geometris yang mendekati arah Nera tanpa memakai Inter.
- Figtree dipakai untuk navigasi, isi, formulir, tabel, dan tombol. Kedua font dibundel lokal melalui Fontsource.
- Ukuran judul dashboard dijaga di sekitar 27–43 piksel agar informasi stok, laporan, dan kasir tetap mudah dibaca. Angka transaksi menggunakan angka tabular.

## Interaksi

- Setiap tombol memberi respons tekan singkat. CTA utama menggerakkan ikon panah; pilihan dua arah memakai indikator kapsul yang meluncur.
- Navigasi menunjukkan halaman aktif. Dialog dan perubahan data hanya terjadi setelah pengguna memilih tindakan yang sesuai.
- Fokus keyboard terlihat jelas, target sentuh minimal 44 piksel, dan status selalu disertai teks.
- `prefers-reduced-motion` mematikan animasi serta smooth scroll. Struk cetak tetap memakai tata letak sederhana.

Rincian visual halaman publik Nera, termasuk logo bank dan maskot, tidak mewakili fitur Laris. Desain Laris mempertahankan alur kasir, persetujuan stok, dan kampanye sesuai peran masing-masing.
