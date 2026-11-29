"use client";
import { useEffect, useState } from "react";
import { store } from "@/lib/client";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const saved = store.get("kk:theme");
    const dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(dark ? "dark" : "light");
  }, []);
  return (
    <button
      type="button"
      className="btn btn-quiet btn-sm"
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        store.set("kk:theme", next);
        document.documentElement.dataset.theme = next;
      }}
    >
      {theme === "dark" ? "Tampilan terang" : "Tampilan gelap"}
    </button>
  );
}
