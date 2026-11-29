// Logika murni (tanpa I/O): status juz, putaran, rekap untuk WhatsApp. Dipakai server dan klien.
export const JUZ_COUNT = 30;

export type Gender = "L" | "P";
export type KhatamanStatus = "open" | "closed" | "archived";
export type JuzStatus = "available" | "reading" | "done";

export type Entry = {
  state: "reading" | "done";
  name: string;
  device: string; // hash token perangkat, atau "admin"
  claimedAt: number;
  doneAt?: number;
  byAdmin?: boolean;
};

export type Meta = {
  id: string;
  nama: string;
  gender: Gender;
  binBinti: string;
  wafat?: string;
  target?: string;
  catatan?: string;
  round: number;
  status: KhatamanStatus;
  adminHash: string;
  createdAt: number;
};

export type PublicMeta = Omit<Meta, "adminHash">;
export type PublicEntry = { state: "reading" | "done"; name: string; mine: boolean; claimedAt: number; doneAt?: number };
export type PublicView = {
  meta: PublicMeta;
  juz: Record<string, PublicEntry>;
  rev: number;
  isAdmin: boolean;
};

export const LIMITS = { nama: 60, binBinti: 60, name: 40, catatan: 300, tanggal: 10 } as const;

export function juzStatus(entries: Record<string, { state: "reading" | "done" }>, n: number): JuzStatus {
  const e = entries[String(n)];
  return e ? e.state : "available";
}

export function summarize(entries: Record<string, { state: "reading" | "done" }>) {
  let done = 0;
  let reading = 0;
  for (let n = 1; n <= JUZ_COUNT; n++) {
    const s = juzStatus(entries, n);
    if (s === "done") done++;
    else if (s === "reading") reading++;
  }
  return { done, reading, available: JUZ_COUNT - done - reading };
}

export function isKhatam(entries: Record<string, { state: "reading" | "done" }>): boolean {
  return summarize(entries).done === JUZ_COUNT;
}

export function gelar(gender: Gender): { almarhum: string; bin: string } {
  return gender === "P" ? { almarhum: "almarhumah", bin: "binti" } : { almarhum: "almarhum", bin: "bin" };
}

/**
 * Rapikan huruf besar nama untuk tampilan: hanya jika seluruhnya huruf kecil (mis. "rahman bin lukman"),
 * awal setiap kata dijadikan huruf besar. Nama yang sudah diketik dengan huruf besar dibiarkan apa adanya.
 */
export function rapikanNama(s: string): string {
  if (!s || s !== s.toLowerCase()) return s;
  return s
    .split(" ")
    .map((w, i) => (i > 0 && /^(bin|binti)$/.test(w) ? w : w.replace(/(^|[-(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())))
    .join(" ");
}

/** "Akmal bin Amirullah" (tanpa gelar almarhum) */
export function namaDanBin(m: Pick<Meta, "nama" | "gender" | "binBinti">): string {
  return `${rapikanNama(m.nama)}${m.binBinti ? ` ${gelar(m.gender).bin} ${rapikanNama(m.binBinti)}` : ""}`;
}

/** "almarhum Akmal bin Amirullah" */
export function namaLengkap(m: Pick<Meta, "nama" | "gender" | "binBinti">): string {
  const g = gelar(m.gender);
  return `${g.almarhum} ${rapikanNama(m.nama)}${m.binBinti ? ` ${g.bin} ${rapikanNama(m.binBinti)}` : ""}`;
}

export function rekap(
  m: Pick<Meta, "nama" | "gender" | "binBinti" | "round">,
  entries: Record<string, { state: "reading" | "done"; name: string }>,
  link?: string,
): string {
  const lines = [`Khataman Al-Qur'an untuk ${namaLengkap(m)}${m.round > 1 ? ` (putaran ${m.round})` : ""}:`];
  for (let n = 1; n <= JUZ_COUNT; n++) {
    const e = entries[String(n)];
    if (!e) lines.push(`⬜ Juz ${n}`);
    else lines.push(`${e.state === "done" ? "✅" : "⏳"} Juz ${n} - ${e.name}`);
  }
  const s = summarize(entries);
  lines.push("", `Selesai ${s.done}/30, sedang dibaca ${s.reading}, tersedia ${s.available}.`);
  if (link) lines.push("", `Ambil juz di sini: ${link}`);
  return lines.join("\n");
}

export function pesanBagikan(m: Pick<Meta, "nama" | "gender" | "binBinti" | "target">, link: string): string {
  const t = m.target ? `\nTarget selesai: ${m.target}.` : "";
  return `Assalamu'alaikum. Mari kita khatamkan Al-Qur'an untuk ${namaLengkap(m)}.${t}\nSilakan buka link ini, isi nama, lalu pilih juz yang mau dibaca:\n${link}`;
}

/** Bersihkan input: potong spasi di tepi, rapatkan spasi ganda, batasi panjang. Hanya untuk nama/catatan pengguna, bukan teks agama. */
export function bersihkan(s: unknown, max: number): string {
  if (typeof s !== "string") return "";
  return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
