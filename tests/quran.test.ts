import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

const root = new URL("../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), "utf8");
const pad = (n: number, w = 3) => String(n).padStart(w, "0");

type RawAyat = { nomorAyat: number; teksArab: string; teksLatin: string; teksIndonesia: string };
const surat = Array.from({ length: 114 }, (_, i) => JSON.parse(read(`data/quran/surat/${pad(i + 1)}.json`)).data as {
  nomor: number; jumlahAyat: number; ayat: RawAyat[];
});
type JuzFile = { juz: number; segments: { surah: number; ayat: { n: number; ar: string; lat: string; id: string }[] }[] };
const juz: JuzFile[] = Array.from({ length: 30 }, (_, i) => JSON.parse(read(`public/data/juz/${pad(i + 1, 2)}.json`)));

describe("Integritas data Al-Qur'an", () => {
  it("ada 114 surah dan total 6236 ayat", () => {
    expect(surat.map((s) => s.nomor)).toEqual(Array.from({ length: 114 }, (_, i) => i + 1));
    expect(surat.reduce((n, s) => n + s.ayat.length, 0)).toBe(6236);
    for (const s of surat) {
      expect(s.ayat.length).toBe(s.jumlahAyat);
      expect(s.ayat.map((a) => a.nomorAyat)).toEqual(Array.from({ length: s.jumlahAyat }, (_, i) => i + 1));
    }
  });

  it("30 juz mencakup semua ayat tepat satu kali, berurutan, tanpa celah/tumpang tindih", () => {
    const seq: string[] = [];
    for (const j of juz) for (const seg of j.segments) for (const a of seg.ayat) seq.push(`${seg.surah}:${a.n}`);
    const expected: string[] = [];
    for (const s of surat) for (const a of s.ayat) expected.push(`${s.nomor}:${a.nomorAyat}`);
    expect(seq.length).toBe(6236);
    expect(new Set(seq).size).toBe(6236);
    expect(seq).toEqual(expected);
  });

  it("teks di berkas juz identik persis dengan berkas surah sumber", () => {
    for (const j of juz) for (const seg of j.segments) for (const a of seg.ayat) {
      const src = surat[seg.surah - 1]!.ayat[a.n - 1]!;
      expect(a.ar).toBe(src.teksArab);
      expect(a.lat).toBe(src.teksLatin);
      expect(a.id).toBe(src.teksIndonesia);
    }
  });

  it("juz penting sesuai pengetahuan umum: juz 1 mulai Al-Fatihah:1, juz 30 mulai An-Naba' dan berakhir An-Nas:6", () => {
    expect(juz[0]!.segments[0]!.surah).toBe(1);
    expect(juz[29]!.segments[0]!.surah).toBe(78);
    const last = juz[29]!.segments.at(-1)!;
    expect(last.surah).toBe(114);
    expect(last.ayat.at(-1)!.n).toBe(6);
  });

  it("checksum berkas sumber sesuai MANIFEST.sha256 (tidak ada yang berubah)", () => {
    const lines = read("data/quran/MANIFEST.sha256").trim().split("\n");
    expect(lines.length).toBe(116);
    for (const line of lines) {
      const [hash, rel] = line.split(/ {2}/) as [string, string];
      expect(createHash("sha256").update(readFileSync(new URL("data/quran/" + rel, root)).toString("utf8"), "utf8").digest("hex")).toBe(hash);
    }
    expect(readdirSync(new URL("data/quran/surat/", root)).length).toBe(114);
  });

  it("surah Yasin (36) berisi 83 ayat dan audio", () => {
    const y = JSON.parse(read("public/data/surat/036.json"));
    expect(y.nomor).toBe(36);
    expect(y.ayat.length).toBe(83);
    expect(Object.keys(y.audioFull).length).toBeGreaterThan(0);
  });
});

describe("Doa", () => {
  it("setiap doa punya sumber dan field verifikasi", () => {
    const d = JSON.parse(read("public/data/doa.json"));
    for (const x of d.jenazah) {
      expect(x.arab.length).toBeGreaterThan(0);
      expect(x.sumber).toBeTruthy();
      expect(typeof x.diverifikasi).toBe("boolean");
      expect(x).toHaveProperty("diverifikasiOleh");
    }
  });
});
