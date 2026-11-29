# Sumber data Al-Qur'an

Diambil pada 2026-11-29 oleh scripts/fetch-quran.ts. Berkas di folder ini adalah respons mentah, tidak diubah.

- surat/*.json: https://equran.id/api/v2/surat/{1..114} (teks Arab, latin, terjemahan Indonesia; sumber ayat: Kemenag RI melalui EQuran.id)
- tanzil-quran-data.xml: https://tanzil.net/res/text/metadata/quran-data.xml (batas juz; lisensi CC BY, (C) Tanzil.info)
- qurancom-juzs.json: https://api.quran.com/api/v4/juzs (pembanding batas juz)
- MANIFEST.sha256: checksum SHA-256 tiap berkas; diperiksa oleh test.
