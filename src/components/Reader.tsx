"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getName, setName as saveName, store } from "@/lib/client";
import { JUZ_COUNT, summarize } from "@/lib/core";
import { juzRingkas } from "@/lib/format";
import { IconBack, IconDone, IconNext, Notice, Page, Sheet, Toast, type ToastData } from "./ui";
import { useKhataman } from "./useKhataman";
import { JuzSheet, backHref, cleanName } from "./KhatamanView";
import { ReaderBar, ReadingSkeleton, SegmentView, SettingsSheet, useScrollProgress, type Segment } from "./ReaderChrome";
import { useReadingPrefs } from "./usePrefs";

type JuzData = { juz: number; segments: Segment[] };

export function Reader({ n, khatamanId }: { n: number; khatamanId?: string }) {
  const [data, setData] = useState<JuzData | null>(null);
  const [err, setErr] = useState(false);
  const prefs = useReadingPrefs();
  const [settings, setSettings] = useState(false);
  const [resume, setResume] = useState<string | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [back, setBack] = useState(khatamanId ? `/k/${khatamanId}` : "/juz");
  const posKey = `kk:pos:${n}`;
  const lastSeen = useRef<string | null>(null);
  const progress = useScrollProgress();

  useEffect(() => { if (khatamanId) setBack(backHref(khatamanId)); }, [khatamanId]);

  const load = useCallback(() => {
    setErr(false);
    setData(null);
    fetch(`/data/juz/${String(n).padStart(2, "0")}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setErr(true));
  }, [n]);
  useEffect(load, [load]);
  useEffect(() => {
    const saved = store.get(posKey);
    setResume(saved);
  }, [posKey]);

  // Simpan posisi terakhir dibaca (ayat yang paling dekat dengan atas layar) dan surah yang sedang tampil.
  useEffect(() => {
    if (!data) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-pos]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const pos = (e.target as HTMLElement).dataset.pos ?? null;
          lastSeen.current = pos;
          if (pos) setCurrent(Number(pos.split(":")[0]));
        }
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const save = () => lastSeen.current && store.set(posKey, lastSeen.current);
    const t = setInterval(save, 3000);
    window.addEventListener("pagehide", save);
    return () => { io.disconnect(); clearInterval(t); window.removeEventListener("pagehide", save); save(); };
  }, [data, prefs.size, prefs.latin, prefs.arti, posKey]);

  const segs = data?.segments ?? [];
  const resumeInfo = useMemo(() => {
    if (!resume || !data) return null;
    const [s, a] = resume.split(":").map(Number);
    const first = data.segments[0];
    if (!s || !a || (first && first.surah === s && first.ayat[0]?.n === a)) return null; // masih di awal
    const seg = data.segments.find((x) => x.surah === s);
    if (!seg) return null;
    return { label: `${seg.namaLatin} ayat ${a}`, pos: resume };
  }, [resume, data]);

  const goPos = (pos: string) => {
    const el = document.querySelector(`[data-pos="${pos}"]`);
    if (el) (el as HTMLElement).scrollIntoView({ block: "start" });
    setResume(null);
  };
  const goSurah = (s: number) => document.getElementById(`s-${s}`)?.scrollIntoView({ block: "start" });

  const curSeg = segs.find((s) => s.surah === current) ?? segs[0];
  const juzHref = (x: number) => (khatamanId ? `/k/${khatamanId}/juz/${x}` : `/juz/${x}`);

  return (
    <>
      <ReaderBar
        back={back}
        backLabel={khatamanId ? "Kembali ke daftar juz" : "Kembali ke daftar juz bacaan bebas"}
        title={`Juz ${n}`}
        sub={curSeg ? `${curSeg.namaLatin}${progress > 0.01 ? ` · ${Math.round(progress * 100)}%` : ""}` : juzRingkas(n)}
        onSettings={() => setSettings(true)}
        progress={data ? progress : undefined}
      />
      <Page wide className={khatamanId ? "pb-36" : ""}>
        <h1 className="sr-only">Bacaan Juz {n}</h1>
        <p className="hint">{juzRingkas(n)}</p>

        {resumeInfo && (
          <div className="card mt-3 p-4" style={{ borderColor: "var(--green)", borderWidth: 2 }}>
            <p className="hint">Terakhir Anda membaca sampai</p>
            <p className="font-serif text-lg font-semibold">{resumeInfo.label}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => goPos(resumeInfo.pos)}>Lanjutkan</button>
              <button className="btn btn-quiet btn-sm" onClick={() => { setResume(null); store.del(posKey); }}>Dari awal</button>
            </div>
          </div>
        )}

        {segs.length > 1 && (
          <nav aria-label="Surah di juz ini" className="-mx-4 mt-3 overflow-x-auto px-4">
            <ul className="flex gap-2 pb-1">
              {segs.map((s) => (
                <li key={s.surah} className="shrink-0">
                  <button className="btn btn-quiet btn-sm !min-h-11 whitespace-nowrap !px-3 text-sm" onClick={() => goSurah(s.surah)}>
                    {s.namaLatin} <span className="font-normal text-muted">{s.ayat[0]?.n}–{s.ayat[s.ayat.length - 1]?.n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {!data && !err && <><p role="status" className="sr-only">Memuat bacaan…</p><ReadingSkeleton /></>}
        {err && (
          <div className="card mt-4 p-5 text-center">
            <p className="font-bold">Bacaan tidak bisa dimuat. Periksa sinyal Anda.</p>
            <button className="btn btn-primary mt-3 w-full" onClick={load}>Coba lagi</button>
          </div>
        )}
        {segs.map((s) => <SegmentView key={s.surah} seg={s} size={prefs.size} latin={prefs.latin} arti={prefs.arti} />)}

        {data && (
          <footer className="mt-8 space-y-4">
            <p className="text-center font-serif text-lg font-semibold">Akhir Juz {n}</p>
            {khatamanId ? <EndBox back={back} /> : <Notice live={false}>Ini bacaan bebas. Untuk ikut khataman dan menandai selesai, buka link khataman dari keluarga.</Notice>}
            <div className="grid grid-cols-2 gap-2">
              {n > 1 ? <Link className="btn btn-quiet" href={juzHref(n - 1)}><IconBack size={18} /> Juz {n - 1}</Link> : <span />}
              {n < JUZ_COUNT ? <Link className="btn btn-quiet" href={juzHref(n + 1)}>Juz {n + 1} <IconNext size={18} /></Link> : <span />}
            </div>
          </footer>
        )}
      </Page>
      {khatamanId && <FinishBar id={khatamanId} n={n} back={back} />}
      {settings && <SettingsSheet prefs={prefs} sample={segs[0]?.ayat[0]?.ar} onClose={() => setSettings(false)} />}
    </>
  );
}

/** Ajakan di akhir bacaan: mengingatkan untuk menandai selesai. */
function EndBox({ back }: { back: string }) {
  return (
    <div className="text-center">
      <p className="hint">Jika Juz ini milik Anda dan sudah selesai dibaca, ketuk tombol di bawah layar.</p>
      <Link className="btn-link" href={back}>Kembali ke daftar juz</Link>
    </div>
  );
}

/** Bar bawah lengket di pembaca juz khataman: ambil / tandai selesai / status. */
function FinishBar({ id, n, back }: { id: string; n: number; back: string }) {
  const { view, perform } = useKhataman(id);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [doneSheet, setDoneSheet] = useState(false);
  // Nomor juz dikunci saat lembar dibuka, supaya tidak berganti setelah juz berhasil diambil.
  const [take, setTake] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastData>(null);
  const [name, setNameS] = useState("");
  useEffect(() => setNameS(getName()), []);

  if (!view) return null;
  const e = view.juz[String(n)];
  const open = view.meta.status === "open";
  const sum = summarize(view.juz);
  const firstEmpty = Array.from({ length: JUZ_COUNT }, (_, i) => i + 1).find((x) => !view.juz[String(x)]);

  let bar: React.ReactNode = null;
  if (!e && open) {
    bar = (
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 font-bold leading-snug">Juz {n} masih kosong</p>
        <button className="btn btn-primary shrink-0" onClick={() => setTake(n)}>Ambil juz ini</button>
      </div>
    );
  } else if (e?.mine && e.state === "reading") {
    bar = <button className="btn btn-primary btn-lg w-full" onClick={() => { setMsg(""); setAsk(true); }}><IconDone /> Tandai Juz {n} selesai</button>;
  } else if (e?.mine && e.state === "done") {
    bar = (
      <div className="flex items-center gap-3">
        <p className="flex min-w-0 flex-1 items-center gap-2 font-bold text-green"><IconDone /> Juz {n} sudah selesai</p>
        <Link className="btn btn-quiet btn-sm" href={back}>Daftar juz</Link>
      </div>
    );
  } else if (e && !e.mine) {
    bar = (
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-[.95rem]">{e.state === "done" ? "Sudah diselesaikan" : "Sedang dibaca"} oleh <strong>{e.name}</strong></p>
        <Link className="btn btn-quiet btn-sm" href={back}>Daftar juz</Link>
      </div>
    );
  }

  return (
    <>
      {bar && <div className="bottombar"><div className="mx-auto max-w-xl">{bar}</div></div>}

      {ask && e && (
        <Sheet title={`Selesai membaca Juz ${n}?`} onClose={() => setAsk(false)}>
          <div className="space-y-3">
            <p>Ketuk “Ya” jika seluruh Juz {n} sudah Anda baca. Keluarga akan langsung melihatnya.</p>
            {msg && <Notice tone="error">{msg}</Notice>}
            <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={async () => {
              setBusy(true);
              const r = await perform({ aksi: "selesai", juz: n });
              setBusy(false);
              if (r.ok) { setAsk(false); setDoneSheet(true); } else setMsg(r.message);
            }}>{busy ? "Menyimpan…" : "Ya, sudah selesai"}</button>
            <button className="btn btn-quiet w-full" onClick={() => setAsk(false)}>Belum, lanjut membaca</button>
          </div>
        </Sheet>
      )}

      {doneSheet && (
        <Sheet title="Alhamdulillah" onClose={() => setDoneSheet(false)}>
          <div className="space-y-3 text-center">
            <IconDone size={56} className="pop mx-auto text-green" />
            <p className="text-lg font-bold">Juz {n} sudah ditandai selesai. Jazakallahu khairan.</p>
            <p className="hint">{sum.done} dari 30 juz kini selesai.</p>
            <Link className="btn btn-primary btn-lg w-full" href={back}>Kembali ke daftar juz</Link>
            {firstEmpty && open && <button className="btn w-full" onClick={() => { setDoneSheet(false); setTake(firstEmpty); }}>Ambil juz lain (Juz {firstEmpty})</button>}
            <button className="btn-link text-[.95rem]" disabled={busy} onClick={async () => {
              setBusy(true);
              const r = await perform({ aksi: "urungSelesai", juz: n });
              setBusy(false);
              if (r.ok) { setDoneSheet(false); setToast({ text: `Juz ${n} kembali ke “sedang dibaca”.` }); }
            }}>Salah tekan? Urungkan</button>
          </div>
        </Sheet>
      )}

      {take !== null && (
        <JuzSheet
          id={id}
          n={take}
          view={view}
          name={name}
          isAdmin={false}
          inReaderOf={n}
          onName={(v) => { const c = cleanName(v); if (c) { saveName(c); setNameS(c); } return c; }}
          perform={perform}
          onClose={() => setTake(null)}
          onToast={setToast}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} raised={!!bar} />
    </>
  );
}
