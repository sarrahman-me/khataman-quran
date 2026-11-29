import Link from "next/link";
import { Page } from "@/components/ui";

export default function NotFound() {
  return (
    <Page>
      <div className="card mt-6 p-6 text-center">
        <h1 className="font-serif text-2xl font-semibold">Halaman tidak ditemukan</h1>
        <p className="mt-2">Link ini mungkin kurang lengkap atau salah ketik. Coba buka lagi link dari grup keluarga, atau minta link yang benar.</p>
        <Link className="btn btn-primary mt-5 w-full" href="/">Ke halaman awal</Link>
      </div>
    </Page>
  );
}
