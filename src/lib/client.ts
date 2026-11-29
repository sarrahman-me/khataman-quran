"use client";
// Penyimpanan di perangkat (aman jika localStorage kosong/gagal) dan pemanggil API.
import type { PublicView } from "./core";

const mem = new Map<string, string>();
export const store = {
  get(k: string): string | null {
    try {
      const v = window.localStorage.getItem(k);
      return v ?? mem.get(k) ?? null;
    } catch {
      return mem.get(k) ?? null;
    }
  },
  set(k: string, v: string): boolean {
    mem.set(k, v);
    try {
      window.localStorage.setItem(k, v);
      return true;
    } catch {
      return false;
    }
  },
  del(k: string) {
    mem.delete(k);
    try {
      window.localStorage.removeItem(k);
    } catch {
      /* abaikan */
    }
  },
};

function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function deviceToken(): string {
  let t = store.get("kk:device");
  if (!t || t.length < 16) {
    t = randomHex(16);
    store.set("kk:device", t);
  }
  return t;
}
export const storageWorks = (): boolean => {
  try {
    window.localStorage.setItem("kk:t", "1");
    window.localStorage.removeItem("kk:t");
    return true;
  } catch {
    return false;
  }
};

export const getName = () => store.get("kk:name") ?? "";
export const setName = (n: string) => store.set("kk:name", n);

export type Recent = { id: string; nama: string; judul?: string; admin?: string; at: number };
export function recents(): Recent[] {
  try {
    return JSON.parse(store.get("kk:recent") ?? "[]") as Recent[];
  } catch {
    return [];
  }
}
export function remember(r: Recent) {
  const list = recents().filter((x) => x.id !== r.id);
  const old = recents().find((x) => x.id === r.id);
  list.unshift({ ...r, admin: r.admin ?? old?.admin });
  store.set("kk:recent", JSON.stringify(list.slice(0, 20)));
}
export function forget(id: string) {
  store.set("kk:recent", JSON.stringify(recents().filter((x) => x.id !== id)));
}

export type ApiResult =
  | { ok: true; view: PublicView; unchanged?: false }
  | { ok: true; unchanged: true }
  | { ok: false; kind: "network" | "server"; message: string; view?: PublicView; code?: string };

async function call(url: string, init: RequestInit): Promise<ApiResult> {
  let res: Response;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 15000);
    res = await fetch(url, { ...init, signal: ctl.signal, cache: "no-store" });
    clearTimeout(t);
  } catch {
    return { ok: false, kind: "network", message: "Tidak bisa tersambung ke internet. Perubahan belum tersimpan." };
  }
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* bukan JSON */
  }
  if (res.ok) {
    if (data.unchanged) return { ok: true, unchanged: true };
    return { ok: true, view: data as unknown as PublicView };
  }
  return {
    ok: false, kind: "server", code: data.error as string | undefined,
    message: (data.message as string) || "Terjadi kesalahan. Coba lagi sebentar lagi.",
    view: data.view as PublicView | undefined,
  };
}

export function fetchView(id: string, rev: number | undefined, admin?: string) {
  const headers: Record<string, string> = { "x-device": deviceToken() };
  if (admin) headers["x-admin"] = admin;
  return call(`/api/khataman/${id}${rev ? `?rev=${rev}` : ""}`, { headers });
}

export function act(id: string, body: Record<string, unknown>, admin?: string) {
  return call(`/api/khataman/${id}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, device: deviceToken(), adminToken: admin }),
  });
}

export async function createKhataman(body: Record<string, unknown>): Promise<{ ok: true; id: string; adminToken: string } | { ok: false; message: string }> {
  try {
    const res = await fetch("/api/khataman", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (res.ok) return { ok: true, id: data.id, adminToken: data.adminToken };
    return { ok: false, message: data.message ?? "Gagal membuat khataman." };
  } catch {
    return { ok: false, message: "Tidak bisa tersambung ke internet. Coba lagi." };
  }
}

export function adminTokenFromHash(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const h = window.location.hash.replace(/^#/, "");
  return h.length > 10 ? h : undefined;
}
