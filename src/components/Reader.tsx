"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { store } from "@/lib/client";
import { Notice, Page, Sheet } from "./ui";
import { ThemeToggle } from "./ThemeToggle";
import { useKhataman } from "./useKhataman";

type Ayat = { n: number; ar: string; lat: string; id: string };
type Segment = { surah: number; nama: string; namaLatin: string; arti: string; bismillah: string | null; ayat: Ayat[] };
type JuzData = { juz: number; segments: Segment[] };

function usePref<T extends string | number | boolean>(key: string, def: T): [T, (v: T) => void] {
  // T diperlebar agar setter menerima nilai lain (bukan hanya literal default)
  const [v, setV] = useState<T>(def);
  useEffect(() => {
    const s = store.get(key);
    if (s !== null) setV((typeof def === "boolean" ? s === "1" : typeof def === "number" ? Number(s) : s) as T);
  }, [key, def]);
  return [v, (x: T) => { setV(x); store.set(key, typeof x === "boolean" ? (x ? "1" : "0") : String(x)); }];
}

export function ReadingControls({ size, setSize, latin, setLatin, arti, setArti }: {
  size: number; setSize: (n: number) => void; latin: boolean; setLatin: (b: boolean) => void; arti: boolean; setArti: (b: boolean) => void;
}) {
  return (
    <div className="card mt-3 grid gap-2 p-3">
      <div className="flex items-center gap-2">
        <span className="font-bold flex-1">Ukuran huruf</span>
        <button className="btn btn-quiet btn-sm" aria-label="Perkecil huruf" disabled={size <= 0.8} onClick={() => setSize(Math.max(0.8, +(size - 0.15).toFixed(2)))}>A−</button>
        <button className="btn btn-quiet btn-sm" aria-label="Perbesar huruf" disabled={size >= 2} onClick={() => setSize(Math.min(2, +(size + 0.15).toFixed(2)))}>A+</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className={`btn btn-sm ${latin ? "btn-primary" : ""}`} aria-pressed={latin} onClick={() => setLatin(!latin)}>{latin ? "Latin: tampil" : "Latin: sembunyi"}</button>
        <button className={`btn btn-sm ${arti ? "btn-primary" : ""}`} aria-pressed={arti} onClick={() => setArti(!arti)}>{arti ? "Arti: tampil" : "Arti: sembunyi"}</button>
      </div>
      <ThemeToggle />
    </div>
  );
}

