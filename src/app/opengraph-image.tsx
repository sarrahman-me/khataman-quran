import { ImageResponse } from "next/og";
import { OG_SIZE, UmumOg, ogFonts } from "@/lib/og";

export const alt = "Khataman Keluarga: bagi 30 juz Al-Qur'an untuk keluarga yang berpulang";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<UmumOg />, { ...size, fonts: ogFonts });
}
