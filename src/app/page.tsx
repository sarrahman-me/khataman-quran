"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { forget, recents, type Recent } from "@/lib/client";
import { Page } from "@/components/ui";
import { TahlilLink } from "@/components/TahlilLink";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  const [list, setList] = useState<Recent[]>([]);
  useEffect(() => setList(recents()), []);
  return (
    <Page>
      <h1 className="font-serif text-3xl font-semibold leading-tight">Khataman Keluarga</h1>
      <p className="mt-2 text-lg">Tempat kita membagi bacaan 30 juz untuk keluarga yang berpulang. Tidak perlu lagi mengirim daftar juz berulang-ulang di grup WhatsApp.</p>

      <Link href="/buat" className="btn btn-primary mt-5 w-full">Buat khataman baru</Link>

      <section aria-labelledby="cara" className="card mt-6 p-4">
        <h2 id="cara" className="font-serif text-xl font-semibold">Cara pakai</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Satu orang membuat khataman, lalu membagikan link-nya <strong>sekali</strong> ke grup.</li>
          <li>Setiap orang membuka link, mengisi nama, lalu mengetuk juz yang mau dibaca.</li>
          <li>Setelah selesai membaca, ketuk <strong>Tandai selesai</strong>. Semua orang langsung melihat perkembangannya.</li>
        </ol>
      </section>

      {list.length > 0 && (
        <section aria-labelledby="terakhir" className="mt-6">
          <h2 id="terakhir" className="font-serif text-xl font-semibold">Khataman di HP ini</h2>
          <ul className="mt-2 space-y-2">
            {list.map((r) => (
              <li key={r.id} className="card flex items-center justify-between gap-2 p-3">
                <Link className="min-h-12 flex-1 py-2 font-bold" href={r.admin ? `/k/${r.id}/admin#${r.admin}` : `/k/${r.id}`}>
                  {r.nama}
                  {r.admin && <span className="hint block font-normal">Anda admin khataman ini</span>}
                </Link>
                <button className="btn btn-quiet btn-sm" aria-label={`Hapus ${r.nama} dari daftar di HP ini`} onClick={() => { forget(r.id); setList(recents()); }}>Hapus</button>
              </li>
            ))}
          </ul>
          <p className="hint mt-2">Daftar ini hanya tersimpan di HP ini. “Hapus” tidak menghapus khataman.</p>
        </section>
      )}

      <nav aria-label="Bacaan" className="mt-6 grid gap-2">
        <Link className="btn btn-quiet" href="/yasin">Baca Surah Yasin</Link>
        <TahlilLink />
        <Link className="btn btn-quiet" href="/doa">Doa untuk almarhum/almarhumah</Link>
      </nav>
      <div className="mt-6"><ThemeToggle /></div>
    </Page>
  );
}
