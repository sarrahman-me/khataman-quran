"use client";
import Link from "next/link";
import { useState } from "react";
import { createKhataman, remember } from "@/lib/client";
import { namaLengkap, pesanBagikan } from "@/lib/core";
import { todayISO } from "@/lib/format";
import { DeceasedFields, type DeceasedForm } from "@/components/DeceasedFields";
import { IconCopy, IconDone, IconShare, Notice, Page, Toast, copyText, shareText, waLink, type ToastData } from "@/components/ui";

export default function Buat() {
  const [f, setF] = useState<DeceasedForm>({ nama: "", gender: "L", binBinti: "", wafat: todayISO(), target: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ id: string; adminToken: string } | null>(null);
  const [toast, setToast] = useState<ToastData>(null);
  const [shared, setShared] = useState(false);
  const [savedAdmin, setSavedAdmin] = useState(false);

  if (res) {
    const origin = window.location.origin;
    const peserta = `${origin}/k/${res.id}`;
    const admin = `${origin}/k/${res.id}/admin#${res.adminToken}`;
    const copy = async (t: string, label: string) => {
      const ok = await copyText(t);
      setToast({ text: ok ? `${label} disalin.` : "Tidak bisa menyalin. Tekan lama pada tulisan link lalu salin." });
      return ok;
    };
    return (
      <Page>
        <div className="text-center">
          <IconDone size={56} className="pop mx-auto text-green" />
          <h1 className="mt-2 font-serif text-2xl font-semibold">Khataman sudah dibuat</h1>
          <p className="mt-1">untuk {namaLengkap(f)}</p>
        </div>

        <ol className="mt-6 space-y-4">
          <Step no={1} done={shared} title="Bagikan link ke grup keluarga" text="Cukup sekali. Semua orang memilih juz sendiri dari link ini.">
            <button className="btn btn-primary btn-lg w-full" onClick={async () => { const r = await shareText(pesanBagikan(f, peserta)); if (r !== "cancel") setShared(true); }}>
              <IconShare /> Bagikan link
            </button>
            <button className="btn btn-quiet mt-2 w-full" onClick={async () => { if (await copy(peserta, "Link peserta")) setShared(true); }}><IconCopy /> Salin link peserta</button>
          </Step>

          <Step no={2} done={savedAdmin} title="Simpan link admin untuk Anda sendiri" text="Jangan dibagikan ke grup. Link ini untuk mengatur juz, mencatat atas nama orang lain, atau menutup khataman.">
            <a className="btn w-full" target="_blank" rel="noopener noreferrer" onClick={() => setSavedAdmin(true)} href={waLink(`Link ADMIN khataman ${namaLengkap(f)} (jangan dibagikan):\n${admin}`)}>
              Kirim ke WhatsApp saya sendiri
            </a>
            <button className="btn btn-quiet mt-2 w-full" onClick={async () => { if (await copy(admin, "Link admin")) setSavedAdmin(true); }}><IconCopy /> Salin link admin</button>
            <p className="hint mt-2">Di WhatsApp, pilih nama Anda sendiri (“Anda”) sebagai penerima. Link admin juga sudah tersimpan di HP ini.</p>
          </Step>

          <Step no={3} title="Buka halaman khataman" text="Anda juga bisa langsung mengambil juz.">
            <Link className="btn btn-primary w-full" href={`/k/${res.id}/admin#${res.adminToken}`}>Buka halaman khataman</Link>
          </Step>
        </ol>
        <Toast toast={toast} onClose={() => setToast(null)} />
      </Page>
    );
  }

  return (
    <Page>
      <Link href="/" className="btn-link">← Halaman awal</Link>
      <h1 className="mt-1 font-serif text-[1.75rem] font-semibold">Buat khataman baru</h1>
      <p className="mt-1">Isi sebentar, lalu Anda mendapat satu link untuk dibagikan ke grup keluarga.</p>
      <form
        className="mt-5 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!f.nama.trim()) return setErr("Isi nama almarhum/almarhumah dulu.");
          setBusy(true);
          setErr("");
          const r = await createKhataman(f);
          setBusy(false);
          if (r.ok) {
            remember({ id: r.id, nama: f.nama, judul: namaLengkap(f), admin: r.adminToken, at: Date.now() });
            setRes({ id: r.id, adminToken: r.adminToken });
            window.scrollTo({ top: 0 });
          } else setErr(r.message);
        }}
      >
        <DeceasedFields f={f} setF={setF} prefix="c" />
        {err && <Notice tone="error">{err}</Notice>}
        <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? "Membuat…" : "Buat khataman"}</button>
      </form>
    </Page>
  );
}

function Step({ no, title, text, done, children }: { no: number; title: string; text: string; done?: boolean; children: React.ReactNode }) {
  return (
    <li className="card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold ${done ? "bg-green text-green-ink" : "bg-green-soft text-green"}`}>
          {done ? "✓" : no}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{title}{done && <span className="sr-only"> (sudah)</span>}</h2>
          <p className="hint">{text}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </li>
  );
}
