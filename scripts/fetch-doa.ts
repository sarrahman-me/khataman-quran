// Mengambil doa jenazah/kematian dari equran.id /api/doa. Hasil mentah disimpan; tidak ada teks yang diubah.
import { writeFile, mkdir } from "node:fs/promises";
const out = new URL("../data/doa/", import.meta.url);
await mkdir(out, { recursive: true });
const raw = await (await fetch("https://equran.id/api/doa", { headers: { "User-Agent": "khataman-keluarga/0.1 (build-time fetch)" } })).text();
await writeFile(new URL("equran-doa-raw.json", out), raw);
const all = JSON.parse(raw).data as { id: number; grup: string; nama: string }[];
const keep = new Set(["Doa Menjelang Wafat", "Doa Jenazah"]);
const kw = /jenazah|kubur|ta'ziyah|talqin|meninggal|wafat|kematian/i;
for (const d of all.filter((d) => keep.has(d.grup) || kw.test(d.nama))) console.log(d.id, "|", d.grup, "|", d.nama);
