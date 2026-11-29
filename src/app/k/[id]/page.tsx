import type { Metadata } from "next";
import { KhatamanView } from "@/components/KhatamanView";
import { getStore } from "@/lib/store";
import { namaLengkap } from "@/lib/core";
import { validId } from "@/lib/service";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  let title = "Khataman Keluarga";
  let description = "Buka link ini, pilih juz yang masih kosong, baca, lalu tandai selesai.";
  if (validId(id)) {
    try {
      const m = await getStore().getMeta(id);
      if (m && m.status !== "archived") {
        title = `Khataman untuk ${namaLengkap(m)}`;
        description = `Mari ikut mengkhatamkan Al-Qur'an untuk ${namaLengkap(m)}. Buka link ini, pilih juz yang masih kosong, baca, lalu tandai selesai.`;
      }
    } catch {
      /* pakai judul umum */
    }
  }
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "website", locale: "id_ID", siteName: "Khataman Keluarga" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <KhatamanView id={id} />;
}
