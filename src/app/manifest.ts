import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Khataman Keluarga",
    short_name: "Khataman",
    description: "Tempat keluarga membagi dan menandai bacaan 30 juz.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ee",
    theme_color: "#2f5d50",
    lang: "id",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
