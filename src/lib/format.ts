// Format tampilan (tanggal, waktu relatif, isi juz). Murni, tanpa I/O.
import { JUZ_INDEX } from "./juz-index.generated";

export function fmtDate(s: string): string {
  const [y, mo, d] = s.split("-").map(Number);
  if (!y || !mo || !d) return s;
  return new Date(y, mo - 1, d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Selisih hari kalender dari hari ini ke tanggal ISO (positif = di masa depan). */
export function daysFromToday(iso: string, now = new Date()): number | null {
  const [y, mo, d] = iso.split("-").map(Number);
  if (!y || !mo || !d) return null;
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const b = new Date(y, mo - 1, d).getTime();
  return Math.round((b - a) / 86400000);
}

export function targetText(iso: string, now = new Date()): string {
  const n = daysFromToday(iso, now);
  const t = fmtDate(iso);
  if (n === null) return t;
  if (n > 1) return `${t} (${n} hari lagi)`;
  if (n === 1) return `${t} (besok)`;
  if (n === 0) return `${t} (hari ini)`;
  return `${t} (sudah lewat)`;
}

/** "baru saja", "5 menit lalu", "2 jam lalu", "3 hari lalu" */
export function relTime(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return "baru saja";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  return `${d} hari lalu`;
}

export type JuzIsi = { surah: number; namaLatin: string; from: number; to: number };

export function juzIsi(n: number): readonly JuzIsi[] {
  return JUZ_INDEX[n - 1]?.isi ?? [];
}

/** Ringkasan isi juz: "Al-Baqarah 142–252" atau "Al-Baqarah 253 – Ali 'Imran 92" atau "An-Naba' – An-Nas". */
export function juzRingkas(n: number): string {
  const isi = juzIsi(n);
  if (isi.length === 0) return "";
  const a = isi[0]!;
  const b = isi[isi.length - 1]!;
  if (isi.length === 1) return `${a.namaLatin} ${a.from}–${a.to}`;
  const awal = a.from === 1 ? a.namaLatin : `${a.namaLatin} ${a.from}`;
  const akhir = b.from === 1 && isLastAyat(b) ? b.namaLatin : `${b.namaLatin} ${b.to}`;
  return `${awal} – ${akhir}`;
}

function isLastAyat(r: JuzIsi): boolean {
  // Segmen terakhir dianggap utuh jika juz berikutnya tidak melanjutkan surah yang sama.
  const next = JUZ_INDEX.find((j) => j.isi.some((x) => x.surah === r.surah && x.from > r.to));
  return !next;
}
