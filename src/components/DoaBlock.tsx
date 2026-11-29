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

export function useDoa(): { data: DoaData | null; error: boolean } {
  const [data, setData] = useState<DoaData | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/data/doa.json")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  }, []);
  return { data, error };
}

export function DoaBlock({ doa, title }: { doa: DoaText; title?: string }) {
  return (
    <article className="card p-4">
      {title && <h3 className="font-serif text-lg font-semibold">{title}</h3>}
      <p className="arab mt-2 text-[1.7rem]" lang="ar" dir="rtl">{doa.arab}</p>
      {doa.latin && <p className="mt-2 italic">{doa.latin}</p>}
      {doa.arti && <p className="mt-2">{doa.arti}</p>}
      <p className="hint mt-3">
        Sumber: {doa.sumber || "belum dicatat"}.{" "}
        {doa.diverifikasi ? `Sudah diperiksa oleh ${doa.diverifikasiOleh || "pengelola"}.` : "Belum diperiksa ustaz keluarga."}
      </p>
    </article>
  );
}
