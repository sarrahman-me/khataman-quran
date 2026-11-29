# Khataman Keluarga (versi ringan, Vercel saja)

Pengganti daftar juz di grup WhatsApp. Satu link dibagikan sekali; semua orang memilih juz, membaca, dan menandai selesai di sana. Dipakai internal keluarga, kapan pun ada yang meninggal.

## Yang dipakai
- **Next.js (TypeScript) di Vercel**: halaman + API dalam satu proyek.
- **Penyimpanan**: Upstash Redis dari Vercel Marketplace (dipasang dari dashboard Vercel, tanpa akun lain). Vercel sendiri tidak punya database; ini pilihan terkecil. Lokal pakai penyimpanan memori/berkas, tanpa akun apa pun.
- Tanpa login. Membuat khataman dilindungi **kode keluarga** (env var `FAMILY_CODE`).

## Alur
1. Anggota keluarga buka situs → "Buat khataman" → isi kode keluarga, nama almarhum/ah, bin/binti, dst.
2. Dapat **link peserta** (dibagikan ke grup sekali) dan **link admin** (disimpan sendiri).
3. Peserta isi nama sekali → ketuk juz → Ambil → Baca → Selesai.
4. 30 juz selesai → halaman doa khatam. Admin bisa buka putaran berikutnya.

## Teks agama
- Al-Qur'an: diambil sekali dari API equran.id v2 lewat skrip, disimpan sebagai JSON di repo, tidak diubah sama sekali. Batas juz: Tanzil (disilang dengan Quran.com). Test: 114 surah, 6236 ayat, 30 juz tanpa celah/tumpang tindih, teks identik dengan sumber.
- Doa jenazah: dari equran.id `/api/doa`, dengan sumber tercatat. Tahlil dan doa khatam tidak tersedia di sumber → file kosong yang diisi sendiri; selama kosong tampil "belum tersedia".
- Tidak ada teks Arab/latin/terjemahan yang saya ketik sendiri.

## Tidak dibuat
AWS, mode offline/PWA, akun/login, notifikasi WhatsApp, tiga arah desain (dipilih satu: kertas hangat + hijau tua).
