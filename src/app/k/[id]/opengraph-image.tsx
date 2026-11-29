import { ImageResponse } from "next/og";
import { getStore } from "@/lib/store";
import { gelar, rapikanNama } from "@/lib/core";
import { validId } from "@/lib/service";
import { KhatamanOg, OG_SIZE, UmumOg, ogFonts } from "@/lib/og";

export const alt = "Undangan khataman Al-Qur'an keluarga";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let m = null;
  if (validId(id)) {
    try {
      const x = await getStore().getMeta(id);
      if (x && x.status !== "archived") m = x;
    } catch {
      /* gambar umum */
    }
  }
  const g = m ? gelar(m.gender) : null;
  return new ImageResponse(
    m && g ? <KhatamanOg gelar={g.almarhum} nama={rapikanNama(m.nama)} binLine={m.binBinti ? `${g.bin} ${rapikanNama(m.binBinti)}` : undefined} /> : <UmumOg />,
    { ...size, fonts: ogFonts },
  );
}
