"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { JUZ_COUNT, juzStatus, namaLengkap, pesanBagikan, rekap, summarize, isKhatam, type PublicView } from "@/lib/core";
import { getName, setName as saveName, storageWorks } from "@/lib/client";
import { IconAvailable, IconDone, IconReading, Notice, Page, Sheet, copyText } from "./ui";
import { useKhataman } from "./useKhataman";
import { AdminPanel } from "./AdminPanel";
import { DoaKhatam } from "./DoaKhatam";

type Toast = { text: string; undo?: () => Promise<void> } | null;

export function KhatamanView({ id, adminMode = false }: { id: string; adminMode?: boolean }) {
  const { view, state, offline, admin, refresh, perform } = useKhataman(id, adminMode);
  const [name, setNameState] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [sel, setSel] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [copied, setCopied] = useState("");
  const [warnStorage, setWarnStorage] = useState(false);

  useEffect(() => {
    const n = getName();
    setNameState(n);
    setNameInput(n);
    setWarnStorage(!storageWorks());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 12000);
    return () => clearTimeout(t);
  }, [toast]);

  const link = typeof window !== "undefined" ? `${window.location.origin}/k/${id}` : "";

  const saveNameNow = useCallback((n: string) => {
    const v = n.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!v) return "";
    saveName(v);
    setNameState(v);
    return v;
  }, []);

  if (state === "loading") return <Page><p role="status" className="py-16 text-center text-lg">Memuat daftar juz…</p></Page>;
  if (state === "notfound")
    return (
      <Page>
        <div className="card p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold">Halaman tidak ditemukan</h1>
          <p className="mt-2">Link ini mungkin kurang lengkap, atau khataman sudah diarsipkan. Coba minta link yang benar ke keluarga.</p>
          <Link className="btn btn-primary mt-4" href="/">Ke halaman awal</Link>
        </div>
      </Page>
    );
  if (!view)
    return (
      <Page>
        <div className="card p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold">{state === "offline" ? "Tidak ada sambungan internet" : "Gagal memuat"}</h1>
          <p className="mt-2">{state === "offline" ? "Periksa sinyal atau Wi-Fi, lalu coba lagi." : "Ada gangguan di server. Coba lagi sebentar lagi."}</p>
          <button className="btn btn-primary mt-4" onClick={() => refresh()}>Coba lagi</button>
        </div>
      </Page>
    );

  const m = view.meta;
  const sum = summarize(view.juz);
  const khatam = isKhatam(view.juz);
  const mine = Array.from({ length: JUZ_COUNT }, (_, i) => i + 1).filter((n) => view.juz[String(n)]?.mine);
  const isAdmin = view.isAdmin;

  const doCopy = async (what: "link" | "rekap") => {
    const text = what === "link" ? link : rekap(m, view.juz, link);
    setCopied((await copyText(text)) ? what : "gagal");
    setTimeout(() => setCopied(""), 3000);
  };

  return (
    <Page>
      {offline && <div className="mb-3"><Notice tone="warn">Tidak tersambung. Yang tampil mungkin bukan yang terbaru, dan perubahan belum bisa disimpan.</Notice></div>}
      {warnStorage && <div className="mb-3"><Notice tone="warn">HP ini tidak bisa mengingat nama Anda. Juz yang Anda ambil bisa hilang dari “Juz saya” jika halaman dimuat ulang; minta admin membantu.</Notice></div>}

      <p className="hint">Khataman Al-Qur&apos;an untuk</p>
      <h1 className="font-serif text-[1.7rem] font-semibold leading-tight">{namaLengkap(m)}</h1>
      <p className="hint mt-1">
        {m.wafat && <>Wafat: {fmtDate(m.wafat)}. </>}
        {m.target && <>Target selesai: {fmtDate(m.target)}. </>}
        {m.round > 1 && <>Putaran ke-{m.round}. </>}
        {m.status === "closed" && <strong>Khataman ditutup.</strong>}
      </p>
      {m.catatan && <p className="card mt-3 p-3">{m.catatan}</p>}

      <section aria-label="Ringkasan" className="mt-5">
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat n={sum.done} label="Selesai" tone="done" />
          <Stat n={sum.reading} label="Sedang dibaca" tone="reading" />
          <Stat n={sum.available} label="Tersedia" tone="avail" />
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={`${sum.done} dari 30 juz selesai`}>
          <div className="h-full bg-green" style={{ width: `${(sum.done / 30) * 100}%` }} />
        </div>
      </section>

      {khatam && <Khatam view={view} isAdmin={isAdmin} onNext={() => perform({ aksi: "putaranBaru" })} />}

      {!name && !khatam && (
        <form
          className="card mt-5 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveNameNow(nameInput);
          }}
        >
          <label htmlFor="nama" className="label">Siapa nama Anda?</label>
          <p className="hint mb-2">Cukup sekali. Nama ini tampil di juz yang Anda ambil.</p>
          <input id="nama" className="field" value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={40} autoComplete="given-name" />
          <button className="btn btn-primary mt-3 w-full" type="submit" disabled={!nameInput.trim()}>Simpan nama</button>
        </form>
      )}
      {name && !khatam && m.status === "open" && (
        <p className="mt-4 hint">
          Membaca sebagai <strong className="text-ink">{name}</strong>.{" "}
          <button className="underline" onClick={() => { saveName(""); setNameState(""); }}>Ganti nama</button>
        </p>
      )}

      {mine.length > 0 && (
        <section aria-labelledby="juzsaya" className="mt-6">
          <h2 id="juzsaya" className="font-serif text-xl font-semibold">Juz saya</h2>
          <ul className="mt-2 space-y-2">
            {mine.map((n) => {
              const e = view.juz[String(n)]!;
              return (
                <li key={n} className="card flex items-center justify-between gap-3 p-3">
                  <button className="flex flex-1 items-center gap-2 text-left min-h-12" onClick={() => setSel(n)}>
                    {e.state === "done" ? <IconDone className="text-green" /> : <IconReading className="text-gold" />}
                    <span><strong>Juz {n}</strong><br /><span className="hint">{e.state === "done" ? "Selesai" : "Sedang saya baca"}</span></span>
                  </button>
                  {e.state === "reading" && <Link className="btn btn-primary btn-sm" href={`/k/${id}/juz/${n}`}>Baca</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="semuajuz" className="mt-6">
        <h2 id="semuajuz" className="font-serif text-xl font-semibold">Semua juz</h2>
        <p className="hint mb-2">{khatam ? "Semua juz sudah selesai." : "Ketuk juz yang masih tersedia untuk mengambilnya."}</p>
        <ul className="grid grid-cols-2 gap-2">
          {Array.from({ length: JUZ_COUNT }, (_, i) => i + 1).map((n) => (
            <JuzCell key={n} n={n} view={view} onClick={() => setSel(n)} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="bagikan" className="mt-6">
        <h2 id="bagikan" className="font-serif text-xl font-semibold">Bagikan</h2>
        <div className="mt-2 grid gap-2">
          <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(pesanBagikan(m, link))}`}>Bagikan link ke WhatsApp</a>
          <button className="btn" onClick={() => doCopy("rekap")}>Salin rekap (✅ ⏳ ⬜)</button>
          <button className="btn btn-quiet" onClick={() => doCopy("link")}>Salin link</button>
        </div>
        <p role="status" className="hint mt-2 min-h-6">
          {copied === "gagal" ? "Tidak bisa menyalin. Tekan lama pada teks lalu salin." : copied ? "Sudah disalin." : ""}
        </p>
      </section>

      <nav aria-label="Bacaan lain" className="mt-4 grid gap-2">
        <Link className="btn btn-quiet" href="/yasin">Baca Surah Yasin</Link>
        <Link className="btn btn-quiet" href="/tahlil">Tahlil</Link>
        <Link className="btn btn-quiet" href="/doa">Doa untuk almarhum/almarhumah</Link>
      </nav>

      {isAdmin && admin && <AdminPanel id={id} view={view} perform={perform} />}
      {adminMode && !isAdmin && (
        <div className="mt-6"><Notice tone="warn">Link admin ini tidak lengkap atau salah, jadi Anda melihat halaman sebagai peserta biasa.</Notice></div>
      )}

      {sel !== null && (
        <JuzSheet
          id={id} n={sel} view={view} name={name} isAdmin={isAdmin}
          onName={saveNameNow} perform={perform} onClose={() => setSel(null)}
          onToast={(t) => setToast(t)}
        />
      )}

      {toast && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-bg shadow-lg" role="status" style={{ background: "var(--ink)", color: "var(--bg)" }}>
          <span>{toast.text}</span>
          <span className="flex gap-2">
            {toast.undo && (
              <button className="btn btn-sm" onClick={async () => { const u = toast.undo!; setToast(null); await u(); }}>Urungkan</button>
            )}
            <button className="btn btn-sm btn-quiet" aria-label="Tutup pesan" onClick={() => setToast(null)}>Tutup</button>
          </span>
        </div>
      )}
    </Page>
  );
}

function fmtDate(s: string) {
  const [y, mo, d] = s.split("-").map(Number);
  if (!y || !mo || !d) return s;
  return new Date(y, mo - 1, d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function Stat({ n, label, tone }: { n: number; label: string; tone: "done" | "reading" | "avail" }) {
  const c = tone === "done" ? "bg-green-soft text-green" : tone === "reading" ? "bg-gold-soft text-gold" : "bg-surface text-ink border border-line";
  const Icon = tone === "done" ? IconDone : tone === "reading" ? IconReading : IconAvailable;
  return (
    <div className={`rounded-2xl px-1 py-3 ${c}`}>
      <Icon className="mx-auto" />
      <div className="text-2xl font-bold leading-none mt-1">{n}</div>
      <div className="text-sm font-bold">{label}</div>
    </div>
  );
}

function JuzCell({ n, view, onClick }: { n: number; view: PublicView; onClick: () => void }) {
  const st = juzStatus(view.juz, n);
  const e = view.juz[String(n)];
  const tone = st === "done" ? "bg-green-soft border-green text-ink" : st === "reading" ? "bg-gold-soft border-gold text-ink" : "bg-surface border-line text-ink";
  const label = st === "done" ? "Selesai" : st === "reading" ? "Sedang dibaca" : "Tersedia";
  const Icon = st === "done" ? IconDone : st === "reading" ? IconReading : IconAvailable;
  const col = st === "done" ? "text-green" : st === "reading" ? "text-gold" : "text-muted";
  return (
    <li>
      <button
        onClick={onClick}
        aria-label={`Juz ${n}, ${label}${e ? `, ${e.name}${e.mine ? " (saya)" : ""}` : ""}`}
        className={`min-h-[84px] w-full rounded-2xl border-2 p-3 text-left ${tone} ${e?.mine ? "ring-2 ring-green" : ""}`}
      >
        <span className="flex items-center justify-between">
          <span className="font-serif text-xl font-semibold">Juz {n}</span>
          <Icon className={col} />
        </span>
        <span className={`block text-sm font-bold ${col}`}>{label}</span>
        {e && <span className="block truncate text-sm">{e.mine ? "Saya" : e.name}</span>}
      </button>
    </li>
  );
}

function Khatam({ view, isAdmin, onNext }: { view: PublicView; isAdmin: boolean; onNext: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  return (
    <section aria-labelledby="khatam" className="card mt-6 p-5 text-center" style={{ borderColor: "var(--gold)" }}>
      <h2 id="khatam" className="font-serif text-2xl font-semibold">Alhamdulillah, 30 juz telah selesai dibaca</h2>
      <p className="mt-2">Semoga menjadi amal jariyah dan cahaya bagi {namaLengkap(view.meta)}. Jazakumullahu khairan kepada semua yang telah membaca.</p>
      <DoaKhatam gender={view.meta.gender} />
      {isAdmin && (
        <button className="btn btn-primary mt-4" disabled={busy} onClick={async () => { setBusy(true); await onNext(); setBusy(false); }}>
          {busy ? "Menyimpan…" : "Buka putaran berikutnya"}
        </button>
      )}
      {!isAdmin && <p className="hint mt-3">Jika ingin khataman lagi, minta admin membuka putaran berikutnya.</p>}
    </section>
  );
}

type PerformFn = (b: Record<string, unknown>) => Promise<import("@/lib/client").ApiResult>;

function JuzSheet({
  id, n, view, name, isAdmin, onName, perform, onClose, onToast,
}: {
  id: string; n: number; view: PublicView; name: string; isAdmin: boolean;
  onName: (n: string) => string; perform: PerformFn; onClose: () => void; onToast: (t: Toast) => void;
}) {
  const e = view.juz[String(n)];
  const st = juzStatus(view.juz, n);
  const [nameInput, setNameInput] = useState(name);
  const [confirm, setConfirm] = useState<null | "selesai" | "batal">(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [proxy, setProxy] = useState("");
  const closed = view.meta.status !== "open";

  const run = async (body: Record<string, unknown>, ok: Toast | null, closeAfter = true) => {
    setBusy(true);
    setMsg("");
    const r = await perform({ juz: n, ...body });
    setBusy(false);
    if (r.ok) {
      if (ok) onToast(ok);
      if (closeAfter) onClose();
    } else setMsg(r.message);
    return r.ok;
  };

  const ambil = async () => {
    const v = onName(nameInput);
    if (!v) return setMsg("Isi nama Anda dulu.");
    await run({ aksi: "ambil", nama: v }, null, false);
  };

  return (
    <Sheet title={`Juz ${n}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="flex items-center gap-2 font-bold">
          {st === "done" ? <IconDone className="text-green" /> : st === "reading" ? <IconReading className="text-gold" /> : <IconAvailable className="text-muted" />}
          {st === "available" && "Tersedia. Belum ada yang membaca."}
          {st === "reading" && (e?.mine ? "Anda sedang membaca juz ini." : `Sedang dibaca oleh ${e?.name}.`)}
          {st === "done" && (e?.mine ? "Anda sudah selesai membaca juz ini." : `Sudah selesai dibaca oleh ${e?.name}.`)}
        </p>

        {msg && <Notice tone="error">{msg}</Notice>}

        {confirm === "selesai" && (
          <>
            <p className="font-bold">Yakin sudah selesai membaca Juz {n}?</p>
            <button className="btn btn-primary w-full" disabled={busy} onClick={() => run({ aksi: isAdmin && !e?.mine ? "adminSelesai" : "selesai" }, { text: `Juz ${n} ditandai selesai. Jazakallahu khairan.`, undo: async () => { await perform({ aksi: "urungSelesai", juz: n }); } })}>
              {busy ? "Menyimpan…" : "Ya, sudah selesai"}
            </button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirm(null)}>Belum</button>
          </>
        )}
        {confirm === "batal" && (
          <>
            <p className="font-bold">Yakin batal membaca Juz {n}? Juz ini akan tersedia lagi untuk orang lain.</p>
            <button className="btn btn-danger w-full" disabled={busy} onClick={() => run({ aksi: e?.mine ? "batal" : "adminLepas" }, { text: `Juz ${n} dilepas.`, undo: async () => { await perform({ aksi: "ambil", juz: n, nama: e?.name ?? name }); } })}>
              {busy ? "Menyimpan…" : "Ya, batalkan"}
            </button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirm(null)}>Tidak jadi</button>
          </>
        )}

        {!confirm && (
          <>
            {st === "available" && !closed && (
              <>
                {!name && (
                  <div>
                    <label htmlFor="n2" className="label">Nama Anda</label>
                    <input id="n2" className="field" value={nameInput} onChange={(x) => setNameInput(x.target.value)} maxLength={40} autoComplete="given-name" />
                  </div>
                )}
                <button className="btn btn-primary w-full" disabled={busy || (!name && !nameInput.trim())} onClick={ambil}>
                  {busy ? "Menyimpan…" : "Ambil juz ini"}
                </button>
              </>
            )}
            {st === "available" && closed && <Notice tone="warn">Khataman ini sudah ditutup.</Notice>}

            {st !== "available" && (
              <Link className="btn btn-primary w-full" href={`/k/${id}/juz/${n}`}>Baca Juz {n}</Link>
            )}
            {st === "available" && (
              <Link className="btn w-full" href={`/k/${id}/juz/${n}`}>Hanya lihat bacaan Juz {n}</Link>
            )}

            {e?.mine && e.state === "reading" && (
              <>
                <button className="btn w-full" disabled={busy} onClick={() => setConfirm("selesai")}>Tandai selesai</button>
                <button className="btn btn-danger w-full" disabled={busy} onClick={() => setConfirm("batal")}>Batalkan juz ini</button>
              </>
            )}
            {e?.mine && e.state === "done" && (
              <button className="btn btn-quiet w-full" disabled={busy} onClick={() => run({ aksi: "urungSelesai" }, null, false)}>Urungkan “selesai”</button>
            )}

            {isAdmin && (
              <details className="rounded-xl border-2 border-dashed border-line p-3">
                <summary className="min-h-12 cursor-pointer py-2 font-bold">Bantuan admin</summary>
                <div className="space-y-2 pt-2">
                {st === "available" && (
                  <>
                    <label htmlFor="px" className="label">Atas nama</label>
                    <input id="px" className="field" value={proxy} onChange={(x) => setProxy(x.target.value)} maxLength={40} placeholder="Nama pembaca" />
                    <button className="btn w-full" disabled={busy || !proxy.trim()} onClick={() => run({ aksi: "adminAmbil", nama: proxy, selesai: false }, { text: `Juz ${n} dicatat sedang dibaca ${proxy}.` })}>Catat sedang dibaca</button>
                    <button className="btn w-full" disabled={busy || !proxy.trim()} onClick={() => run({ aksi: "adminAmbil", nama: proxy, selesai: true }, { text: `Juz ${n} dicatat selesai oleh ${proxy}.` })}>Catat sudah selesai</button>
                  </>
                )}
                {st === "reading" && !e?.mine && (
                  <button className="btn w-full" disabled={busy} onClick={() => setConfirm("selesai")}>Tandai selesai atas nama {e?.name}</button>
                )}
                {st === "done" && !e?.mine && (
                  <button className="btn btn-quiet w-full" disabled={busy} onClick={() => run({ aksi: "urungSelesai" }, null, false)}>Kembalikan ke “sedang dibaca”</button>
                )}
                {st !== "available" && !e?.mine && (
                  <button className="btn btn-danger w-full" disabled={busy} onClick={() => setConfirm("batal")}>Lepas juz ini</button>
                )}
                </div>
              </details>
            )}
            <button className="btn btn-quiet w-full" onClick={onClose}>Tutup</button>
          </>
        )}
      </div>
    </Sheet>
  );
}
