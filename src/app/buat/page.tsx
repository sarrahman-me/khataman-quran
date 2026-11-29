"use client";
import Link from "next/link";
import { useState } from "react";
import { createKhataman, remember } from "@/lib/client";
import { pesanBagikan } from "@/lib/core";
import { Notice, Page, copyText } from "@/components/ui";

export default function Buat() {
  const [f, setF] = useState({ kode: "", nama: "", gender: "L" as "L" | "P", binBinti: "", wafat: "", target: "", catatan: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<{ id: string; adminToken: string } | null>(null);
  const [msg, setMsg] = useState("");

  if (res) {
    const origin = window.location.origin;
    const peserta = `${origin}/k/${res.id}`;
    const admin = `${origin}/k/${res.id}/admin#${res.adminToken}`;
    const copy = async (t: string, label: string) => setMsg((await copyText(t)) ? `${label} disalin.` : "Tidak bisa menyalin. Tekan lama pada tulisan link lalu salin.");
    return (
      <Page>
        <h1 className="font-serif text-2xl font-semibold">Khataman sudah dibuat</h1>
        <p className="mt-2">Sekarang bagikan <strong>link peserta</strong> ke grup keluarga. Cukup sekali.</p>
        <div className="mt-4 grid gap-2">
          <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(pesanBagikan(f, peserta))}`}>Bagikan link ke WhatsApp</a>
          <button className="btn" onClick={() => copy(peserta, "Link peserta")}>Salin link peserta</button>
          <Link className="btn btn-quiet" href={`/k/${res.id}/admin#${res.adminToken}`}>Buka halaman khataman</Link>
        </div>
        <div className="mt-6"><Notice tone="warn">Link admin di bawah ini hanya untuk Anda, jangan dibagikan ke grup. Dengan link ini Anda bisa membantu mengatur juz, menutup, atau mengarsipkan.</Notice></div>
        <div className="card mt-3 p-3">
          <p className="break-all text-sm">{admin}</p>
          <button className="btn mt-3 w-full" onClick={() => copy(admin, "Link admin")}>Salin link admin</button>
        </div>
        <p role="status" className="hint mt-3 min-h-6">{msg}</p>
        <p className="hint">Link admin juga tersimpan otomatis di HP ini (lihat “Khataman di HP ini” di halaman awal).</p>
      </Page>
    );
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <Page>
      <h1 className="font-serif text-2xl font-semibold">Buat khataman baru</h1>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          const r = await createKhataman(f);
          setBusy(false);
          if (r.ok) {
            remember({ id: r.id, nama: f.nama, admin: r.adminToken, at: Date.now() });
            setRes({ id: r.id, adminToken: r.adminToken });
          } else setErr(r.message);
        }}
      >
        <div>
          <label className="label" htmlFor="kode">Kode keluarga</label>
          <p className="hint mb-1">Kode rahasia agar hanya keluarga yang bisa membuat khataman.</p>
          <input id="kode" className="field" type="password" autoComplete="off" value={f.kode} onChange={set("kode")} required />
        </div>
        <div>
          <label className="label" htmlFor="nama">Nama almarhum/almarhumah</label>
          <input id="nama" className="field" value={f.nama} onChange={set("nama")} maxLength={60} required />
        </div>
        <fieldset>
          <legend className="label">Jenis kelamin</legend>
          <div className="flex gap-2">
            {(["L", "P"] as const).map((g) => (
              <label key={g} className={`btn flex-1 ${f.gender === g ? "btn-primary" : ""}`}>
                <input type="radio" name="gender" className="sr-only" checked={f.gender === g} onChange={() => setF({ ...f, gender: g })} />
                {g === "L" ? "Laki-laki" : "Perempuan"}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="bin">{f.gender === "P" ? "Binti" : "Bin"} (nama ayah)</label>
          <input id="bin" className="field" value={f.binBinti} onChange={set("binBinti")} maxLength={60} />
        </div>
        <div>
          <label className="label" htmlFor="wafat">Tanggal wafat (boleh kosong)</label>
          <input id="wafat" type="date" className="field" value={f.wafat} onChange={set("wafat")} />
        </div>
        <div>
          <label className="label" htmlFor="target">Target selesai (boleh kosong)</label>
          <input id="target" type="date" className="field" value={f.target} onChange={set("target")} />
        </div>
        <div>
          <label className="label" htmlFor="catatan">Catatan (boleh kosong)</label>
          <textarea id="catatan" className="field" rows={3} maxLength={300} value={f.catatan} onChange={set("catatan")} />
        </div>
        {err && <Notice tone="error">{err}</Notice>}
        <button className="btn btn-primary w-full" disabled={busy || !f.nama.trim() || !f.kode}>{busy ? "Membuat…" : "Buat khataman"}</button>
      </form>
    </Page>
  );
}
