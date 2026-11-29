"use client";
import { namaLengkap, type Gender } from "@/lib/core";
import { todayISO } from "@/lib/format";

export type DeceasedForm = { nama: string; gender: Gender; binBinti: string; wafat: string; target: string };

/** Isian data almarhum/almarhumah, dipakai saat membuat dan saat admin mengubah. */
export function DeceasedFields({ f, setF, prefix }: { f: DeceasedForm; setF: (f: DeceasedForm) => void; prefix: string }) {
  const today = todayISO();
  const bin = f.gender === "P" ? "Binti" : "Bin";
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="label">Khataman ini untuk</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["L", "P"] as const).map((g) => (
            <label key={g} className="choice">
              <input type="radio" name={`${prefix}-gender`} className="sr-only" checked={f.gender === g} onChange={() => setF({ ...f, gender: g })} />
              <span>{g === "L" ? "Almarhum" : "Almarhumah"}<span className="block text-sm font-normal">{g === "L" ? "laki-laki" : "perempuan"}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor={`${prefix}-nama`}>Nama {f.gender === "P" ? "almarhumah" : "almarhum"}</label>
        <input id={`${prefix}-nama`} className="field" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} maxLength={60} required autoComplete="off" autoCapitalize="words" placeholder="Nama lengkap" />
      </div>
      <div>
        <label className="label" htmlFor={`${prefix}-bin`}>{bin} <span className="font-normal text-muted">(nama ayah, boleh dikosongkan)</span></label>
        <input id={`${prefix}-bin`} className="field" value={f.binBinti} onChange={(e) => setF({ ...f, binBinti: e.target.value })} maxLength={60} autoComplete="off" autoCapitalize="words" />
      </div>
      {f.nama.trim() && (
        <div className="rounded-xl bg-green-soft px-4 py-3" aria-live="polite">
          <p className="hint">Akan tampil sebagai</p>
          <p className="font-serif text-lg font-semibold text-green">Khataman Al-Qur&apos;an untuk {namaLengkap({ nama: f.nama.trim(), gender: f.gender, binBinti: f.binBinti.trim() })}</p>
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`${prefix}-wafat`}>Tanggal wafat <span className="font-normal text-muted">(boleh kosong)</span></label>
          <input id={`${prefix}-wafat`} type="date" className="field" value={f.wafat} max={today} onChange={(e) => setF({ ...f, wafat: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor={`${prefix}-target`}>Target selesai <span className="font-normal text-muted">(boleh kosong)</span></label>
          <input id={`${prefix}-target`} type="date" className="field" value={f.target} min={f.wafat || undefined} onChange={(e) => setF({ ...f, target: e.target.value })} />
          <p className="hint mt-1">Misalnya sebelum tahlil hari ke-7.</p>
        </div>
      </div>
    </div>
  );
}
