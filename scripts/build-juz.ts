// Menyusun 30 berkas juz dari berkas surah mentah. Teks hanya DISALIN (tanpa trim/normalisasi/koreksi).
// Batas juz: Tanzil, disilang dengan Quran.com; build gagal jika berbeda. Jalankan: npm run data:build
import { readFile, writeFile, mkdir } from "node:fs/promises";

const src = new URL("../data/quran/", import.meta.url);
const out = new URL("../public/data/", import.meta.url);
await mkdir(new URL("juz/", out), { recursive: true });
await mkdir(new URL("surat/", out), { recursive: true });

type Ayat = { nomorAyat: number; teksArab: string; teksLatin: string; teksIndonesia: string };
type Surat = { nomor: number; nama: string; namaLatin: string; arti: string; jumlahAyat: number; ayat: Ayat[]; audioFull: Record<string, string> };

const surat: Surat[] = [];
for (let n = 1; n <= 114; n++) {
  const raw = await readFile(new URL(`surat/${String(n).padStart(3, "0")}.json`, src), "utf8");
  surat.push(JSON.parse(raw).data as Surat);
}

// --- batas juz dari Tanzil
const xml = await readFile(new URL("tanzil-quran-data.xml", src), "utf8");
const starts = [...xml.matchAll(/<juz index="(\d+)" sura="(\d+)" aya="(\d+)"/g)].map((m) => ({
  juz: +m[1]!, sura: +m[2]!, aya: +m[3]!,
}));
if (starts.length !== 30) throw new Error("Tanzil: juz bukan 30");

type Range = { surah: number; from: number; to: number };
function rangesFor(i: number): Range[] {
  const s = starts[i]!;
  const next = starts[i + 1];
  const endSura = next ? (next.aya === 1 ? next.sura - 1 : next.sura) : 114;
  const endAya = next ? (next.aya === 1 ? surat[next.sura - 2]!.jumlahAyat : next.aya - 1) : surat[113]!.jumlahAyat;
  const res: Range[] = [];
  for (let n = s.sura; n <= endSura; n++) {
    const total = surat[n - 1]!.jumlahAyat;
    res.push({ surah: n, from: n === s.sura ? s.aya : 1, to: n === endSura ? endAya : total });
  }
  return res;
}

// --- silang-cek dengan Quran.com
const qc = JSON.parse(await readFile(new URL("qurancom-juzs.json", src), "utf8")).juzs as {
  juz_number: number; verse_mapping: Record<string, string>;
}[];
for (let i = 0; i < 30; i++) {
  const mine = rangesFor(i).map((r) => `${r.surah}:${r.from}-${r.to}`).join(",");
  const theirs = qc.find((j) => j.juz_number === i + 1)!;
  const other = Object.entries(theirs.verse_mapping).map(([k, v]) => `${k}:${v}`).join(",");
  if (mine !== other) throw new Error(`Juz ${i + 1} beda: Tanzil=${mine} Quran.com=${other}`);
}

// Bismillah: disalin dari ayat 1 surah Al-Fatihah di sumber (bukan diketik).
const bismillah = surat[0]!.ayat[0]!;

for (let i = 0; i < 30; i++) {
  const segments = rangesFor(i).map((r) => {
    const s = surat[r.surah - 1]!;
    const ayat = s.ayat.filter((a) => a.nomorAyat >= r.from && a.nomorAyat <= r.to);
    return {
      surah: s.nomor, nama: s.nama, namaLatin: s.namaLatin, arti: s.arti,
      // Judul surah baru: ditampilkan bismillah (dari sumber) kecuali Al-Fatihah (sudah ayat 1) dan At-Taubah.
      bismillah: r.from === 1 && s.nomor !== 1 && s.nomor !== 9 ? bismillah.teksArab : null,
      ayat: ayat.map((a) => ({ n: a.nomorAyat, ar: a.teksArab, lat: a.teksLatin, id: a.teksIndonesia })),
    };
  });
  await writeFile(new URL(`juz/${String(i + 1).padStart(2, "0")}.json`, out), JSON.stringify({ juz: i + 1, segments }));
}

await writeFile(
  new URL("surat.json", out),
  JSON.stringify(surat.map((s) => ({ nomor: s.nomor, nama: s.nama, namaLatin: s.namaLatin, arti: s.arti, jumlahAyat: s.jumlahAyat }))),
);
// Indeks ringan isi tiap juz (nama surah + rentang ayat) untuk tampilan daftar. Dibangkitkan, bukan diketik.
const index = Array.from({ length: 30 }, (_, i) => ({
  juz: i + 1,
  isi: rangesFor(i).map((r) => ({ surah: r.surah, namaLatin: surat[r.surah - 1]!.namaLatin, from: r.from, to: r.to })),
}));
await writeFile(
  new URL("../src/lib/juz-index.generated.ts", import.meta.url),
  `// DIBANGKITKAN oleh scripts/build-juz.ts — jangan diubah manual.\nexport const JUZ_INDEX = ${JSON.stringify(index)} as const;\n`,
);
const y = surat[35]!;
await writeFile(
  new URL("surat/036.json", out),
  JSON.stringify({
    nomor: y.nomor, nama: y.nama, namaLatin: y.namaLatin, arti: y.arti, jumlahAyat: y.jumlahAyat, audioFull: y.audioFull,
    bismillah: bismillah.teksArab,
    ayat: y.ayat.map((a) => ({ n: a.nomorAyat, ar: a.teksArab, lat: a.teksLatin, id: a.teksIndonesia })),
  }),
);
console.log("Juz selesai disusun; batas Tanzil = Quran.com.");
