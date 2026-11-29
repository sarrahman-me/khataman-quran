"use client";
import { useState } from "react";
import { JUZ_COUNT, type PublicView } from "@/lib/core";
import { adminTokenFromHash } from "@/lib/client";
import { relTime } from "@/lib/format";
import { DeceasedFields, type DeceasedForm } from "./DeceasedFields";
import { IconCopy, IconShield, Notice, copyText, waLink, type ToastData } from "./ui";
import type { PerformFn } from "./KhatamanView";

export function AdminPanel({ id, view, perform, onToast }: { id: string; view: PublicView; perform: PerformFn; onToast: (t: ToastData) => void }) {
  const m = view.meta;
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState<DeceasedForm>({ nama: m.nama, gender: m.gender, binBinti: m.binBinti, wafat: m.wafat ?? "", target: m.target ?? "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<null | "tutup" | "arsip">(null);

  const run = async (body: Record<string, unknown>, okText: string) => {
    setBusy(true);
    setErr("");
    const r = await perform(body);
    setBusy(false);
    if (r.ok) onToast({ text: okText });
    else setErr(r.message);
    return r.ok;
  };

  const adminLink = typeof window !== "undefined" ? `${window.location.origin}/k/${id}/admin#${adminTokenFromHash() ?? ""}` : "";

  // Juz yang sedang dibaca, paling lama lebih dulu: membantu admin tahu siapa yang perlu diingatkan.
  const now = Date.now();
  const lama = Array.from({ length: JUZ_COUNT }, (_, i) => i + 1)
    .map((n) => ({ n, e: view.juz[String(n)] }))
    .filter((x) => x.e?.state === "reading")
    .sort((a, b) => a.e!.claimedAt - b.e!.claimedAt);

  return (
    <section id="admin" aria-labelledby="admin-h" className="card mt-10 scroll-mt-4 p-4" style={{ borderColor: "var(--gold)", borderWidth: 2 }}>
      <h2 id="admin-h" className="flex items-center gap-2 font-serif text-xl font-semibold"><IconShield className="text-gold" /> Pengaturan admin</h2>
      <p className="hint mt-1">Bagian ini hanya terlihat dari link admin. Untuk mengatur satu juz (mencatat atas nama orang lain, melepas), ketuk juznya di daftar lalu buka “Bantuan admin”.</p>
      {err && <div className="mt-3"><Notice tone="error">{err}</Notice></div>}

      {lama.length > 0 && (
        <div className="mt-4">
          <h3 className="font-bold">Sedang dibaca ({lama.length})</h3>
          <ul className="mt-1 divide-y divide-line rounded-xl border border-line">
            {lama.map(({ n, e }) => (
              <li key={n} className="flex items-center justify-between gap-2 px-3 py-2 text-[.95rem]">
                <span><strong>Juz {n}</strong> · {e!.name}</span>
                <span className="hint shrink-0">{relTime(e!.claimedAt, now)}</span>
              </li>
            ))}
          </ul>
          <p className="hint mt-1">Diurutkan dari yang paling lama diambil.</p>
        </div>
      )}

      <div className="mt-5">
        <h3 className="font-bold">Link admin</h3>
        <p className="hint">Simpan baik-baik dan jangan dibagikan ke grup. Tanpa link ini pengaturan tidak bisa dibuka.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <button className="btn btn-quiet" onClick={async () => onToast({ text: (await copyText(adminLink)) ? "Link admin disalin." : "Tidak bisa menyalin link admin." })}><IconCopy /> Salin link admin</button>
          <a className="btn btn-quiet" target="_blank" rel="noopener noreferrer" href={waLink(`Link ADMIN khataman (jangan dibagikan):\n${adminLink}`)}>Kirim ke WhatsApp saya</a>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="font-bold">Data {m.gender === "P" ? "almarhumah" : "almarhum"}</h3>
        {!edit ? (
          <button className="btn btn-quiet mt-2 w-full" onClick={() => setEdit(true)} aria-expanded={edit}>Ubah nama, tanggal, atau target</button>
        ) : (
          <form
            className="mt-3 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run({ aksi: "edit", ...f }, "Perubahan disimpan.")) setEdit(false);
            }}
          >
            <DeceasedFields f={f} setF={setF} prefix="e" />
            <button className="btn btn-primary w-full" disabled={busy || !f.nama.trim()}>{busy ? "Menyimpan…" : "Simpan perubahan"}</button>
            <button type="button" className="btn btn-quiet w-full" onClick={() => setEdit(false)}>Batal</button>
          </form>
        )}
      </div>

      <div className="mt-5">
        <h3 className="font-bold">Status khataman</h3>
        <p className="hint">Sekarang: <strong className="text-ink">{m.status === "open" ? "terbuka, juz bisa diambil" : "ditutup, juz tidak bisa diambil"}</strong></p>
        {m.status === "open" ? (
          ask === "tutup" ? (
            <div className="mt-2 space-y-2 rounded-xl bg-gold-soft p-3">
              <p className="font-bold">Tutup khataman? Tidak ada yang bisa mengambil juz baru. Yang sedang membaca masih bisa menandai selesai. Bisa dibuka lagi kapan saja.</p>
              <button className="btn btn-primary w-full" disabled={busy} onClick={async () => { if (await run({ aksi: "tutup" }, "Khataman ditutup.")) setAsk(null); }}>Ya, tutup</button>
              <button className="btn btn-quiet w-full" onClick={() => setAsk(null)}>Tidak jadi</button>
            </div>
          ) : (
            <button className="btn btn-quiet mt-2 w-full" disabled={busy} onClick={() => setAsk("tutup")}>Tutup sementara</button>
          )
        ) : (
          <button className="btn mt-2 w-full" disabled={busy} onClick={() => run({ aksi: "buka" }, "Khataman dibuka kembali.")}>Buka kembali</button>
        )}
      </div>

      <div className="mt-6 border-t border-line pt-4">
        {ask !== "arsip" ? (
          <button className="btn btn-danger w-full" onClick={() => setAsk("arsip")}>Arsipkan khataman</button>
        ) : (
          <div className="space-y-2 rounded-xl bg-danger-soft p-3">
            <p className="font-bold">Arsipkan untuk selamanya? Link peserta dan link admin tidak akan bisa dibuka lagi oleh siapa pun. Ini tidak bisa dibatalkan.</p>
            <button className="btn btn-danger w-full" disabled={busy} onClick={() => run({ aksi: "arsip" }, "Khataman diarsipkan.")}>Ya, arsipkan</button>
            <button className="btn btn-quiet w-full" onClick={() => setAsk(null)}>Tidak jadi</button>
          </div>
        )}
      </div>
    </section>
  );
}
