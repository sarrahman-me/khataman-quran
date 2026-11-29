import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/lora/600.css";
import "@fontsource/amiri-quran/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Khataman Keluarga", template: "%s · Khataman Keluarga" },
  description: "Tempat keluarga membagi dan menandai bacaan 30 juz.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf6ee" };

const themeScript = `try{var t=localStorage.getItem("kk:theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <header className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-4">
          <Link href="/" className="inline-flex min-h-12 items-center font-serif text-lg font-semibold text-green">
            Khataman Keluarga
          </Link>
        </header>
        {children}
      </body>
    </html>
  );
}
