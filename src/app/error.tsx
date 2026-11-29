"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Page } from "@/components/ui";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Page>
      <div className="card mt-6 p-6 text-center">
        <h1 className="font-serif text-2xl font-semibold">Maaf, ada yang tidak beres</h1>
        <p className="mt-2">Halaman ini gagal ditampilkan. Biasanya cukup dicoba sekali lagi.</p>
        <button className="btn btn-primary mt-5 w-full" onClick={() => retry()}>Coba lagi</button>
        <Link className="btn btn-quiet mt-2 w-full" href="/">Ke halaman awal</Link>
      </div>
    </Page>
  );
}
