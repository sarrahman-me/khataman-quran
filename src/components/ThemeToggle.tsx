"use client";
import { useEffect, useState } from "react";
import { store } from "@/lib/client";
import { IconMoon, IconSun } from "./ui";

function useTheme(): ["light" | "dark", () => void] {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const saved = store.get("kk:theme");
    const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(dark ? "dark" : "light");
    const onChange = (e: Event) => setTheme((e as CustomEvent<"light" | "dark">).detail);
    window.addEventListener("kk:theme", onChange);
    return () => window.removeEventListener("kk:theme", onChange);
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    store.set("kk:theme", next);
    document.documentElement.dataset.theme = next;
    window.dispatchEvent(new CustomEvent("kk:theme", { detail: next }));
  };
  return [theme, toggle];
}

/** Tombol ikon kecil di kepala situs. */
export function ThemeIconButton() {
  const [theme, toggle] = useTheme();
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}>
      {theme === "dark" ? <IconSun /> : <IconMoon />}
    </button>
  );
}

/** Sakelar berlabel untuk lembar pengaturan bacaan. */
export function ThemeSwitch() {
  const [theme, toggle] = useTheme();
  return (
    <button type="button" role="switch" aria-checked={theme === "dark"} onClick={toggle} className="flex min-h-14 w-full items-center justify-between gap-3 text-left">
      <span><span className="block font-bold">Tampilan gelap</span><span className="hint block">Lebih nyaman di ruangan redup</span></span>
      <span className="switch" aria-hidden />
    </button>
  );
}
