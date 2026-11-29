import { ImageResponse } from "next/og";
import { getStore } from "@/lib/store";
import { namaLengkap } from "@/lib/core";
import { validId } from "@/lib/service";

export const alt = "Khataman Al-Qur'an keluarga";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let nama = "";
  if (validId(id)) {
    try {
      const m = await getStore().getMeta(id);
      if (m && m.status !== "archived") nama = namaLengkap(m);
    } catch {
      /* gambar umum */
    }
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#faf6ee", color: "#2b2a26", borderLeft: "28px solid #2f5d50" }}>
        <div style={{ fontSize: 34, color: "#5c584d" }}>Khataman Al-Qur&apos;an untuk</div>
        <div style={{ fontSize: 76, fontWeight: 700, marginTop: 16, lineHeight: 1.15 }}>{nama || "Keluarga"}</div>
        <div style={{ fontSize: 34, marginTop: 36, color: "#2f5d50" }}>Pilih juz dan tandai selesai di sini</div>
      </div>
    ),
    size,
  );
}
