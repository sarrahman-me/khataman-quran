"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { IconBack, Sheet } from "./ui";
import { ThemeSwitch } from "./ThemeToggle";
import { SIZE_MAX, SIZE_MIN, SIZE_STEP, type ReadingPrefs } from "./usePrefs";

export type Ayat = { n: number; ar: string; lat: string; id: string };
export type Segment = { surah: number; nama: string; namaLatin: string; arti: string; bismillah: string | null; ayat: Ayat[] };

export function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setP(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return p;
}

/** Bar atas lengket untuk halaman bacaan: kembali, judul, pengaturan huruf, garis kemajuan. */
export function ReaderBar({ back, backLabel = "Kembali", title, sub, onSettings, progress }: {
  back: string; backLabel?: string; title: string; sub?: ReactNode; onSettings: () => void; progress?: number;
}) {
  return (
    <div className="topbar">
      <div className="mx-auto flex max-w-3xl items-center gap-1 px-2 py-1.5">
        <Link href={back} className="icon-btn" aria-label={backLabel}><IconBack /></Link>
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate font-serif text-lg font-semibold leading-tight">{title}</p>
          {sub && <p className="hint truncate text-[.8rem] leading-tight">{sub}</p>}
        </div>
        <button type="button" onClick={onSettings} className="icon-btn px-3 font-serif text-xl font-semibold" aria-label="Pengaturan bacaan: ukuran huruf, latin, arti, tampilan">
          Aa
        </button>
      </div>
      {progress !== undefined && (
        <div className="h-1 bg-line" aria-hidden>
          <div className="h-full bg-green" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </div>
  );
}

export function SettingsSheet({ prefs, sample, onClose, showTexts = true }: { prefs: ReadingPrefs; sample?: string; onClose: () => void; showTexts?: boolean }) {
  const { size, setSize, latin, setLatin, arti, setArti } = prefs;
  const pct = Math.round(size * 100);
  return (
    <Sheet title="Pengaturan bacaan" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="label">Ukuran huruf</p>
          <div className="flex items-center gap-2">
            <button className="btn btn-quiet flex-1 text-sm" aria-label="Perkecil huruf" disabled={size <= SIZE_MIN} onClick={() => setSize(size - SIZE_STEP)}>A−</button>
            <span className="w-16 text-center font-bold" aria-live="polite">{pct}%</span>
            <button className="btn btn-quiet flex-1 text-xl" aria-label="Perbesar huruf" disabled={size >= SIZE_MAX} onClick={() => setSize(size + SIZE_STEP)}>A+</button>
          </div>
          {sample && (
            <div className="mt-2 max-h-40 overflow-hidden rounded-xl border border-line bg-bg px-3 py-2" aria-hidden>
              <p className="arab line-clamp-2" style={{ fontSize: `${1.7 * size}rem` }}>{sample}</p>
            </div>
          )}
          {size !== 1 && <button className="btn-link mt-1 text-sm" onClick={() => setSize(1)}>Kembalikan ke ukuran biasa</button>}
        </div>
        {showTexts && (
          <div className="divide-y divide-line border-y border-line">
            <Toggle on={latin} set={setLatin} title="Tulisan latin" sub="Cara membaca dalam huruf latin" />
            <Toggle on={arti} set={setArti} title="Arti" sub="Terjemahan bahasa Indonesia" />
          </div>
        )}
        <ThemeSwitch />
        <button className="btn btn-primary w-full" onClick={onClose}>Tutup</button>
        <p className="hint text-center">Pengaturan tersimpan otomatis di HP ini.</p>
      </div>
    </Sheet>
  );
}

function Toggle({ on, set, title, sub }: { on: boolean; set: (b: boolean) => void; title: string; sub: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-16 w-full items-center justify-between gap-3 text-left">
      <span><span className="block font-bold">{title}</span><span className="hint block">{sub}</span></span>
      <span className="switch" aria-hidden />
    </button>
  );
}

export function SegmentView({ seg, size, latin, arti }: { seg: Segment; size: number; latin: boolean; arti: boolean }) {
  const textSize = `${Math.max(0.95, size)}rem`;
  return (
    <section id={`s-${seg.surah}`} aria-label={`Surah ${seg.namaLatin}`} className="mt-6 scroll-mt-24">
      {seg.ayat[0]?.n === 1 ? (
        <header className="rounded-2xl border-2 px-3 py-3 text-center" style={{ borderColor: "var(--gold)", background: "var(--gold-soft)" }}>
          <p className="arab text-center text-2xl leading-normal" lang="ar" dir="rtl" style={{ textAlign: "center" }}>{seg.nama}</p>
          <h2 className="font-serif text-xl font-semibold">{seg.namaLatin}</h2>
          <p className="hint">{seg.arti} · Surah ke-{seg.surah}</p>
        </header>
      ) : (
        <p className="hint text-center">Lanjutan surah <strong className="text-ink">{seg.namaLatin}</strong> dari ayat {seg.ayat[0]?.n}</p>
      )}
      {seg.bismillah && <p className="arab mt-3" lang="ar" dir="rtl" style={{ fontSize: `${1.7 * size}rem`, textAlign: "center" }}>{seg.bismillah}</p>}
      <div>
        {seg.ayat.map((a) => (
          <div key={a.n} data-pos={`${seg.surah}:${a.n}`} className="scroll-mt-24 border-b border-line py-4">
            <p className="arab" lang="ar" dir="rtl" style={{ fontSize: `${1.7 * size}rem` }}>
              {a.ar} <span className="ayat-no" aria-label={`ayat ${a.n}`}>{a.n}</span>
            </p>
            {latin && <p className="mt-1 italic text-green" style={{ fontSize: textSize }}>{a.lat}</p>}
            {arti && <p className="mt-1" style={{ fontSize: textSize }}><span className="hint mr-1">{a.n}.</span>{a.id}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ReadingSkeleton() {
  return (
    <div className="mt-6 space-y-6" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="space-y-2 border-b border-line pb-4">
          <div className="skel ml-auto h-8 w-11/12" />
          <div className="skel ml-auto h-8 w-3/4" />
          <div className="skel h-4 w-2/3" />
          <div className="skel h-4 w-5/6" />
        </div>
      ))}
    </div>
  );
}
