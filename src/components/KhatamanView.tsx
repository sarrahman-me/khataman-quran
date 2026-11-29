"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { JUZ_COUNT, gelar, juzStatus, namaDanBin, namaLengkap, rapikanNama, pesanBagikan, rekap, summarize, isKhatam, type PublicView } from "@/lib/core";
import { forget, getName, setName as saveName, storageWorks, store } from "@/lib/client";
import type { ApiResult } from "@/lib/client";
import { fmtDate, juzRingkas, relTime, targetText } from "@/lib/format";
import {
  IconAvailable, IconChat, IconCopy, IconDone, IconReading, IconShare, IconShield, IconUser,
  Notice, Page, Sheet, Skeleton, Toast, copyText, shareText, type ToastData,
} from "./ui";
import { useKhataman } from "./useKhataman";
import { AdminPanel } from "./AdminPanel";
import { DoaKhatam } from "./DoaKhatam";
import { ReadingLinks } from "./ReadingLinks";

export type PerformFn = (b: Record<string, unknown>) => Promise<ApiResult>;
const ALL = Array.from({ length: JUZ_COUNT }, (_, i) => i + 1);

export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function cleanName(n: string) {
  return rapikanNama(n.replace(/\s+/g, " ").trim().slice(0, 40));
}

export function KhatamanView({ id, adminMode = false }: { id: string; adminMode?: boolean }) {
  const { view, state, offline, updatedAt, admin, refresh, perform } = useKhataman(id, adminMode);
  const [name, setNameState] = useState("");
  const [sel, setSel] = useState<number | null>(null);
  const [editName, setEditName] = useState(false);
  const [toast, setToast] = useState<ToastData>(null);
  const [warnStorage, setWarnStorage] = useState(false);
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const now = useNow();

  useEffect(() => {
    setNameState(getName());
    setWarnStorage(!storageWorks());
  }, []);

  // Pembaca juz memakai tanda ini untuk kembali ke halaman admin, bukan halaman peserta.
  useEffect(() => {
    if (view?.isAdmin && admin) {
      try { sessionStorage.setItem(`kk:adminview:${id}`, "1"); } catch { /* abaikan */ }
    }
  }, [view?.isAdmin, admin, id]);

  useEffect(() => {
    if (view?.meta.status === "archived") forget(id);
  }, [view?.meta.status, id]);

  const link = typeof window !== "undefined" ? `${window.location.origin}/k/${id}` : "";

  const saveNameNow = useCallback((n: string) => {
    const v = cleanName(n);
    if (!v) return "";
    saveName(v);
    setNameState(v);
    return v;
  }, []);

  if (state === "loading") return <LoadingView />;
  if (state === "notfound") return <Gone title="Khataman tidak ditemukan" text="Link ini mungkin kurang lengkap, atau khataman sudah diarsipkan. Coba minta link yang benar ke keluarga." />;
  if (!view)
    return (
      <Page>
        <div className="card mt-6 p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold">{state === "offline" ? "Tidak ada sambungan internet" : "Gagal memuat"}</h1>
          <p className="mt-2">{state === "offline" ? "Periksa sinyal atau Wi-Fi, lalu coba lagi." : "Ada gangguan di server. Coba lagi sebentar lagi."}</p>
          <button className="btn btn-primary mt-4 w-full" onClick={() => refresh()}>Coba lagi</button>
        </div>
      </Page>
    );

  const m = view.meta;
  if (m.status === "archived") {
    return <Gone title="Khataman sudah diarsipkan" text="Khataman ini sudah ditutup permanen oleh admin. Jazakumullahu khairan untuk semua yang sudah membaca." />;
  }

  const sum = summarize(view.juz);
  const khatam = isKhatam(view.juz);
  const open = m.status === "open";
  const mine = ALL.filter((n) => view.juz[String(n)]?.mine);
  const mineReading = mine.filter((n) => view.juz[String(n)]!.state === "reading");
  const mineDone = mine.filter((n) => view.juz[String(n)]!.state === "done");
  const firstEmpty = ALL.find((n) => !view.juz[String(n)]);
  const isAdmin = view.isAdmin;
  const g = gelar(m.gender);

  const copy = async (what: "link" | "rekap") => {
    const ok = await copyText(what === "link" ? link : rekap(m, view.juz, link));
    setToast({ text: ok ? (what === "link" ? "Link sudah disalin." : "Rekap sudah disalin. Tempel di grup WhatsApp.") : "Tidak bisa menyalin. Coba tekan lama pada teks." });
  };

  return (
    <Page>
      {offline && <div className="mb-3"><Notice tone="warn">Tidak tersambung ke internet. Yang tampil mungkin bukan yang terbaru, dan perubahan belum bisa disimpan.</Notice></div>}
      {warnStorage && <div className="mb-3"><Notice tone="warn">HP ini tidak bisa mengingat nama Anda (mungkin mode penyamaran). Juz yang Anda ambil bisa tidak dikenali lagi setelah halaman ditutup.</Notice></div>}

      {isAdmin && admin && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1.5 text-sm font-bold text-gold">
            <IconShield size={16} /> Mode admin
          </span>
          <a href="#admin" className="btn-link inline-flex !min-h-11 items-center text-sm">Pengaturan admin ↓</a>
        </div>
      )}
      {adminMode && view && !isAdmin && (
        <div className="mb-3"><Notice tone="warn">Link admin ini tidak lengkap atau salah, jadi Anda melihat halaman sebagai peserta biasa.</Notice></div>
      )}

      {/* Kepala halaman */}
      <header>
        <p className="hint">Khataman Al-Qur&apos;an untuk {g.almarhum}</p>
        <h1 className="font-serif text-[1.75rem] font-semibold leading-tight" aria-label={namaLengkap(m)}>{namaDanBin(m)}</h1>
        <ul className="hint mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
          {m.wafat && <li>Wafat {fmtDate(m.wafat)}</li>}
          {m.target && !khatam && <li>Target {targetText(m.target)}</li>}
          {m.round > 1 && <li>Putaran ke-{m.round}</li>}
        </ul>
      </header>

      <Progress sum={sum} updatedAt={updatedAt} now={now} />

      {/* Ajakan utama sesuai keadaan */}
      <div className="mt-4 space-y-3">
        {khatam && <Khatam view={view} isAdmin={isAdmin} onNext={() => perform({ aksi: "putaranBaru" })} />}
        {!open && !khatam && <Notice tone="warn" live={false}>Khataman ini sedang ditutup oleh admin. Juz tidak bisa diambil untuk sementara.</Notice>}

        {mineReading.length > 0 && (
          <section aria-labelledby="juzsaya" className="card p-4" style={{ borderColor: "var(--gold)", borderWidth: 2 }}>
            <h2 id="juzsaya" className="eyebrow">Juz yang sedang Anda baca</h2>
            <ul className="mt-2 divide-y divide-line">
              {mineReading.map((n) => (
                <li key={n} className="py-3 first:pt-1 last:pb-0">
                  <p className="font-serif text-xl font-semibold">Juz {n}</p>
                  <p className="hint">{juzRingkas(n)}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <Link className="btn btn-primary" href={`/k/${id}/juz/${n}`}>Lanjut baca Juz {n}</Link>
                    <button className="btn" onClick={() => setSel(n)}><IconDone /> Tandai selesai</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {mineReading.length === 0 && mineDone.length > 0 && !khatam && (
          <section className="card p-4" style={{ borderColor: "var(--green)", borderWidth: 2 }}>
            <p className="flex items-center gap-2 font-bold text-green"><IconDone /> Jazakallahu khairan</p>
            <p className="mt-1">Anda sudah menyelesaikan {listJuz(mineDone)}.</p>
            {open && firstEmpty && (
              <button className="btn mt-3 w-full" onClick={() => setSel(firstEmpty)}>Ingin membaca lagi? Ambil Juz {firstEmpty}</button>
            )}
          </section>
        )}

        {mine.length === 0 && open && !khatam && firstEmpty && (
          <section aria-labelledby="ikut" className="card p-4" style={{ borderColor: "var(--green)", borderWidth: 2 }}>
            <h2 id="ikut" className="font-serif text-xl font-semibold">Ikut membaca</h2>
            <p className="mt-1">{sum.available === JUZ_COUNT ? "Belum ada yang mengambil juz. Jadilah yang pertama." : <>Masih ada <strong>{sum.available} juz</strong> yang belum diambil. Ambil satu, baca, lalu tandai selesai.</>}</p>
            <button className="btn btn-primary btn-lg mt-3 w-full" onClick={() => setSel(firstEmpty)}>
              Ambil Juz {firstEmpty}
            </button>
            <p className="hint mt-2 text-center">Isi: {juzRingkas(firstEmpty)}</p>
            <p className="text-center"><a href="#semuajuz" className="btn-link text-[.95rem]">atau pilih juz lain di daftar ↓</a></p>
          </section>
        )}

        {open && !khatam && !firstEmpty && mineReading.length === 0 && (
          <Notice live={false}>Semua juz sudah ada yang membaca. Semoga segera khatam.</Notice>
        )}

        {name && (
          <p className="hint flex flex-wrap items-center gap-x-2">
            <IconUser className="inline" /> Nama Anda: <strong className="text-ink">{name}</strong>
            <button className="btn-link" aria-label="Ganti nama" onClick={() => setEditName(true)}>Ganti</button>
          </p>
        )}
      </div>

      {/* Daftar juz */}
      <section aria-labelledby="semuajuz" className="mt-7">
        <h2 id="semuajuz" className="font-serif text-xl font-semibold">Daftar 30 juz</h2>
        <Legend />
        {!khatam && sum.available > 0 && sum.available < JUZ_COUNT && (
          <div role="group" aria-label="Tampilkan" className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                aria-pressed={onlyEmpty === v}
                onClick={() => setOnlyEmpty(v)}
                className={`min-h-11 rounded-xl px-2 text-[.95rem] font-bold ${onlyEmpty === v ? "bg-green text-green-ink" : "text-ink"}`}
              >
                {v ? `Yang kosong (${sum.available})` : "Semua juz"}
              </button>
            ))}
          </div>
        )}
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {ALL.filter((n) => !onlyEmpty || !view.juz[String(n)]).map((n) => (
            <JuzTile key={n} n={n} view={view} onClick={() => setSel(n)} />
          ))}
        </ul>
        <p className="hint mt-2">Ketuk nomor juz untuk melihat siapa yang membaca{open ? " atau untuk mengambilnya" : ""}.</p>
      </section>

      {/* Bagikan */}
      <section aria-labelledby="bagikan" className="mt-8">
        <h2 id="bagikan" className="font-serif text-xl font-semibold">Ajak keluarga ikut membaca</h2>
        <div className="mt-3 grid gap-2">
          <button className="btn" onClick={async () => { const r = await shareText(pesanBagikan(m, link)); if (r === "shared") setToast({ text: "Terima kasih sudah membagikan." }); }}>
            <IconShare /> Bagikan link khataman
          </button>
          <button className="btn btn-quiet" onClick={() => copy("rekap")}>
            <IconChat /> Salin rekap untuk grup
          </button>
          <button className="btn btn-quiet" onClick={() => copy("link")}>
            <IconCopy /> Salin link saja
          </button>
        </div>
        <p className="hint mt-2">Rekap berisi daftar ✅ selesai, ⏳ sedang dibaca, ⬜ kosong, siap ditempel di grup.</p>
      </section>

      <section aria-labelledby="lain" className="mt-8">
        <h2 id="lain" className="font-serif text-xl font-semibold">Bacaan lain untuk {g.almarhum}</h2>
        <ReadingLinks khatamanId={id} gender={m.gender} />
      </section>

      {isAdmin && admin && <AdminPanel id={id} view={view} perform={perform} onToast={setToast} />}

      {sel !== null && (
        <JuzSheet
          key={sel}
          id={id} n={sel} view={view} name={name} isAdmin={isAdmin}
          onName={saveNameNow} perform={perform} onClose={() => setSel(null)}
          onToast={setToast}
        />
      )}
      {editName && <NameSheet name={name} onSave={(v) => { saveNameNow(v); setEditName(false); setToast({ text: "Nama disimpan." }); }} onClose={() => setEditName(false)} />}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </Page>
  );
}

function listJuz(ns: number[]) {
  const s = ns.map((n) => `Juz ${n}`);
  return s.length <= 1 ? s.join("") : `${s.slice(0, -1).join(", ")} dan ${s[s.length - 1]}`;
}

function LoadingView() {
  return (
    <Page>
      <p role="status" className="sr-only">Memuat daftar juz…</p>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-2 h-9 w-4/5" />
      <Skeleton className="mt-5 h-24 w-full" />
      <Skeleton className="mt-4 h-40 w-full" />
      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-[76px]" />)}
      </div>
    </Page>
  );
}

function Gone({ title, text }: { title: string; text: string }) {
  return (
    <Page>
      <div className="card mt-6 p-6 text-center">
        <h1 className="font-serif text-2xl font-semibold">{title}</h1>
        <p className="mt-2">{text}</p>
        <Link className="btn btn-primary mt-5 w-full" href="/">Ke halaman awal</Link>
      </div>
    </Page>
  );
}

function Progress({ sum, updatedAt, now }: { sum: { done: number; reading: number; available: number }; updatedAt: number; now: number }) {
  const pct = (x: number) => `${(x / JUZ_COUNT) * 100}%`;
  return (
    <section aria-label="Perkembangan" className="card mt-4 p-4">
      <p className="flex items-baseline gap-2">
        <span className="font-serif text-4xl font-semibold leading-none text-green">{sum.done}</span>
        <span className="font-bold">dari 30 juz selesai</span>
      </p>
      <div className="mt-3 flex h-3.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`${sum.done} selesai, ${sum.reading} sedang dibaca, ${sum.available} kosong`}>
        <div className="h-full bg-green transition-[width] duration-500" style={{ width: pct(sum.done) }} />
        <div className="h-full transition-[width] duration-500" style={{ width: pct(sum.reading), background: "var(--gold)", opacity: 0.7 }} />
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[.95rem]">
        <li className="flex items-center gap-1.5"><IconReading size={18} className="text-gold" /> {sum.reading} sedang dibaca</li>
        <li className="flex items-center gap-1.5"><IconAvailable size={18} className="text-muted" /> {sum.available} kosong</li>
      </ul>
      {updatedAt > 0 && (
        <p className="hint mt-2 flex items-center gap-1.5 text-[.8rem]">
          <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-green" /> Diperbarui otomatis · {relTime(updatedAt, now)}
        </p>
      )}
    </section>
  );
}

function Legend() {
  return (
    <ul className="hint mt-2 flex flex-wrap gap-x-4 gap-y-1" aria-label="Keterangan warna">
      <li className="flex items-center gap-1"><IconAvailable size={18} /> Kosong</li>
      <li className="flex items-center gap-1"><IconReading size={18} className="text-gold" /> Sedang dibaca</li>
      <li className="flex items-center gap-1"><IconDone size={18} className="text-green" /> Selesai</li>
      <li className="flex items-center gap-1.5"><span aria-hidden className="mx-0.5 inline-block h-3.5 w-3.5 rounded-[5px]" style={{ boxShadow: "0 0 0 2.5px var(--green)" }} /> Juz Anda</li>
    </ul>
  );
}

const ST_LABEL = { available: "Kosong", reading: "Sedang dibaca", done: "Selesai" } as const;

function JuzTile({ n, view, onClick }: { n: number; view: PublicView; onClick: () => void }) {
  const st = juzStatus(view.juz, n);
  const e = view.juz[String(n)];
  const Icon = st === "done" ? IconDone : st === "reading" ? IconReading : IconAvailable;
  const col = st === "done" ? "text-green" : st === "reading" ? "text-gold" : "text-muted";
  return (
    <li>
      <button
        onClick={onClick}
        className="tile"
        data-st={st}
        data-mine={e?.mine ? "true" : undefined}
        aria-label={`Juz ${n}, ${ST_LABEL[st]}${e ? `, ${e.mine ? "juz Anda" : e.name}` : ""}`}
      >
        <span className="flex items-start justify-between">
          <span>
            <span className="block text-[.65rem] font-bold uppercase tracking-wider text-muted">Juz</span>
            <span className="block font-serif text-[1.6rem] font-semibold leading-none">{n}</span>
          </span>
          <Icon size={20} className={col} />
        </span>
        <span className={`mt-1 block truncate text-[.8rem] font-bold ${e ? "text-ink" : "text-muted"}`}>
          {e ? (e.mine ? "Anda" : e.name) : "Kosong"}
        </span>
      </button>
    </li>
  );
}

function Khatam({ view, isAdmin, onNext }: { view: PublicView; isAdmin: boolean; onNext: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  return (
    <section aria-labelledby="khatam" className="pop card p-5 text-center" style={{ borderColor: "var(--gold)", borderWidth: 2 }}>
      <IconDone size={44} className="mx-auto text-green" />
      <h2 id="khatam" className="mt-2 font-serif text-2xl font-semibold">Alhamdulillah, khatam 30 juz</h2>
      <p className="mt-2">Semoga menjadi amal jariyah dan cahaya bagi {namaLengkap(view.meta)}. Jazakumullahu khairan kepada semua yang telah membaca.</p>
      <DoaKhatam gender={view.meta.gender} />
      {isAdmin && !ask && (
        <button className="btn btn-primary mt-4 w-full" onClick={() => setAsk(true)}>Mulai putaran berikutnya</button>
      )}
      {isAdmin && ask && (
        <div className="mt-4 space-y-2 text-left">
          <p className="font-bold">Mulai putaran ke-{view.meta.round + 1}? Daftar juz akan kosong lagi dan semua orang bisa mengambil juz baru. Catatan putaran ini tetap tersimpan.</p>
          <button className="btn btn-primary w-full" disabled={busy} onClick={async () => { setBusy(true); await onNext(); setBusy(false); setAsk(false); }}>
            {busy ? "Menyimpan…" : "Ya, mulai putaran baru"}
          </button>
          <button className="btn btn-quiet w-full" onClick={() => setAsk(false)}>Tidak jadi</button>
        </div>
      )}
      {!isAdmin && <p className="hint mt-3">Jika keluarga ingin khataman lagi, admin bisa memulai putaran berikutnya.</p>}
    </section>
  );
}

function NameSheet({ name, onSave, onClose }: { name: string; onSave: (v: string) => void; onClose: () => void }) {
  const [v, setV] = useState(name);
  return (
    <Sheet title="Ganti nama" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (cleanName(v)) onSave(v); }}>
        <label htmlFor="nm" className="label">Nama Anda</label>
        <input id="nm" className="field" value={v} onChange={(e) => setV(e.target.value)} maxLength={40} autoComplete="name" autoFocus />
        <p className="hint">Nama baru dipakai untuk juz yang Anda ambil berikutnya. Juz yang sudah diambil tetap memakai nama lama.</p>
        <button className="btn btn-primary w-full" disabled={!cleanName(v)}>Simpan nama</button>
      </form>
    </Sheet>
  );
}

