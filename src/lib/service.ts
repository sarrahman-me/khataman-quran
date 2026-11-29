// Aturan bisnis di sisi server: semua validasi dan otorisasi ada di sini.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getStore, type Store } from "./store";
import {
  JUZ_COUNT, LIMITS, bersihkan, isKhatam,
  type Entry, type Gender, type Meta, type PublicView, type PublicEntry,
} from "./core";

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
export const hashToken = sha;

function safeEq(a: string, b: string): boolean {
  const x = Buffer.from(sha(a), "hex");
  const y = Buffer.from(sha(b), "hex");
  return timingSafeEqual(x, y);
}

const ALPHABET = "abcdefghjkmnpqrstvwxyz23456789"; // tanpa huruf/angka yang mudah tertukar
export function randomId(len = 16): string {
  const bytes = randomBytes(len);
  let s = "";
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return s;
}

export type Fail = { ok: false; status: number; code: string; message: string; view?: PublicView };
export type Ok<T> = { ok: true } & T;
const fail = (status: number, code: string, message: string, view?: PublicView): Fail => ({ ok: false, status, code, message, view });

export const validId = (id: unknown): id is string => typeof id === "string" && /^[a-z0-9]{16}$/.test(id);
const validDevice = (d: unknown): d is string => typeof d === "string" && d.length >= 16 && d.length <= 100;

export async function createKhataman(
  input: Record<string, unknown>,
  familyCode: string | undefined,
  store: Store = getStore(),
): Promise<Ok<{ id: string; adminToken: string }> | Fail> {
  if (!familyCode) return fail(503, "no_family_code", "Kode keluarga belum diatur di server.");
  if (typeof input.kode !== "string" || !safeEq(input.kode.trim(), familyCode)) return fail(403, "bad_code", "Kode keluarga salah. Tanyakan ke anggota keluarga yang membuat aplikasi ini.");
  const nama = bersihkan(input.nama, LIMITS.nama);
  if (!nama) return fail(400, "nama", "Nama almarhum/almarhumah harus diisi.");
  const gender: Gender = input.gender === "P" ? "P" : "L";
  const tgl = (v: unknown) => {
    const s = bersihkan(v, LIMITS.tanggal);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined;
  };
  const id = randomId(16);
  const adminToken = randomBytes(32).toString("base64url");
  const meta: Meta = {
    id, nama, gender,
    binBinti: bersihkan(input.binBinti, LIMITS.binBinti),
    wafat: tgl(input.wafat), target: tgl(input.target),
    catatan: bersihkan(input.catatan, LIMITS.catatan) || undefined,
    round: 1, status: "open", adminHash: sha(adminToken), createdAt: Date.now(),
  };
  if (!(await store.createMeta(meta))) return fail(500, "dup", "Gagal membuat khataman, coba lagi.");
  await store.bump(id);
  return { ok: true, id, adminToken };
}

export function authAdmin(meta: Meta, token: unknown): boolean {
  if (typeof token !== "string" || token.length < 10 || token.length > 200) return false;
  return timingSafeEqual(Buffer.from(sha(token), "hex"), Buffer.from(meta.adminHash, "hex"));
}

export async function getView(id: string, device: string | undefined, adminToken: string | undefined, store: Store = getStore()): Promise<Ok<{ view: PublicView }> | Fail> {
  if (!validId(id)) return fail(404, "not_found", "Khataman tidak ditemukan.");
  const meta = await store.getMeta(id);
  if (!meta || meta.status === "archived") return fail(404, "not_found", "Khataman tidak ditemukan.");
  const [entries, rev] = await Promise.all([store.getJuz(id, meta.round), store.getRev(id)]);
  const me = device && validDevice(device) ? sha(device) : null;
  const juz: Record<string, PublicEntry> = {};
  for (const [k, e] of Object.entries(entries)) {
    juz[k] = { state: e.state, name: e.name, mine: !!me && e.device === me, claimedAt: e.claimedAt, doneAt: e.doneAt };
  }
  const { adminHash: _omit, ...pub } = meta;
  void _omit;
  return { ok: true, view: { meta: pub, juz, rev, isAdmin: authAdmin(meta, adminToken) } };
}

export type Aksi =
  | "ambil" | "selesai" | "batal" | "urungSelesai"
  | "adminAmbil" | "adminSelesai" | "adminLepas"
  | "putaranBaru" | "tutup" | "buka" | "arsip" | "edit";

const num = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= JUZ_COUNT ? v : null);

