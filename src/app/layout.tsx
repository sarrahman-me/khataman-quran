import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/lora/600.css";
import "@fontsource/amiri-quran/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Khataman Keluarga", template: "%s · Khataman Keluarga" },
  description: "Bagi 30 juz Al-Qur'an untuk keluarga yang berpulang. Satu link untuk semua, tanpa daftar yang dikirim berulang-ulang di grup.",
  openGraph: { siteName: "Khataman Keluarga", locale: "id_ID", type: "website" },
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Khataman", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6ee" },
    { media: "(prefers-color-scheme: dark)", color: "#161b19" },
  ],
};

const themeScript = `try{var t=localStorage.getItem("kk:theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-3 focus:font-bold">Langsung ke isi</a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
