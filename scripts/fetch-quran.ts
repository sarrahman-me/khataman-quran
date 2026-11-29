// Mengambil teks Al-Qur'an APA ADANYA dari equran.id v2 (114 surah) dan metadata juz dari Tanzil + Quran.com.
// Respons disimpan sebagai teks mentah tanpa diubah. Jalankan: npm run data:fetch
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const UA = "khataman-keluarga/0.1 (build-time fetch, personal family app)";
const out = new URL("../data/quran/", import.meta.url);
await mkdir(new URL("surat/", out), { recursive: true });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string): Promise<string> {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return await res.text();
    await sleep(1000 * (i + 1));
  }
  throw new Error("Gagal mengambil " + url);
}

const manifest: string[] = [];
async function save(rel: string, text: string) {
  await writeFile(new URL(rel, out), text);
  manifest.push(createHash("sha256").update(text, "utf8").digest("hex") + "  " + rel);
}

for (let n = 1; n <= 114; n++) {
  const text = await get(`https://equran.id/api/v2/surat/${n}`);
  await save(`surat/${String(n).padStart(3, "0")}.json`, text);
  process.stdout.write(`surat ${n}\r`);
  await sleep(300);
}
await save("tanzil-quran-data.xml", await get("https://tanzil.net/res/text/metadata/quran-data.xml"));
await save("qurancom-juzs.json", await get("https://api.quran.com/api/v4/juzs"));
await writeFile(new URL("MANIFEST.sha256", out), manifest.sort().join("\n") + "\n");
await writeFile(
  new URL("SOURCES.md", out),
  `# Sumber data Al-Qur'an

Diambil pada ${new Date().toISOString().slice(0, 10)} oleh scripts/fetch-quran.ts. Berkas di folder ini adalah respons mentah, tidak diubah.

- surat/*.json: https://equran.id/api/v2/surat/{1..114} (teks Arab, latin, terjemahan Indonesia; sumber ayat: Kemenag RI melalui EQuran.id)
- tanzil-quran-data.xml: https://tanzil.net/res/text/metadata/quran-data.xml (batas juz; lisensi CC BY, (C) Tanzil.info)
- qurancom-juzs.json: https://api.quran.com/api/v4/juzs (pembanding batas juz)
- MANIFEST.sha256: checksum SHA-256 tiap berkas; diperiksa oleh test.
`,
);
console.log("\nSelesai.");
