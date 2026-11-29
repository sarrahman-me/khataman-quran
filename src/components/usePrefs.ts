"use client";
import { useCallback, useEffect, useState } from "react";
import { store } from "@/lib/client";

export const SIZE_MIN = 0.8;
export const SIZE_MAX = 2;
export const SIZE_STEP = 0.15;

export type ReadingPrefs = {
  size: number; latin: boolean; arti: boolean;
  setSize: (n: number) => void; setLatin: (b: boolean) => void; setArti: (b: boolean) => void;
};

/** Pengaturan bacaan yang sama di semua halaman (juz, Yasin, doa), tersimpan di HP. */
export function useReadingPrefs(): ReadingPrefs {
  const [size, setSizeS] = useState(1);
  const [latin, setLatinS] = useState(true);
  const [arti, setArtiS] = useState(true);
  useEffect(() => {
    const s = Number(store.get("kk:size"));
    if (s >= SIZE_MIN && s <= SIZE_MAX) setSizeS(s);
    if (store.get("kk:latin") === "0") setLatinS(false);
    if (store.get("kk:arti") === "0") setArtiS(false);
  }, []);
  const setSize = useCallback((n: number) => {
    const v = Math.min(SIZE_MAX, Math.max(SIZE_MIN, +n.toFixed(2)));
    setSizeS(v);
    store.set("kk:size", String(v));
  }, []);
  const setLatin = useCallback((b: boolean) => { setLatinS(b); store.set("kk:latin", b ? "1" : "0"); }, []);
  const setArti = useCallback((b: boolean) => { setArtiS(b); store.set("kk:arti", b ? "1" : "0"); }, []);
  return { size, latin, arti, setSize, setLatin, setArti };
}
