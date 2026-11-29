# Catatan Keputusan

Keputusan kecil yang saya ambil sendiri. Keputusan besar ada di `PLAN.md` dan menunggu persetujuan.

| Tanggal | Keputusan | Alasan |
|---|---|---|
| 2026-11-29 | Folder project: `khataman-keluarga/` di dalam `/Users/muhammadnurrahman/Code` | Diminta: folder khusus untuk project ini |
| 2026-11-29 | npm workspaces, bukan pnpm | pnpm belum terpasang; Node 24 + npm 11 sudah ada; tidak perlu alat tambahan |
| 2026-11-29 | Batas juz dari Tanzil, disilang dengan Quran.com | equran.id tidak punya endpoint juz (404); kedua sumber bisa diakses |
| 2026-11-29 | Token admin ditaruh di URL fragment (`#`) | Tidak terkirim ke server/log/Referer |
| 2026-11-29 | Tanpa AWS WAF | Biaya tetap bulanan terlalu besar untuk app keluarga; pakai throttling + penghitung per-IP |
| 2026-11-29 | Belum `git init` | Menunggu persetujuan rencana; commit pertama di akhir Fase 1 |
| 2026-11-29 | Ruang lingkup disederhanakan atas permintaan: hanya Vercel (+ Upstash Redis dari Vercel Marketplace), tanpa AWS | Aplikasi internal keluarga; satu platform paling mudah dirawat |
| 2026-11-29 | Next.js (bukan React+Vite) | Halaman, API, dan pratinjau Open Graph per khataman dalam satu proyek di Vercel |
| 2026-11-29 | Klaim juz dengan `HSETNX`; batal/selesai tanpa transaksi | Hanya klaim yang rawan balapan; batal/selesai hanya dilakukan pemilik juz |
| 2026-11-29 | Doa jenazah tampil dengan label "Belum diperiksa ustaz keluarga" (bukan disembunyikan) | Atas pertimbangan kemudahan; teks tetap dari sumber tercatat dan field `diverifikasi` ada |
| 2026-11-29 | Lafal "lahu" (doa id 30, 33) tidak ditampilkan ke almarhumah sampai versi perempuan diisi | Dhamir tidak boleh diubah otomatis |
| 2026-11-29 | Mode offline/PWA dan Playwright E2E ditunda | Di luar versi ringan; bisa ditambah |
