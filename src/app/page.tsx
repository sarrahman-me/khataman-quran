"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { forget, recents, type Recent } from "@/lib/client";
import { relTime } from "@/lib/format";
import { IconNext, IconPlus, IconShield, Page } from "@/components/ui";
import { ReadingLinks } from "@/components/ReadingLinks";

export default function Home() {
  const [list, setList] = useState<Recent[] | null>(null);
  useEffect(() => setList(recents()), []);
  const now = Date.now();
  return (
    <Page>
      <h1 className="font-serif text-[2rem] font-semibold leading-tight">Khataman Al-Qur&apos;an bersama keluarga</h1>
      <p className="mt-2 text-lg">Bagi 30 juz untuk keluarga yang berpulang. Satu link untuk semua, tanpa daftar yang dikirim berulang-ulang di grup.</p>

      {list && list.length > 0 && (
        <section aria-labelledby="terakhir" className="mt-6">
          <h2 id="terakhir" className="font-serif text-xl font-semibold">Lanjutkan khataman</h2>
          <ul className="mt-2 overflow-hidden rounded-[18px] border border-line bg-surface">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-1 border-b border-line pr-1 last:border-b-0">
                <Link className="flex min-h-16 flex-1 items-center gap-3 px-4 py-2 hover:bg-green-soft" href={r.admin ? `/k/${r.id}/admin#${r.admin}` : `/k/${r.id}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{r.nama}</span>
                    <span className="hint flex items-center gap-1">
                      {r.admin && <><IconShield size={16} className="text-gold" /> Admin · </>}dibuka {relTime(r.at, now)}
                    </span>
                  </span>
                  <IconNext className="text-muted" />
                </Link>
                <button className="btn btn-ghost btn-sm !px-3 text-sm text-muted" aria-label={`Hapus ${r.nama} dari daftar di HP ini`} onClick={() => { forget(r.id); setList(recents()); }}>Hapus</button>
              </li>
            ))}
          </ul>
          <p className="hint mt-2">Daftar ini hanya ada di HP ini. “Hapus” hanya menghapus dari daftar, khatamannya tetap ada.</p>
        </section>
      )}

      <Link href="/buat" className={`btn ${list && list.length > 0 ? "" : "btn-primary"} btn-lg mt-6 w-full`}>
        <IconPlus /> Buat khataman baru
      </Link>

      {list && list.length === 0 && (
        <section aria-labelledby="cara" className="mt-6">
          <h2 id="cara" className="font-serif text-xl font-semibold">Cara kerjanya</h2>
          <ol className="mt-3 space-y-3">
            {[
              ["Buat", "Satu orang membuat khataman dan membagikan link-nya sekali ke grup keluarga."],
              ["Ambil", "Setiap orang membuka link, mengetuk juz yang masih kosong, lalu menulis namanya."],
              ["Baca dan tandai", "Bacaan juz ada di aplikasi. Setelah selesai, ketuk “Tandai selesai”. Semua langsung melihatnya."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-soft font-bold text-green">{i + 1}</span>
                <p><strong>{t}.</strong> {d}</p>
              </li>
            ))}
          </ol>
          <p className="hint mt-3">Mendapat link dari keluarga? Cukup buka link itu, tidak perlu membuat khataman baru.</p>
        </section>
      )}

      <section aria-labelledby="bacaan" className="mt-8">
        <h2 id="bacaan" className="font-serif text-xl font-semibold">Bacaan</h2>
        <ReadingLinks withJuz />
      </section>
    </Page>
  );
}
