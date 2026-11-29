"use client";
import { useState } from "react";
import type { PublicView } from "@/lib/core";
import type { ApiResult } from "@/lib/client";
import { adminTokenFromHash } from "@/lib/client";
import { Notice, copyText } from "./ui";

type PerformFn = (b: Record<string, unknown>) => Promise<ApiResult>;

export function AdminPanel({ id, view, perform }: { id: string; view: PublicView; perform: PerformFn }) {
  const m = view.meta;
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ nama: m.nama, gender: m.gender, binBinti: m.binBinti, wafat: m.wafat ?? "", target: m.target ?? "", catatan: m.catatan ?? "" });
  const [msg, setMsg] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmArsip, setConfirmArsip] = useState(false);

  const run = async (body: Record<string, unknown>, okText: string) => {
    setBusy(true);
    const r = await perform(body);
    setBusy(false);
    setMsg(r.ok ? { tone: "info", text: okText } : { tone: "error", text: r.message });
    return r.ok;
  };

  const adminLink = typeof window !== "undefined" ? `${window.location.origin}/k/${id}/admin#${adminTokenFromHash() ?? ""}` : "";

  return (
    <section aria-labelledby="admin" className="card mt-8 p-4" style={{ borderColor: "var(--gold)" }}>
      <h2 id="admin" className="font-serif text-xl font-semibold">Pengaturan admin</h2>
      <p className="hint mb-3">Hanya terlihat di link admin. Simpan link admin dengan baik; jangan dibagikan ke grup.</p>
      {msg && <div className="mb-3"><Notice tone={msg.tone}>{msg.text}</Notice></div>}
      <div className="grid gap-2">
        <button className="btn" onClick={async () => setMsg({ tone: "info", text: (await copyText(adminLink)) ? "Link admin disalin." : "Tidak bisa menyalin link admin." })}>Salin link admin</button>
        {m.status === "open" ? (
          <button className="btn" disabled={busy} onClick={() => run({ aksi: "tutup" }, "Khataman ditutup. Tidak ada yang bisa mengambil juz lagi.")}>Tutup khataman</button>
        ) : (
          <button className="btn" disabled={busy} onClick={() => run({ aksi: "buka" }, "Khataman dibuka kembali.")}>Buka kembali khataman</button>
        )}
        <button className="btn btn-quiet" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "Sembunyikan form ubah data" : "Ubah data almarhum/almarhumah"}</button>
      </div>

      {open && (
        <form
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            await run({ aksi: "edit", ...f }, "Data disimpan.");
          }}
        >
          <div>
            <label className="label" htmlFor="e-nama">Nama</label>
            <input id="e-nama" className="field" value={f.nama} maxLength={60} onChange={(e) => setF({ ...f, nama: e.target.value })} />
          </div>
          <fieldset>
            <legend className="label">Jenis kelamin</legend>
            <div className="flex gap-2">
              {(["L", "P"] as const).map((g) => (
                <label key={g} className={`btn flex-1 ${f.gender === g ? "btn-primary" : ""}`}>
                  <input type="radio" name="e-gender" className="sr-only" checked={f.gender === g} onChange={() => setF({ ...f, gender: g })} />
                  {g === "L" ? "Laki-laki" : "Perempuan"}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="e-bin">{f.gender === "P" ? "Binti" : "Bin"} (nama ayah)</label>
            <input id="e-bin" className="field" value={f.binBinti} maxLength={60} onChange={(e) => setF({ ...f, binBinti: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="e-wafat">Tanggal wafat (boleh kosong)</label>
            <input id="e-wafat" type="date" className="field" value={f.wafat} onChange={(e) => setF({ ...f, wafat: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="e-target">Target selesai (boleh kosong)</label>
            <input id="e-target" type="date" className="field" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="e-cat">Catatan (boleh kosong)</label>
            <textarea id="e-cat" className="field" rows={3} maxLength={300} value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} />
          </div>
          <button className="btn btn-primary w-full" disabled={busy || !f.nama.trim()}>{busy ? "Menyimpan…" : "Simpan perubahan"}</button>
        </form>
      )}

      <div className="mt-6 border-t border-line pt-4">
        {!confirmArsip ? (
          <button className="btn btn-danger w-full" onClick={() => setConfirmArsip(true)}>Arsipkan khataman</button>
        ) : (
          <div className="space-y-2">
            <p className="font-bold">Arsipkan? Link ini tidak akan bisa dibuka lagi oleh siapa pun.</p>
            <button className="btn btn-danger w-full" disabled={busy} onClick={() => run({ aksi: "arsip" }, "Diarsipkan.")}>Ya, arsipkan</button>
            <button className="btn btn-quiet w-full" onClick={() => setConfirmArsip(false)}>Tidak jadi</button>
          </div>
        )}
      </div>
    </section>
  );
}
