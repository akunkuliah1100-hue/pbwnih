# Textile Care

Website statis dengan halaman beranda, layanan, tentang kami, serta kontak dan pemesanan terpadu. Buka `index.html` di browser; tidak perlu proses build. `pesan-sekarang.html` tetap tersedia sebagai pengalihan ke halaman terpadu.

## Struktur

- `css/base.css`: design system dan komponen bersama.
- `css/`: gaya khusus tiap halaman.
- `js/`: navigasi, jadwal pemesanan, dan formulir WhatsApp.
- `assets/`: tempat menyimpan foto layanan.

## Sebelum digunakan

- Tinjau `CONFIG` di `js/calendar.js` untuk mengubah zona waktu WIB, jam operasional, slot tetap, dan tanggal libur.
- Foto beranda, paket layanan, dan cakupan Jabodetabek disimpan di `assets/` dan digunakan pada halaman terkait.

Playfair Display digunakan pada judul untuk memberi kesan layanan tekstil yang terkurasi. Inter digunakan pada teks isi untuk menjaga keterbacaan antarmuka.
