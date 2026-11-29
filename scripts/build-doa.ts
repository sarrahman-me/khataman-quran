// Menyusun public/data/doa.json dari equran.id /api/doa (mentah) + data/doa/isi-sendiri.json. Tidak mengubah teks.
import { readFile, writeFile, mkdir } from "node:fs/promises";
const dir = new URL("../data/doa/", import.meta.url);
const out = new URL("../public/data/", import.meta.url);
await mkdir(out, { recursive: true });

type Raw = { id: number; grup: string; nama: string; ar: string; tr: string; idn: string; tentang: string };
const raw = JSON.parse(await readFile(new URL("equran-doa-raw.json", dir), "utf8")).data as Raw[];
const own = JSON.parse(await readFile(new URL("isi-sendiri.json", dir), "utf8"));

// Urutan sesuai pemakaian: ta'ziyah, memejamkan mata, memasukkan ke kubur, setelah dimakamkan, ziarah kubur.
const IDS = [31, 30, 32, 33, 34];
// Ada kata "lahu" (laki-laki) pada lafal Arab: id 30 dan 33. Hanya penanda; teks tidak diubah.
const LAKI = new Set([30, 33]);

const filled = (o: { arab?: string }) => !!o && !!o.arab && o.arab.trim() !== "";
const jenazah = IDS.map((id) => {
  const d = raw.find((x) => x.id === id);
  if (!d) throw new Error("Doa " + id + " tidak ada di sumber");
  const p = own.versiPerempuan?.[String(id)];
  return {
    id, judul: d.nama, arab: d.ar, latin: d.tr, arti: d.idn, rujukan: d.tentang,
    sumber: "EQuran.id /api/doa (Hisnul Muslim)", diverifikasi: false, diverifikasiOleh: "",
    hanyaLakiLaki: LAKI.has(id),
    perempuan: filled(p) ? p : null,
  };
});
await writeFile(
  new URL("doa.json", out),
  JSON.stringify({ jenazah, tahlil: own.tahlil, doaKhatam: own.doaKhatam }),
);
console.log("doa.json:", jenazah.length, "doa jenazah; tahlil terisi:", own.tahlil.bagian.some(filled), "; doa khatam terisi:", filled(own.doaKhatam.lakiLaki));
