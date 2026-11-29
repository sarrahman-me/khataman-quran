"use client";
import Link from "next/link";
import type { Gender } from "@/lib/core";
import { terisi, useDoa } from "./DoaBlock";
import { IconNext } from "./ui";

/** Daftar bacaan pendamping. Tahlil hanya tampil jika teksnya sudah diisi. */
export function ReadingLinks({ khatamanId, gender, withJuz = false }: { khatamanId?: string; gender?: Gender; withJuz?: boolean }) {
  const { data } = useDoa();
  const q = new URLSearchParams();
  if (khatamanId) q.set("k", khatamanId);
  const qs = q.toString() ? `?${q}` : "";
  const dq = new URLSearchParams(q);
  if (gender) dq.set("g", gender);
  const dqs = dq.toString() ? `?${dq}` : "";
  const doaTitle = gender === "P" ? "Doa untuk almarhumah" : gender === "L" ? "Doa untuk almarhum" : "Doa untuk almarhum/almarhumah";

  const items = [
    { href: `/yasin${qs}`, title: "Surah Yasin", sub: "Dengan latin, arti, dan audio" },
    data && data.tahlil.bagian.some(terisi) ? { href: `/tahlil${qs}`, title: "Tahlil", sub: "Bacaan tahlil keluarga" } : null,
    { href: `/doa${dqs}`, title: doaTitle, sub: "Doa dari hadits, dengan rujukan" },
    withJuz ? { href: "/juz", title: "Baca Al-Qur'an per juz", sub: "Bacaan bebas, tanpa khataman" } : null,
  ].filter(Boolean) as { href: string; title: string; sub: string }[];

  return (
    <ul className="mt-3 overflow-hidden rounded-[18px] border border-line bg-surface">
      {items.map((it) => (
        <li key={it.href} className="border-b border-line last:border-b-0">
          <Link href={it.href} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-green-soft">
            <span className="flex-1">
              <span className="block font-bold">{it.title}</span>
              <span className="hint block">{it.sub}</span>
            </span>
            <IconNext className="text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
