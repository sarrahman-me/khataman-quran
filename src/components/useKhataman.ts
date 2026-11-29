"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { namaLengkap, type PublicView } from "@/lib/core";
import { act, adminTokenFromHash, fetchView, remember, type ApiResult } from "@/lib/client";

export type LoadState = "loading" | "ready" | "notfound" | "offline" | "error";

/** Memuat khataman, memperbarui otomatis tiap 12 detik dan saat tab dibuka kembali. */
export function useKhataman(id: string, wantAdmin = false) {
  const [view, setView] = useState<PublicView | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(0);
  // undefined = belum dibaca dari URL; "" = tidak ada token
  const [admin, setAdmin] = useState<string | undefined>(undefined);
  const rev = useRef<number | undefined>(undefined);
  const busy = useRef(false);

  useEffect(() => {
    setAdmin(wantAdmin ? (adminTokenFromHash() ?? "") : "");
  }, [wantAdmin]);

  const apply = useCallback(
    (v: PublicView, token?: string) => {
      rev.current = v.rev;
      setView(v);
      setState("ready");
      setOffline(false);
      setUpdatedAt(Date.now());
      remember({ id, nama: v.meta.nama, judul: namaLengkap(v.meta), admin: v.isAdmin && token ? token : undefined, at: Date.now() });
    },
    [id],
  );

  const refresh = useCallback(async () => {
    if (busy.current || admin === undefined) return;
    const r = await fetchView(id, rev.current, admin || undefined);
    if (r.ok) {
      if (!r.unchanged) apply(r.view, admin);
      else {
        setOffline(false);
        setUpdatedAt(Date.now());
      }
      return;
    }
    if (r.kind === "network") {
      setOffline(true);
      setState((s) => (s === "loading" ? "offline" : s));
    } else if (r.code === "not_found") setState("notfound");
    else setState((s) => (s === "loading" ? "error" : s));
  }, [id, admin, apply]);

  useEffect(() => {
    if (admin === undefined) return;
    refresh();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 12000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    const onOnline = () => refresh();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
    };
  }, [refresh, admin]);

  /** Kirim aksi ke server. Tampilan baru HANYA berubah setelah server menjawab berhasil. */
  const perform = useCallback(
    async (body: Record<string, unknown>): Promise<ApiResult> => {
      busy.current = true;
      try {
        const r = await act(id, body, admin || undefined);
        if (r.ok && !r.unchanged) apply(r.view, admin);
        else if (!r.ok && r.view) apply(r.view, admin);
        else if (!r.ok && r.kind === "network") setOffline(true);
        return r;
      } finally {
        busy.current = false;
      }
    },
    [id, admin, apply],
  );

  return { view, state, offline, updatedAt, admin: admin || undefined, refresh, perform };
}
