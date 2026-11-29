"use client";
import { useEffect, useState } from "react";
import { Page } from "./ui";
import { ReaderBar, ReadingSkeleton, SegmentView, SettingsSheet, useScrollProgress } from "./ReaderChrome";
import { useReadingPrefs } from "./usePrefs";
import { backHref } from "./KhatamanView";

type Yasin = {
  nomor: number; nama: string; namaLatin: string; arti: string; bismillah: string; jumlahAyat: number;
  audioFull: Record<string, string>;
  ayat: { n: number; ar: string; lat: string; id: string }[];
};

const qariName = (url: string) => decodeURIComponent(url.split("/").slice(-2, -1)[0] ?? "").replace(/-/g, " ");

export function Yasin({ khatamanId }: { khatamanId?: string }) {
  const [d, setD] = useState<Yasin | null>(null);
  const [err, setErr] = useState(false);
  const prefs = useReadingPrefs();
  const [settings, setSettings] = useState(false);
  const [qari, setQari] = useState("");
  const [audioOn, setAudioOn] = useState(false);
  const [back, setBack] = useState("/");
  const progress = useScrollProgress();
  useEffect(() => { if (khatamanId) setBack(backHref(khatamanId)); }, [khatamanId]);

  const load = () => {
    setErr(false);
    fetch("/data/surat/036.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: Yasin) => { setD(x); setQari(Object.keys(x.audioFull)[0] ?? ""); }).catch(() => setErr(true));
  };
  useEffect(load, []);

  return (
    <>
      <ReaderBar
        back={back}
        backLabel={khatamanId ? "Kembali ke halaman khataman" : "Kembali ke halaman awal"}
        title="Surah Yasin"
        sub={d ? `${d.jumlahAyat ?? d.ayat.length} ayat` : undefined}
        onSettings={() => setSettings(true)}
        progress={d ? progress : undefined}
      />
      <Page wide>
        <h1 className="sr-only">Surah Yasin</h1>
        {err && (
          <div className="card mt-4 p-5 text-center">
            <p className="font-bold">Bacaan tidak bisa dimuat. Periksa sinyal Anda.</p>
            <button className="btn btn-primary mt-3 w-full" onClick={load}>Coba lagi</button>
          </div>
        )}
        {!d && !err && <><p role="status" className="sr-only">Memuat bacaan…</p><ReadingSkeleton /></>}
        {d && (
          <>
            <section aria-labelledby="audio" className="card p-3">
              {!audioOn ? (
                <button className="flex min-h-12 w-full items-center justify-between gap-3 text-left" onClick={() => setAudioOn(true)}>
                  <span><span id="audio" className="block font-bold">Dengarkan bacaan</span><span className="hint block">Audio diputar dari internet (EQuran.id)</span></span>
                  <span className="btn btn-sm">Putar</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <h2 id="audio" className="font-bold">Dengarkan bacaan</h2>
                  <label className="label" htmlFor="qari">Pilih qari</label>
                  <select id="qari" className="field" value={qari} onChange={(e) => setQari(e.target.value)}>
                    {Object.entries(d.audioFull).map(([k, u]) => <option key={k} value={k}>{qariName(u)}</option>)}
                  </select>
                  <audio key={qari} controls autoPlay preload="none" className="w-full" src={d.audioFull[qari]}>
                    Peramban Anda tidak mendukung pemutar audio.
                  </audio>
                </div>
              )}
            </section>
            <SegmentView
              seg={{ surah: d.nomor, nama: d.nama, namaLatin: d.namaLatin, arti: d.arti, bismillah: d.bismillah, ayat: d.ayat }}
              size={prefs.size} latin={prefs.latin} arti={prefs.arti}
            />
            <p className="hint mt-6">Sumber teks: EQuran.id (data Kemenag RI).</p>
          </>
        )}
      </Page>
      {settings && <SettingsSheet prefs={prefs} sample={d?.ayat[0]?.ar} onClose={() => setSettings(false)} />}
    </>
  );
}