export async function perform(
  id: string,
  body: Record<string, unknown>,
  store: Store = getStore(),
): Promise<Ok<{ view: PublicView }> | Fail> {
  if (!validId(id)) return fail(404, "not_found", "Khataman tidak ditemukan.");
  const meta = await store.getMeta(id);
  if (!meta || meta.status === "archived") return fail(404, "not_found", "Khataman tidak ditemukan.");
  const aksi = body.aksi as Aksi;
  const device = typeof body.device === "string" ? body.device : undefined;
  const admin = authAdmin(meta, body.adminToken);
  const snapshot = async () => {
    const v = await getView(id, device, typeof body.adminToken === "string" ? body.adminToken : undefined, store);
    return v.ok ? v.view : undefined;
  };
  const done = async (): Promise<Ok<{ view: PublicView }>> => {
    await store.bump(id);
    return { ok: true, view: (await snapshot())! };
  };

  const ADMIN_ONLY: Aksi[] = ["adminAmbil", "adminSelesai", "adminLepas", "putaranBaru", "tutup", "buka", "arsip", "edit"];
  if (ADMIN_ONLY.includes(aksi) && !admin) return fail(403, "forbidden", "Hanya admin yang bisa melakukan ini.");

  switch (aksi) {
    case "ambil": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      if (!validDevice(device)) return fail(400, "device", "Perangkat tidak dikenali. Muat ulang halaman.");
      const name = bersihkan(body.nama, LIMITS.name);
      if (!name) return fail(400, "nama", "Isi nama Anda dulu.");
      if (meta.status !== "open") return fail(409, "closed", "Khataman ini sudah ditutup.", await snapshot());
      const e: Entry = { state: "reading", name, device: sha(device), claimedAt: Date.now() };
      if (!(await store.claim(id, meta.round, n, e))) {
        const cur = (await store.getJuz(id, meta.round))[String(n)];
        const siapa = cur ? ` oleh ${cur.name}` : "";
        return fail(409, "taken", `Juz ${n} baru saja diambil${siapa}. Silakan pilih juz lain.`, await snapshot());
      }
      return done();
    }
    case "selesai": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      const cur = (await store.getJuz(id, meta.round))[String(n)];
      if (!cur) return fail(409, "empty", `Juz ${n} belum diambil.`, await snapshot());
      const mine = validDevice(device) && cur.device === sha(device);
      if (!mine && !admin) return fail(403, "forbidden", "Juz ini diambil orang lain.", await snapshot());
      if (cur.state === "done") return done(); // sudah selesai: tidak apa-apa
      await store.setJuz(id, meta.round, n, { ...cur, state: "done", doneAt: Date.now() });
      return done();
    }
    case "urungSelesai": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      const cur = (await store.getJuz(id, meta.round))[String(n)];
      if (!cur) return fail(409, "empty", `Juz ${n} sudah dilepas.`, await snapshot());
      const mine = validDevice(device) && cur.device === sha(device);
      if (!mine && !admin) return fail(403, "forbidden", "Juz ini diambil orang lain.", await snapshot());
      await store.setJuz(id, meta.round, n, { ...cur, state: "reading", doneAt: undefined });
      return done();
    }
    case "batal": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      const cur = (await store.getJuz(id, meta.round))[String(n)];
      if (!cur) return done();
      const mine = validDevice(device) && cur.device === sha(device);
      if (!mine) return fail(403, "forbidden", "Hanya yang mengambil juz ini yang bisa membatalkan. Minta bantuan admin jika perlu.", await snapshot());
      if (cur.state === "done") return fail(409, "is_done", "Juz ini sudah ditandai selesai.", await snapshot());
      await store.delJuz(id, meta.round, n);
      return done();
    }
    case "adminAmbil": {
      const n = num(body.juz);
      const name = bersihkan(body.nama, LIMITS.name);
      if (!n || !name) return fail(400, "input", "Nomor juz dan nama harus diisi.");
      const state = body.selesai === true ? "done" : "reading";
      const now = Date.now();
      const e: Entry = { state, name, device: "admin", claimedAt: now, doneAt: state === "done" ? now : undefined, byAdmin: true };
      if (!(await store.claim(id, meta.round, n, e))) return fail(409, "taken", `Juz ${n} sudah ada yang mengambil. Lepas dulu jika ingin mengganti.`, await snapshot());
      return done();
    }
    case "adminSelesai": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      const cur = (await store.getJuz(id, meta.round))[String(n)];
      if (!cur) return fail(409, "empty", `Juz ${n} belum diambil. Gunakan "tandai atas nama".`, await snapshot());
      await store.setJuz(id, meta.round, n, { ...cur, state: "done", doneAt: cur.doneAt ?? Date.now() });
      return done();
    }
    case "adminLepas": {
      const n = num(body.juz);
      if (!n) return fail(400, "juz", "Nomor juz tidak valid.");
      await store.delJuz(id, meta.round, n);
      return done();
    }
    case "putaranBaru": {
      const entries = await store.getJuz(id, meta.round);
      if (!isKhatam(entries)) return fail(409, "not_khatam", "Putaran berikutnya baru bisa dibuka setelah 30 juz selesai.", await snapshot());
      await store.putMeta({ ...meta, round: meta.round + 1 });
      return done();
    }
    case "arsip": {
      const v = await snapshot();
      await store.putMeta({ ...meta, status: "archived" });
      await store.bump(id);
      return { ok: true, view: { ...v!, meta: { ...v!.meta, status: "archived" } } };
    }
    case "tutup":
    case "buka":
      await store.putMeta({ ...meta, status: aksi === "tutup" ? "closed" : "open" });
      return done();
    case "edit": {
      const nama = bersihkan(body.nama, LIMITS.nama);
      if (!nama) return fail(400, "nama", "Nama almarhum/almarhumah harus diisi.");
      const tgl = (v: unknown) => {
        const s = bersihkan(v, LIMITS.tanggal);
        return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined;
      };
      await store.putMeta({
        ...meta, nama, gender: body.gender === "P" ? "P" : "L",
        binBinti: bersihkan(body.binBinti, LIMITS.binBinti),
        wafat: tgl(body.wafat), target: tgl(body.target),
        catatan: bersihkan(body.catatan, LIMITS.catatan) || undefined,
      });
      return done();
    }
    default:
      return fail(400, "aksi", "Aksi tidak dikenal.");
  }
}
