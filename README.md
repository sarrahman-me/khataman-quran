# Khataman Keluarga

Aplikasi web kecil untuk keluarga: satu link dibagikan sekali, semua orang memilih juz, membaca, dan menandai selesai di sana. Pengganti daftar juz yang dikirim berulang-ulang di grup WhatsApp.

Fitur: membuat khataman, link peserta dan link admin, ambil/selesai/batal juz (dengan konfirmasi dan urungkan), pembaruan otomatis tiap 12 detik, rekap ✅ ⏳ ⬜ untuk WhatsApp, pembaca juz (Arab, latin, arti, ukuran huruf, mode gelap, posisi terakhir dibaca), Yasin dengan audio opsional, doa untuk almarhum/almarhumah, tahlil dan doa khatam (diisi sendiri), putaran berikutnya setelah 30 juz selesai.

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # test data Al-Qur'an + logika khataman
npm run typecheck
npm run e2e        # alur lengkap di ukuran HP (memakai Google Chrome yang terpasang)
```

Jika server dev sudah berjalan di port lain: `E2E_URL=http://localhost:3100 npm run e2e`. Screenshot hasil test ada di `test-results/`.

Secara lokal, data disimpan di `.data/dev-store.json` (tidak perlu akun apa pun). Berkas ini tidak masuk git.

## Deploy ke Vercel (belum dilakukan)

1. Push folder ini ke GitHub, lalu "Add New Project" di Vercel dan pilih repo ini (preset Next.js, tanpa pengaturan lain).
2. Di Vercel: **Storage → Marketplace → Upstash Redis** → pasang ke project. Vercel otomatis menambahkan `KV_REST_API_URL` dan `KV_REST_API_TOKEN`. (Vercel sendiri tidak punya database; Upstash dipasang dari dalam dashboard Vercel, paket gratis cukup untuk keluarga.)
3. Deploy. Tanpa langkah 2 aplikasi menolak jalan di produksi (supaya data tidak hilang diam-diam).
4. Buka alamat Vercel di HP, buat satu khataman percobaan, coba ambil juz dari dua HP.

## Cara pakai

- Buat khataman di `/buat`. Anda mendapat **link peserta** (bagikan ke grup) dan **link admin** (simpan sendiri; tokennya ada setelah tanda `#`, jadi tidak ikut tercatat di server).
- Admin bisa: mengubah data, menandai juz atas nama orang lain, melepas juz, menutup/membuka, mengarsipkan, membuka putaran berikutnya. Ini juga cara memindahkan khataman yang sedang berjalan di WhatsApp: pakai "Catat sedang dibaca/selesai" per juz.
- Ganti HP: juz yang sudah diambil tidak bisa dibatalkan dari HP baru (identitas = token di perangkat). Minta admin melepasnya.

## Teks agama (aturan penting)

Tidak ada teks Arab, latin, atau terjemahan yang diketik manual. Semua dari sumber tercatat:

- **Al-Qur'an**: API EQuran.id v2 (sumber ayat Kemenag RI), diambil sekali lewat skrip dan disimpan mentah di `data/quran/`. Batas juz dari Tanzil (CC BY), disilang dengan Quran.com. Lihat `data/quran/SOURCES.md`.
- **Doa jenazah**: EQuran.id `/api/doa` (rujukan Hisnul Muslim). Ditandai "Belum diperiksa ustaz keluarga" di layar sampai diverifikasi.
- **Tahlil dan doa khatam**: tidak ada di sumber tersebut, jadi `data/doa/isi-sendiri.json` kosong. Selama kosong, halamannya menulis "belum tersedia".
- Lafal doa laki-laki (id 30, 33; memakai "lahu") tidak diubah otomatis untuk perempuan. Isi versi perempuan dari sumber terpercaya di `versiPerempuan`.

Test (`npm test`) memeriksa: 114 surah, 6236 ayat, 30 juz mencakup semua ayat tepat satu kali berurutan, teks juz identik persis dengan sumber, dan checksum berkas sumber.

### Mengisi tahlil / doa khatam / versi perempuan

1. Buka `data/doa/isi-sendiri.json`, isi `arab`, `latin`, `arti`, `sumber` (buku dan halaman). Setelah dicek ustaz, ubah `diverifikasi` menjadi `true` dan isi `diverifikasiOleh`.
2. Jalankan `npm run data:doa:build`, lalu commit dan deploy.

### Memperbarui data Al-Qur'an (jarang perlu)

```bash
npm run data:fetch   # ambil ulang dari equran.id, Tanzil, Quran.com
npm run data:build   # susun ulang 30 juz (gagal jika batas juz Tanzil ≠ Quran.com)
npm test
```

Catatan hak cipta: syarat layanan EQuran.id menyebut terjemahan dan audio dilindungi hak cipta; aplikasi ini untuk keluarga, tidak dijual, dan mencantumkan sumber. Jika ingin lebih aman, kirim email ke kontak EQuran.id untuk konfirmasi, atau hapus terjemahan dari `public/data`. Audio Yasin diputar langsung dari server EQuran.id, tidak disalin.

## Cadangan dan menghapus semuanya

- Data khataman ada di Upstash Redis. Ekspor lewat konsol Upstash (Data Browser) atau `redis-cli --scan`. Data kecil dan bisa dibuat ulang lewat link admin.
- Menghapus semua: hapus project di Vercel dan database Upstash dari dashboard masing-masing. Tidak ada resource lain.

## Keamanan dan privasi

Tanpa kode keluarga: siapa pun yang punya alamat situs bisa membuat khataman, jadi jangan sebarkan alamat situs di luar keluarga (pembuatan dibatasi 10 kali per 10 menit per IP). Kode link 16 karakter acak; token admin 256 bit dan hanya hash-nya yang disimpan; pembatasan jumlah permintaan per IP (IP disimpan hanya sebagai hash berumur pendek); validasi dan batas panjang input di server; `noindex` dan `robots.txt`; tanpa pelacak pihak ketiga; font di-host sendiri. Klaim juz memakai `HSETNX` Redis sehingga dua orang tidak mungkin mengambil juz yang sama.

## Belum dibuat (sengaja)

Akun/login, notifikasi WhatsApp otomatis, mode offline penuh (PWA). Aplikasi bisa ditambahkan ke layar utama HP (ada manifest dan ikon), tetapi tetap butuh internet. Bacaan yang sudah dibuka biasanya tetap tersimpan di cache peramban, tetapi tidak dijamin offline.
