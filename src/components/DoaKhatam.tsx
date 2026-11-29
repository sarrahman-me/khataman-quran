"use client";
import type { Gender } from "@/lib/core";
import { DoaBlock, terisi, useDoa } from "./DoaBlock";

export function DoaKhatam({ gender }: { gender: Gender }) {
  const { data, error } = useDoa();
  if (error) return null;
  if (!data) return null;
  const d = gender === "P" ? data.doaKhatam.perempuan : data.doaKhatam.lakiLaki;
  return (
    <div className="mt-4 text-left">
      {terisi(d) ? (
        <DoaBlock doa={d} title="Doa khatam" />
      ) : (
        <p className="hint text-center">Teks doa khatam belum diisi di aplikasi ini.</p>
      )}
    </div>
  );
}