export function JuzSheet({
  id, n, view, name, isAdmin, onName, perform, onClose, onToast, inReaderOf,
}: {
  id: string; n: number; view: PublicView; name: string; isAdmin: boolean; inReaderOf?: number;
  onName: (n: string) => string; perform: PerformFn; onClose: () => void; onToast: (t: ToastData) => void;
}) {
  const e = view.juz[String(n)];
  const st = juzStatus(view.juz, n);
  const [nameInput, setNameInput] = useState(name);
  const [editName, setEditName] = useState(!name);
  const [confirm, setConfirm] = useState<null | "selesai" | "batal">(null);
  const [justTaken, setJustTaken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [proxy, setProxy] = useState("");
  const closed = view.meta.status !== "open";
  const readHref = `/k/${id}/juz/${n}`;

  const run = async (body: Record<string, unknown>, ok: ToastData, closeAfter = true) => {
    setBusy(true);
    setMsg("");
    const r = await perform({ juz: n, ...body });
    setBusy(false);
    if (r.ok) {
      if (ok) onToast(ok);
      if (closeAfter) onClose();
    } else {
      setMsg(r.message);
      setConfirm(null);
    }
    return r.ok;
  };

  const ambil = async () => {
    const v = onName(nameInput);
    if (!v) return setMsg("Isi nama Anda dulu, supaya keluarga tahu siapa yang membaca.");
    if (await run({ aksi: "ambil", nama: v }, null, false)) setJustTaken(true);
  };

  const sub = juzRingkas(n);

  // Setelah berhasil mengambil: satu langkah jelas berikutnya.
  if (justTaken && e?.mine) {
    return (
      <Sheet title={`Juz ${n} untuk Anda`} onClose={onClose}>
        <div className="space-y-3 text-center">
          <IconDone size={52} className="pop mx-auto text-green" />
          <p className="text-lg font-bold">Bismillah. Juz {n} sudah tercatat atas nama {e.name}.</p>
          <p className="hint">{sub}</p>
          <p>Silakan mulai membaca. Setelah selesai, ketuk tombol <strong>Tandai selesai</strong> di bagian bawah layar bacaan.</p>
          {inReaderOf === n ? (
            <button className="btn btn-primary btn-lg w-full" onClick={() => { onClose(); window.scrollTo({ top: 0 }); }}>Mulai baca sekarang</button>
          ) : (
            <Link className="btn btn-primary btn-lg w-full" href={readHref}>Mulai baca sekarang</Link>
          )}
          <button className="btn btn-quiet w-full" onClick={onClose}>Nanti saja</button>
          <button className="btn-link text-[.95rem]" disabled={busy} onClick={() => run({ aksi: "batal" }, { text: `Juz ${n} dilepaskan.` })}>Salah pilih? Lepaskan juz ini</button>
          {msg && <Notice tone="error">{msg}</Notice>}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={`Juz ${n}`} onClose={onClose}>
      <div className="space-y-3">
        {sub && <p className="hint -mt-2">{sub}</p>}
        <StatusLine st={st} e={e} />

        {msg && <Notice tone="error">{msg}</Notice>}

        {confirm === "selesai" && (
          <div className="space-y-2 rounded-xl bg-green-soft p-3">
            <p className="font-bold">{e?.mine ? `Sudah selesai membaca seluruh Juz ${n}?` : `Tandai Juz ${n} selesai atas nama ${e?.name}?`}</p>
            <button className="btn btn-primary w-full" disabled={busy} onClick={() => run({ aksi: isAdmin && !e?.mine ? "adminSelesai" : "selesai" }, { text: `Alhamdulillah, Juz ${n} selesai. Jazakallahu khairan.`, undo: () => perform({ aksi: "urungSelesai", juz: n }) })}>
              {busy ? "Menyimpan…" : "Ya, sudah selesai"}
            </button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirm(null)}>Belum</button>
          </div>
        )}
        {confirm === "batal" && (
          <div className="space-y-2 rounded-xl bg-danger-soft p-3">
            <p className="font-bold">{e?.mine ? `Tidak jadi membaca Juz ${n}?` : `Lepaskan Juz ${n} dari ${e?.name}?`} Juz ini akan kosong lagi dan bisa diambil orang lain.</p>
            <button className="btn btn-danger w-full" disabled={busy} onClick={() => {
              const prevName = e?.name ?? name;
              const wasMine = !!e?.mine;
              run({ aksi: wasMine ? "batal" : "adminLepas" }, {
                text: `Juz ${n} dilepaskan.`,
                undo: () => perform(wasMine ? { aksi: "ambil", juz: n, nama: prevName } : { aksi: "adminAmbil", juz: n, nama: prevName, selesai: e?.state === "done" }),
              });
            }}>
              {busy ? "Menyimpan…" : "Ya, lepaskan"}
            </button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirm(null)}>Tidak jadi</button>
          </div>
        )}

        {!confirm && (
          <>
            {st === "available" && !closed && (
              <>
                {editName ? (
                  <div>
                    <label htmlFor="n2" className="label">Nama Anda</label>
                    <input
                      id="n2" className="field" value={nameInput} onChange={(x) => setNameInput(x.target.value)}
                      onKeyDown={(x) => { if (x.key === "Enter") { x.preventDefault(); ambil(); } }}
                      maxLength={40} autoComplete="name" autoFocus={!name} placeholder="Contoh: Budi (anak)"
                    />
                    <p className="hint mt-1">Supaya keluarga tahu siapa yang membaca. Cukup sekali, HP ini akan mengingatnya.</p>
                  </div>
                ) : (
                  <p className="hint">Atas nama <strong className="text-ink">{name}</strong> · <button className="btn-link !min-h-0 !p-0" onClick={() => setEditName(true)}>ubah</button></p>
                )}
                <button className="btn btn-primary btn-lg w-full" disabled={busy || !cleanName(nameInput)} onClick={ambil}>
                  {busy ? "Menyimpan…" : `Ambil Juz ${n}`}
                </button>
                <Link className="btn btn-quiet w-full" href={readHref}>Lihat bacaannya dulu</Link>
              </>
            )}
            {st === "available" && closed && (
              <>
                <Notice tone="warn" live={false}>Khataman sedang ditutup, juz tidak bisa diambil.</Notice>
                <Link className="btn btn-quiet w-full" href={readHref}>Lihat bacaan Juz {n}</Link>
              </>
            )}

            {e?.mine && e.state === "reading" && (
              <>
                <Link className="btn btn-primary btn-lg w-full" href={readHref}>Baca Juz {n}</Link>
                <button className="btn w-full" disabled={busy} onClick={() => setConfirm("selesai")}><IconDone /> Tandai selesai</button>
              </>
            )}
            {e?.mine && e.state === "done" && (
              <Link className="btn w-full" href={readHref}>Buka bacaan Juz {n}</Link>
            )}
            {e && !e.mine && (
              <Link className="btn btn-quiet w-full" href={readHref}>Lihat bacaan Juz {n}</Link>
            )}

            {isAdmin && (
              <details className="rounded-xl border-2 border-dashed border-gold p-3">
                <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-bold text-gold"><IconShield /> Bantuan admin</summary>
                <div className="space-y-2 pt-2">
                  {st === "available" && (
                    <>
                      <p className="hint">Untuk mencatat juz keluarga yang tidak memakai HP, atau yang sudah dicatat di grup WhatsApp.</p>
                      <label htmlFor="px" className="label">Atas nama</label>
                      <input id="px" className="field" value={proxy} onChange={(x) => setProxy(x.target.value)} maxLength={40} placeholder="Nama pembaca" />
                      <button className="btn w-full" disabled={busy || !cleanName(proxy)} onClick={() => run({ aksi: "adminAmbil", nama: proxy, selesai: false }, { text: `Juz ${n} dicatat sedang dibaca ${cleanName(proxy)}.` })}>Catat sedang dibaca</button>
                      <button className="btn w-full" disabled={busy || !cleanName(proxy)} onClick={() => run({ aksi: "adminAmbil", nama: proxy, selesai: true }, { text: `Juz ${n} dicatat selesai oleh ${cleanName(proxy)}.` })}>Catat sudah selesai</button>
                    </>
                  )}
                  {st === "reading" && !e?.mine && (
                    <button className="btn w-full" disabled={busy} onClick={() => setConfirm("selesai")}>Tandai selesai atas nama {e?.name}</button>
                  )}
                  {st === "done" && !e?.mine && (
                    <button className="btn btn-quiet w-full" disabled={busy} onClick={() => run({ aksi: "urungSelesai" }, { text: `Juz ${n} dikembalikan ke “sedang dibaca”.` })}>Kembalikan ke “sedang dibaca”</button>
                  )}
                  {st !== "available" && !e?.mine && (
                    <button className="btn btn-danger w-full" disabled={busy} onClick={() => setConfirm("batal")}>Lepaskan juz ini</button>
                  )}
                </div>
              </details>
            )}

            {/* Aksi yang jarang dan berisiko ditaruh paling bawah, lebih kecil. */}
            {e?.mine && e.state === "reading" && (
              <div className="pt-1 text-center">
                <button className="btn-link !text-danger text-[.95rem]" disabled={busy} onClick={() => setConfirm("batal")}>Tidak jadi membaca? Lepaskan juz ini</button>
              </div>
            )}
            {e?.mine && e.state === "done" && (
              <div className="pt-1 text-center">
                <button className="btn-link text-[.95rem]" disabled={busy} onClick={() => run({ aksi: "urungSelesai" }, { text: `Juz ${n} kembali ke “sedang dibaca”.` }, false)}>Belum selesai sebenarnya? Urungkan</button>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

function StatusLine({ st, e }: { st: "available" | "reading" | "done"; e?: PublicView["juz"][string] }) {
  const now = Date.now();
  const box = st === "done" ? "bg-green-soft" : st === "reading" ? "bg-gold-soft" : "bg-bg border border-line";
  return (
    <div className={`flex items-start gap-3 rounded-xl p-3 ${box}`}>
      {st === "done" ? <IconDone className="mt-0.5 shrink-0 text-green" /> : st === "reading" ? <IconReading className="mt-0.5 shrink-0 text-gold" /> : <IconAvailable className="mt-0.5 shrink-0 text-muted" />}
      <div>
        <p className="font-bold">
          {st === "available" && "Belum ada yang mengambil."}
          {st === "reading" && (e?.mine ? "Sedang Anda baca." : `Sedang dibaca oleh ${e?.name}.`)}
          {st === "done" && (e?.mine ? "Alhamdulillah, sudah Anda selesaikan." : `Sudah selesai dibaca oleh ${e?.name}.`)}
        </p>
        {e && (
          <p className="hint">
            {st === "done" && e.doneAt ? `Selesai ${relTime(e.doneAt, now)}` : `Diambil ${relTime(e.claimedAt, now)}`}
          </p>
        )}
      </div>
    </div>
  );
}

// dipakai pembaca untuk menentukan tombol kembali
export function backHref(id: string): string {
  try {
    if (sessionStorage.getItem(`kk:adminview:${id}`) === "1") {
      const raw = store.get("kk:recent");
      const list = raw ? (JSON.parse(raw) as { id: string; admin?: string }[]) : [];
      const a = list.find((x) => x.id === id)?.admin;
      if (a) return `/k/${id}/admin#${a}`;
    }
  } catch { /* abaikan */ }
  return `/k/${id}`;
}

