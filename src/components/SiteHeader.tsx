"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeIconButton } from "./ThemeToggle";

/** Kepala situs. Di halaman bacaan disembunyikan, karena bar bacaan sudah punya tombol kembali. */
export function SiteHeader() {
  const path = usePathname() ?? "/";
  const reading = /^\/(yasin|doa|tahlil)$/.test(path) || /\/juz\/\d+$/.test(path);
  if (reading) return null;
  return (
    <header className="mx-auto flex max-w-3xl items-center justify-between px-2 pt-2">
      <Link href="/" className="inline-flex min-h-12 items-center gap-2 px-2 font-serif text-lg font-semibold text-green">
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-green font-sans text-sm font-bold text-green-ink">30</span>
        Khataman Keluarga
      </Link>
      <ThemeIconButton />
    </header>
  );
}
