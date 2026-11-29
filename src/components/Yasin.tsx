"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Page } from "./ui";
import { ReadingControls, SegmentView } from "./Reader";
import { store } from "@/lib/client";

type Yasin = {
  nomor: number; nama: string; namaLatin: string; arti: string; bismillah: string;
  audioFull: Record<string, string>;
  ayat: { n: number; ar: string; lat: string; id: string }[];
};

const qariName = (url: string) => decodeURIComponent(url.split("/").slice(-2, -1)[0] ?? "").replace(/-/g, " ");

export function Yasin() {
  const [d, setD] = useState<Yasin | null>(null);
  const [err, setErr] = useState(false);
  const [size, setSize] = useState(1);
  const [latin, setLatin] = useState(true);
  const [arti, setArti] = useState(true);
  const [qari, setQari] = useState("");
  const [audioOn, setAudioOn] = useState(false);

  useEffect(() => {
    const s = Number(store.get("kk:size"));
    if (s) setSize(s);
    if (store.get("kk:latin") === "0") setLatin(false);
    if (store.get("kk:arti") === "0") setArti(false);
  }, []);
  const load = () => {
    setErr(false);
    fetch("/data/surat/036.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: Yasin) => { setD(x); setQari(Object.keys(x.audioFull)[0] ?? ""); }).catch(() => setErr(true));
  };
  useEffect(load, []);

  return (
    <Page wide>
      <Link href="/" className="btn btn-quiet btn-sm">← Kembali</Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Surah Yasin</h1>
      <ReadingControls
        size={size} setSize={(n) => { setSize(n); store.set("kk:size", String(n)); }}
        latin={latin} setLatin={(b) => { setLatin(b); store.set("kk:latin", b ? "1" : "0"); }}
        arti={arti} setArti={(b) => { setArti(b); store.set("kk:arti", b ? "1" : "0"); }}
      />
      {err && (
        <div className="card mt-4 p-5 text-center">
          <p className="font-bold">Bacaan tidak bisa dimuat. Periksa sinyal Anda.</p>
          <button className="btn btn-primary mt-3" onClick={load}>Coba lagi</button>
        </div>
      )}
      {!d && !err && <p role="status" className="py-12 text-center text-lg">Memuat bacaan…</p>}
      {d && (
        <>
          <section aria-labelledby="audio" className="card mt-4 p-3">
            <h2 id="audio" className="font-bold">Audio (opsional)</h2>
            {!audioOn ? (
              <>
                <p className="hint mb-2">Audio diputar dari server EQuran.id dan butuh internet.</p>
                <button className="btn w-full" onClick={() => setAudioOn(true)}>Tampilkan pemutar audio</button>
              </>
            ) : (
              <div className="space-y-2">
                <label className="label" htmlFor="qari">Pembaca</label>
                <select id="qari" className="field" value={qari} onChange={(e) => setQari(e.target.value)}>
                  {Object.entries(d.audioFull).map(([k, u]) => <option key={k} value={k}>{qariName(u)}</option>)}
                </select>
                <audio key={qari} controls preload="none" className="w-full" src={d.audioFull[qari]}>
                  Peramban Anda tidak mendukung pemutar audio.
                </audio>
              </div>
            )}
          </section>
          <SegmentView
            seg={{ surah: d.nomor, nama: d.nama, namaLatin: d.namaLatin, arti: d.arti, bismillah: d.bismillah, ayat: d.ayat }}
            size={size} latin={latin} arti={arti}
          />
          <p className="hint mt-6">Sumber teks: EQuran.id (data Kemenag RI).</p>
        </>
      )}
    </Page>
  );
}
