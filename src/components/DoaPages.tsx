"use client";
import Link from "next/link";
import { useState } from "react";
import { DoaBlock, terisi, useDoa } from "./DoaBlock";
import { Notice, Page } from "./ui";

export function DoaJenazahPage() {
  const { data, error } = useDoa();
  const [g, setG] = useState<"L" | "P">("L");
  return (
    <Page wide>
      <Link href="/" className="btn btn-quiet btn-sm">← Kembali</Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Doa untuk almarhum/almarhumah</h1>
      <fieldset className="mt-3">
        <legend className="label">Doa untuk</legend>
        <div className="flex gap-2">
          {(["L", "P"] as const).map((x) => (
            <label key={x} className={`btn flex-1 ${g === x ? "btn-primary" : ""}`}>
              <input type="radio" name="g" className="sr-only" checked={g === x} onChange={() => setG(x)} />
              {x === "L" ? "Almarhum" : "Almarhumah"}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <div className="mt-4"><Notice tone="error">Doa tidak bisa dimuat. Periksa sinyal Anda.</Notice></div>}
      {!data && !error && <p role="status" className="py-8 text-center">Memuat doa…</p>}
      <div className="mt-4 space-y-4">
        {data?.jenazah.map((d) => {
          const text = g === "P" && d.perempuan ? d.perempuan : d.hanyaLakiLaki && g === "P" ? null : d;
          if (!text)
            return (
              <article key={d.id} className="card p-4">
                <h3 className="font-serif text-lg font-semibold">{d.judul}</h3>
                <p className="mt-2 font-bold" style={{ color: "var(--gold)" }}>Lafal doa ini untuk laki-laki, dan versi perempuannya belum diisi. Mohon tanyakan ke ustaz keluarga.</p>
              </article>
            );
          return (
            <div key={d.id}>
              <DoaBlock doa={text} title={d.judul} />
              {d.rujukan && (
                <details className="card mt-2 p-3">
                  <summary className="min-h-12 cursor-pointer py-2 font-bold">Rujukan dan keterangan</summary>
                  <p className="whitespace-pre-line text-[.95rem]">{d.rujukan}</p>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </Page>
  );
}

export function TahlilPage() {
  const { data, error } = useDoa();
  const bagian = data?.tahlil.bagian.filter(terisi) ?? [];
  return (
    <Page wide>
      <Link href="/" className="btn btn-quiet btn-sm">← Kembali</Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Tahlil</h1>
      {error && <div className="mt-4"><Notice tone="error">Tidak bisa dimuat. Periksa sinyal Anda.</Notice></div>}
      {data && bagian.length === 0 && (
        <div className="card mt-4 p-5">
          <p className="font-bold">Teks tahlil belum tersedia di aplikasi ini.</p>
          <p className="mt-2">Teks tahlil tidak ada di sumber data Al-Qur&apos;an yang dipakai, dan tidak boleh diketik dari ingatan. Pengelola aplikasi mengisinya dari buku tahlil keluarga yang sudah diperiksa ustaz.</p>
        </div>
      )}
      <div className="mt-4 space-y-4">
        {bagian.map((b, i) => <DoaBlock key={i} doa={b} title={b.judul || undefined} />)}
      </div>
    </Page>
  );
}
