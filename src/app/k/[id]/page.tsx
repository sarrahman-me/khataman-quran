import type { Metadata } from "next";
import { KhatamanView } from "@/components/KhatamanView";
import { getStore } from "@/lib/store";
import { namaLengkap } from "@/lib/core";
import { validId } from "@/lib/service";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  let title = "Khataman Keluarga";
  if (validId(id)) {
    try {
      const m = await getStore().getMeta(id);
      if (m && m.status !== "archived") title = `Khataman untuk ${namaLengkap(m)}`;
    } catch {
      /* pakai judul umum */
    }
  }
  const description = "Buka link ini, isi nama, lalu pilih juz yang mau dibaca.";
  return { title, description, openGraph: { title, description, type: "website", locale: "id_ID" } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <KhatamanView id={id} />;
}
