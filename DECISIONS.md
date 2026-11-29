# Catatan Keputusan

Keputusan kecil yang saya ambil sendiri. Keputusan besar ada di `PLAN.md` dan menunggu persetujuan.

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 2026-11-29 | Folder project: `khataman-keluarga/` di dalam `/Users/muhammadnurrahman/Code` | Diminta: folder khusus untuk project ini |
| 2026-11-29 | Batas juz dari Tanzil, disilang dengan Quran.com | equran.id tidak punya endpoint juz (404); kedua sumber bisa diakses |
| 2026-11-29 | Token admin ditaruh di URL fragment (`#`) | Tidak terkirim ke server/log/Referer |
| 2026-11-29 | Ruang lingkup disederhanakan atas permintaan: hanya Vercel (+ Upstash Redis dari Vercel Marketplace), tanpa AWS | Aplikasi internal keluarga; satu platform paling mudah dirawat |
| 2026-11-29 | Next.js (bukan React+Vite) | Halaman, API, dan pratinjau Open Graph per khataman dalam satu proyek di Vercel |
| 2026-11-29 | Klaim juz dengan `HSETNX`; batal/selesai tanpa transaksi | Hanya klaim yang rawan balapan; batal/selesai hanya dilakukan pemilik juz |
| 2026-11-29 | Doa jenazah tampil dengan label "Belum diperiksa ustaz keluarga" (bukan disembunyikan) | Atas pertimbangan kemudahan; teks tetap dari sumber tercatat dan field `diverifikasi` ada |
| 2026-11-29 | Lafal "lahu" (doa id 30, 33) tidak ditampilkan ke almarhumah sampai versi perempuan diisi | Dhamir tidak boleh diubah otomatis |
| 2026-11-29 | Mode offline/PWA dan Playwright E2E ditunda | Di luar versi ringan; bisa ditambah |
| 2026-11-29 | Kode keluarga dihapus atas permintaan | Siapa pun yang punya alamat situs dianggap keluarga; tetap ada pembatasan jumlah pembuatan per IP |
| 2026-11-29 | Perombakan UI/UX: ajakan utama sesuai keadaan (ikut membaca / juz saya / khatam), grid juz 3 kolom, nama diminta saat mengambil juz | Pengguna utama membuka link dari grup di HP; satu langkah jelas di tiap keadaan |
| 2026-11-29 | Pembaca: bar atas lengket + pengaturan "Aa", bar bawah "Tandai selesai", tawaran lanjut dari ayat terakhir | Tombol selesai sebelumnya hanya ada di akhir juz (±20 halaman) |
| 2026-11-29 | Indeks isi juz (`src/lib/juz-index.generated.ts`) dibangkitkan oleh `scripts/build-juz.ts` | Menampilkan "Al-Baqarah 142–252" tanpa mengetik data manual |
| 2026-11-29 | E2E Playwright memakai Chrome terpasang (`channel: "chrome"`) | Tidak perlu mengunduh browser Playwright |
