"use client";
import { useEffect, useState } from "react";
import type { Gender } from "@/lib/core";
import { DoaBlock, terisi, useDoa } from "./DoaBlock";
import { Notice, Page } from "./ui";
import { ReaderBar, ReadingSkeleton, SettingsSheet } from "./ReaderChrome";
import { useReadingPrefs } from "./usePrefs";
import { backHref } from "./KhatamanView";

function useBack(khatamanId?: string) {
  const [back, setBack] = useState("/");
  useEffect(() => { if (khatamanId) setBack(backHref(khatamanId)); }, [khatamanId]);
  return back;
}

function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="card mt-4 p-5 text-center">
      <p className="font-bold">Tidak bisa dimuat. Periksa sinyal Anda.</p>
      <button className="btn btn-primary mt-3 w-full" onClick={retry}>Coba lagi</button>
    </div>
  );
}

export function DoaJenazahPage({ khatamanId, gender }: { khatamanId?: string; gender?: Gender }) {
  const { data, error, retry } = useDoa();
  const [g, setG] = useState<Gender>(gender ?? "L");
  const prefs = useReadingPrefs();
  const [settings, setSettings] = useState(false);
  const back = useBack(khatamanId);
  const title = g === "P" ? "Doa untuk almarhumah" : "Doa untuk almarhum";
  return (
    <>
      <ReaderBar back={back} backLabel="Kembali" title={title} sub="Doa dari hadits, dengan rujukan" onSettings={() => setSettings(true)} />
      <Page wide>
        <h1 className="sr-only">{title}</h1>
        {!gender && (
          <fieldset>
            <legend className="label">Doa ini untuk</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["L", "P"] as const).map((x) => (
                <label key={x} className="choice">
                  <input type="radio" name="g" className="sr-only" checked={g === x} onChange={() => setG(x)} />
                  {x === "L" ? "Almarhum (laki-laki)" : "Almarhumah (perempuan)"}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {gender && (
          <p className="hint">Lafal disesuaikan untuk {g === "P" ? "almarhumah (perempuan)" : "almarhum (laki-laki)"}. <button className="btn-link !min-h-0 !p-0" onClick={() => setG(g === "P" ? "L" : "P")}>Lihat versi {g === "P" ? "laki-laki" : "perempuan"}</button></p>
        )}
        {error && <LoadError retry={retry} />}
        {!data && !error && <ReadingSkeleton />}
        <div className="mt-4 space-y-4">
          {data?.jenazah.map((d) => {
            const text = g === "P" && d.perempuan ? d.perempuan : d.hanyaLakiLaki && g === "P" ? null : d;
            if (!text)
              return (
                <article key={d.id} className="card p-4">
                  <h3 className="font-serif text-lg font-semibold">{d.judul}</h3>
                  <p className="mt-2 font-bold text-gold">Lafal doa ini untuk laki-laki, dan versi perempuannya belum diisi. Mohon tanyakan ke ustaz keluarga.</p>
                </article>
              );
            return (
              <div key={d.id}>
                <DoaBlock doa={text} title={d.judul} size={prefs.size} latin={prefs.latin} arti={prefs.arti} />
                {d.rujukan && (
                  <details className="mt-2 rounded-xl border border-line px-3">
                    <summary className="min-h-12 cursor-pointer py-3 font-bold">Rujukan dan keterangan</summary>
                    <p className="whitespace-pre-line pb-3 text-[.95rem]">{d.rujukan}</p>
                  </details>
                )}
              </div>
            );
          })}
        </div>
      </Page>
      {settings && <SettingsSheet prefs={prefs} onClose={() => setSettings(false)} />}
    </>
  );
}

export function TahlilPage({ khatamanId }: { khatamanId?: string }) {
  const { data, error, retry } = useDoa();
  const prefs = useReadingPrefs();
  const [settings, setSettings] = useState(false);
  const back = useBack(khatamanId);
  const bagian = data?.tahlil.bagian.filter(terisi) ?? [];
  return (
    <>
      <ReaderBar back={back} title="Tahlil" onSettings={() => setSettings(true)} />
      <Page wide>
        <h1 className="sr-only">Tahlil</h1>
        {error && <LoadError retry={retry} />}
        {!data && !error && <ReadingSkeleton />}
        {data && bagian.length === 0 && (
          <div className="mt-2">
            <Notice tone="warn" live={false}>Teks tahlil belum tersedia di aplikasi ini.</Notice>
            <p className="mt-3">Teks tahlil tidak ada di sumber data Al-Qur&apos;an yang dipakai, dan tidak boleh diketik dari ingatan. Pengelola aplikasi mengisinya dari buku tahlil keluarga yang sudah diperiksa ustaz.</p>
          </div>
        )}
        <div className="mt-2 space-y-4">
          {bagian.map((b, i) => <DoaBlock key={i} doa={b} title={b.judul || undefined} size={prefs.size} latin={prefs.latin} arti={prefs.arti} />)}
        </div>
      </Page>
      {settings && <SettingsSheet prefs={prefs} onClose={() => setSettings(false)} />}
    </>
  );
}