export function SegmentView({ seg, size, latin, arti, posKey }: { seg: Segment; size: number; latin: boolean; arti: boolean; posKey?: string }) {
  return (
    <section aria-label={`Surah ${seg.namaLatin}`} className="mt-6">
      {seg.ayat[0]?.n === 1 && (
        <header className="card p-3 text-center">
          <h2 className="font-serif text-xl font-semibold">{seg.namaLatin}</h2>
          <p className="arab text-center text-2xl" lang="ar" dir="rtl" style={{ textAlign: "center" }}>{seg.nama}</p>
          <p className="hint">{seg.arti} · Surah ke-{seg.surah}</p>
        </header>
      )}
      {seg.bismillah && <p className="arab mt-3" lang="ar" dir="rtl" style={{ fontSize: `${1.7 * size}rem`, textAlign: "center" }}>{seg.bismillah}</p>}
      <div>
        {seg.ayat.map((a) => (
          <div key={a.n} data-pos={`${seg.surah}:${a.n}`} id={posKey ? `a-${seg.surah}-${a.n}` : undefined} className="border-b border-line py-3">
            <p className="arab" lang="ar" dir="rtl" style={{ fontSize: `${1.7 * size}rem` }}>
              {a.ar} <span className="ayat-no" aria-label={`ayat ${a.n}`}>{a.n}</span>
            </p>
            {latin && <p className="mt-1 italic" style={{ fontSize: `${Math.max(0.95, size) }rem` }}>{a.lat}</p>}
            {arti && <p className="mt-1" style={{ fontSize: `${Math.max(0.95, size) }rem` }}>{a.id}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function Reader({ n, khatamanId }: { n: number; khatamanId?: string }) {
  const [data, setData] = useState<JuzData | null>(null);
  const [err, setErr] = useState(false);
  const [size, setSize] = usePref<number>("kk:size", 1);
  const [latin, setLatin] = usePref<boolean>("kk:latin", true);
  const [arti, setArti] = usePref<boolean>("kk:arti", true);
  const [resume, setResume] = useState<string | null>(null);
  const posKey = `kk:pos:${n}`;
  const lastSeen = useRef<string | null>(null);

  const load = useCallback(() => {
    setErr(false);
    setData(null);
    fetch(`/data/juz/${String(n).padStart(2, "0")}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr(true));
  }, [n]);
  useEffect(load, [load]);
  useEffect(() => setResume(store.get(posKey)), [posKey]);

  // Simpan posisi terakhir dibaca (ayat yang paling dekat dengan atas layar).
  useEffect(() => {
    if (!data) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-pos]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) lastSeen.current = (e.target as HTMLElement).dataset.pos ?? null;
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const save = () => lastSeen.current && store.set(posKey, lastSeen.current);
    const t = setInterval(save, 3000);
    window.addEventListener("pagehide", save);
    return () => { io.disconnect(); clearInterval(t); window.removeEventListener("pagehide", save); save(); };
  }, [data, size, latin, arti, posKey]);

  const goResume = () => {
    const el = resume && document.querySelector(`[data-pos="${resume}"]`);
    if (el) (el as HTMLElement).scrollIntoView({ block: "start" });
  };

  const back = khatamanId ? `/k/${khatamanId}` : "/";

  return (
    <Page wide>
      <Link href={back} className="btn btn-quiet btn-sm">← Kembali</Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">Juz {n}</h1>
      <ReadingControls size={size} setSize={setSize} latin={latin} setLatin={setLatin} arti={arti} setArti={setArti} />
      {resume && data && <button className="btn mt-3 w-full" onClick={goResume}>Lanjutkan dari terakhir dibaca</button>}

      {!data && !err && <p role="status" className="py-12 text-center text-lg">Memuat bacaan…</p>}
      {err && (
        <div className="card mt-4 p-5 text-center">
          <p className="font-bold">Bacaan tidak bisa dimuat. Periksa sinyal Anda.</p>
          <button className="btn btn-primary mt-3" onClick={load}>Coba lagi</button>
        </div>
      )}
      {data && data.segments.map((s) => <SegmentView key={s.surah} seg={s} size={size} latin={latin} arti={arti} posKey={posKey} />)}

      {data && (
        <footer className="mt-8 space-y-3">
          {khatamanId ? <FinishBox id={khatamanId} n={n} /> : <Notice>Ini bacaan bebas. Untuk menandai selesai, buka dari halaman khataman.</Notice>}
          <div className="grid grid-cols-2 gap-2">
            {n > 1 ? <Link className="btn btn-quiet" href={khatamanId ? `/k/${khatamanId}/juz/${n - 1}` : `/juz/${n - 1}`}>← Juz {n - 1}</Link> : <span />}
            {n < 30 ? <Link className="btn btn-quiet" href={khatamanId ? `/k/${khatamanId}/juz/${n + 1}` : `/juz/${n + 1}`}>Juz {n + 1} →</Link> : <span />}
          </div>
        </footer>
      )}
    </Page>
  );
}

function FinishBox({ id, n }: { id: string; n: number }) {
  const { view, state, offline, perform } = useKhataman(id);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [doneNow, setDoneNow] = useState(false);

  if (state === "loading") return <p className="hint">Memeriksa status juz…</p>;
  if (!view) return <Notice tone="warn">Status juz belum bisa dimuat. {offline ? "Tidak ada sambungan." : ""}</Notice>;
  const e = view.juz[String(n)];
  if (!e) return <Link className="btn btn-primary w-full" href={`/k/${id}`}>Juz ini belum Anda ambil. Kembali ke daftar juz</Link>;
  if (!e.mine && !view.isAdmin) return <Notice>Juz {n} diambil oleh {e.name}.</Notice>;
  if (e.state === "done" || doneNow)
    return (
      <div className="space-y-2">
        <Notice>Alhamdulillah, Juz {n} sudah ditandai selesai.</Notice>
        <Link className="btn btn-primary w-full" href={`/k/${id}`}>Kembali ke daftar juz</Link>
        <button className="btn btn-quiet w-full" disabled={busy} onClick={async () => { setBusy(true); const r = await perform({ aksi: "urungSelesai", juz: n }); setBusy(false); if (r.ok) setDoneNow(false); else setMsg(r.message); }}>Urungkan “selesai”</button>
        {msg && <Notice tone="error">{msg}</Notice>}
      </div>
    );
  return (
    <>
      <button className="btn btn-primary w-full" onClick={() => setConfirm(true)}>Tandai selesai</button>
      {confirm && (
        <Sheet title={`Selesai membaca Juz ${n}?`} onClose={() => setConfirm(false)}>
          <div className="space-y-3">
            {msg && <Notice tone="error">{msg}</Notice>}
            <button className="btn btn-primary w-full" disabled={busy} onClick={async () => {
              setBusy(true);
              const r = await perform({ aksi: e.mine ? "selesai" : "adminSelesai", juz: n });
              setBusy(false);
              if (r.ok) { setDoneNow(true); setConfirm(false); } else setMsg(r.message);
            }}>{busy ? "Menyimpan…" : "Ya, sudah selesai"}</button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirm(false)}>Belum</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
