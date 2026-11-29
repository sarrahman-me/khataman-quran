import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/ui";
import { juzRingkas } from "@/lib/format";

export const metadata: Metadata = { title: "Baca Al-Qur'an per juz" };

export default function JuzIndex() {
  return (
    <Page>
      <Link href="/" className="btn-link">← Halaman awal</Link>
      <h1 className="mt-2 font-serif text-3xl font-semibold">Baca Al-Qur&apos;an per juz</h1>
      <p className="mt-1">Bacaan bebas, tanpa khataman. Pilih juz yang ingin dibaca.</p>
      <ul className="mt-4 overflow-hidden rounded-[18px] border border-line bg-surface">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
          <li key={n} className="border-b border-line last:border-b-0">
            <Link href={`/juz/${n}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-green-soft">
              <span className="w-10 font-serif text-xl font-semibold text-green">{n}</span>
              <span className="flex-1 text-[.95rem]">{juzRingkas(n)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
