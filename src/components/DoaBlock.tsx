"use client";
import { useEffect, useState } from "react";

export type DoaText = { arab: string; latin: string; arti: string; sumber: string; diverifikasi: boolean; diverifikasiOleh: string };
export type DoaJenazah = DoaText & { id: number; judul: string; rujukan: string; hanyaLakiLaki: boolean; perempuan: DoaText | null };
export type DoaData = {
  jenazah: DoaJenazah[];
  tahlil: { judul: string; bagian: (DoaText & { judul: string })[] };
  doaKhatam: { judul: string; lakiLaki: DoaText; perempuan: DoaText };
};

export const terisi = (d?: { arab?: string } | null) => !!d && !!d.arab && d.arab.trim() !== "";

let cache: Promise<DoaData> | null = null;
function loadDoa(): Promise<DoaData> {
  if (!cache) {
    cache = fetch("/data/doa.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("doa"))));
    cache.catch(() => { cache = null; });
  }
  return cache;
}

export function useDoa(): { data: DoaData | null; error: boolean; retry: () => void } {
  const [data, setData] = useState<DoaData | null>(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setError(false);
    loadDoa().then((d) => live && setData(d)).catch(() => live && setError(true));
    return () => { live = false; };
  }, [tick]);
  return { data, error, retry: () => setTick((t) => t + 1) };
}

export function DoaBlock({ doa, title, size = 1, latin = true, arti = true }: { doa: DoaText; title?: string; size?: number; latin?: boolean; arti?: boolean }) {
  const textSize = `${Math.max(0.95, size)}rem`;
  return (
    <article className="card p-4">
      {title && <h3 className="font-serif text-lg font-semibold">{title}</h3>}
      <p className="arab mt-2" lang="ar" dir="rtl" style={{ fontSize: `${1.7 * size}rem` }}>{doa.arab}</p>
      {latin && doa.latin && <p className="mt-2 italic text-green" style={{ fontSize: textSize }}>{doa.latin}</p>}
      {arti && doa.arti && <p className="mt-2" style={{ fontSize: textSize }}>{doa.arti}</p>}
      <p className="hint mt-3 border-t border-line pt-2">
        Sumber: {doa.sumber || "belum dicatat"}.{" "}
        {doa.diverifikasi ? `Sudah diperiksa oleh ${doa.diverifikasiOleh || "pengelola"}.` : "Belum diperiksa ustaz keluarga."}
      </p>
    </article>
  );
}
