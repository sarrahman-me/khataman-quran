import { describe, it, expect, beforeEach } from "vitest";
import { FileStore } from "../src/lib/store";
import { createKhataman, perform, getView } from "../src/lib/service";
import { summarize, isKhatam, rekap, namaLengkap, juzStatus } from "../src/lib/core";

let store: FileStore;
let id: string;
let adminToken: string;
const dev = (n: number) => `device-${String(n).padStart(20, "0")}`;
const base = { kode: "kode-uji", nama: "Akmal Sanjaya", gender: "L", binBinti: "Amirullah" };

beforeEach(async () => {
  store = new FileStore(false);
  const r = await createKhataman(base, "kode-uji", store);
  if (!r.ok) throw new Error(r.message);
  id = r.id;
  adminToken = r.adminToken;
});

describe("logika status juz dan rekap", () => {
  it("menghitung ringkasan dan status", () => {
    const e = { "1": { state: "done" as const }, "2": { state: "reading" as const } };
    expect(summarize(e)).toEqual({ done: 1, reading: 1, available: 28 });
    expect(juzStatus(e, 3)).toBe("available");
    expect(isKhatam(e)).toBe(false);
  });
  it("rekap memakai ✅ ⏳ ⬜", () => {
    const t = rekap({ nama: "Siti", gender: "P", binBinti: "Ahmad", round: 1 }, { "1": { state: "done", name: "Budi" }, "2": { state: "reading", name: "Ani" } });
    expect(t).toContain("almarhumah Siti binti Ahmad");
    expect(t).toContain("✅ Juz 1 - Budi");
    expect(t).toContain("⏳ Juz 2 - Ani");
    expect(t).toContain("⬜ Juz 3");
    expect(namaLengkap({ nama: "A", gender: "L", binBinti: "" })).toBe("almarhum A");
  });
});

describe("membuat khataman", () => {
  it("menolak kode keluarga salah dan tanpa nama", async () => {
    expect((await createKhataman({ ...base, kode: "salah" }, "kode-uji", store)).ok).toBe(false);
    expect((await createKhataman({ ...base, nama: "  " }, "kode-uji", store)).ok).toBe(false);
    expect((await createKhataman(base, undefined, store)).ok).toBe(false);
  });
  it("tidak membocorkan token admin di tampilan publik", async () => {
    const v = await getView(id, dev(1), undefined, store);
    expect(JSON.stringify(v)).not.toContain("adminHash");
    expect(JSON.stringify(v)).not.toContain(adminToken);
  });
});

describe("klaim juz", () => {
  it("klaim bersamaan pada juz yang sama: tepat satu yang berhasil", async () => {
    const results = await Promise.all(
      Array.from({ length: 60 }, (_, i) => perform(id, { aksi: "ambil", juz: 5, nama: `Orang ${i}`, device: dev(i) }, store)),
    );
    expect(results.filter((r) => r.ok).length).toBe(1);
    const kalah = results.find((r) => !r.ok)!;
    expect(kalah.ok === false && kalah.status).toBe(409);
    expect(kalah.ok === false && kalah.message).toContain("baru saja diambil");
    expect(kalah.ok === false && kalah.view).toBeTruthy();
  });
  it("satu orang boleh mengambil beberapa juz; nama sama dari perangkat berbeda tidak dianggap sama", async () => {
    await perform(id, { aksi: "ambil", juz: 1, nama: "Ahmad", device: dev(1) }, store);
    await perform(id, { aksi: "ambil", juz: 2, nama: "Ahmad", device: dev(1) }, store);
    await perform(id, { aksi: "ambil", juz: 3, nama: "Ahmad", device: dev(2) }, store);
    const a = await getView(id, dev(1), undefined, store);
    const b = await getView(id, dev(2), undefined, store);
    if (!a.ok || !b.ok) throw new Error();
    expect(Object.entries(a.view.juz).filter(([, e]) => e.mine).map(([k]) => k)).toEqual(["1", "2"]);
    expect(Object.entries(b.view.juz).filter(([, e]) => e.mine).map(([k]) => k)).toEqual(["3"]);
  });
  it("hanya pemilik yang bisa batal/selesai; selain itu ditolak", async () => {
    await perform(id, { aksi: "ambil", juz: 7, nama: "Ani", device: dev(1) }, store);
    const x = await perform(id, { aksi: "batal", juz: 7, device: dev(2) }, store);
    expect(x.ok).toBe(false);
    const y = await perform(id, { aksi: "selesai", juz: 7, device: dev(2) }, store);
    expect(y.ok).toBe(false);
    expect((await perform(id, { aksi: "batal", juz: 7, device: dev(1) }, store)).ok).toBe(true);
  });
  it("selesai bisa diurungkan; juz selesai tidak bisa dibatalkan biasa", async () => {
    await perform(id, { aksi: "ambil", juz: 9, nama: "Ani", device: dev(1) }, store);
    await perform(id, { aksi: "selesai", juz: 9, device: dev(1) }, store);
    expect((await perform(id, { aksi: "batal", juz: 9, device: dev(1) }, store)).ok).toBe(false);
    const u = await perform(id, { aksi: "urungSelesai", juz: 9, device: dev(1) }, store);
    expect(u.ok && u.view.juz["9"]!.state).toBe("reading");
  });
  it("validasi nomor juz dan nama", async () => {
    expect((await perform(id, { aksi: "ambil", juz: 31, nama: "A", device: dev(1) }, store)).ok).toBe(false);
    expect((await perform(id, { aksi: "ambil", juz: 0, nama: "A", device: dev(1) }, store)).ok).toBe(false);
    expect((await perform(id, { aksi: "ambil", juz: 1, nama: "", device: dev(1) }, store)).ok).toBe(false);
    expect((await perform(id, { aksi: "ambil", juz: 1, nama: "A", device: "pendek" }, store)).ok).toBe(false);
  });
});

describe("admin, khatam, putaran", () => {
  it("aksi admin ditolak tanpa token yang benar", async () => {
    expect((await perform(id, { aksi: "tutup" }, store)).ok).toBe(false);
    expect((await perform(id, { aksi: "tutup", adminToken: "salah-salah-salah" }, store)).ok).toBe(false);
    expect((await perform(id, { aksi: "adminLepas", juz: 1, adminToken: "x".repeat(43) }, store)).ok).toBe(false);
  });
  it("admin menandai atas nama orang lain, melepas, menutup (klaim ditolak saat ditutup)", async () => {
    const r = await perform(id, { aksi: "adminAmbil", juz: 4, nama: "Pak Haji", selesai: true, adminToken }, store);
    expect(r.ok && r.view.juz["4"]).toMatchObject({ state: "done", name: "Pak Haji" });
    await perform(id, { aksi: "adminLepas", juz: 4, adminToken }, store);
    const v = await getView(id, undefined, adminToken, store);
    expect(v.ok && v.view.juz["4"]).toBeFalsy();
    await perform(id, { aksi: "tutup", adminToken }, store);
    expect((await perform(id, { aksi: "ambil", juz: 1, nama: "A", device: dev(1) }, store)).ok).toBe(false);
    await perform(id, { aksi: "buka", adminToken }, store);
    expect((await perform(id, { aksi: "ambil", juz: 1, nama: "A", device: dev(1) }, store)).ok).toBe(true);
  });
  it("30 juz selesai = khatam; putaran baru mengosongkan juz", async () => {
    expect((await perform(id, { aksi: "putaranBaru", adminToken }, store)).ok).toBe(false);
    for (let n = 1; n <= 30; n++) await perform(id, { aksi: "adminAmbil", juz: n, nama: `P${n}`, selesai: true, adminToken }, store);
    const v = await getView(id, undefined, undefined, store);
    expect(v.ok && isKhatam(v.view.juz)).toBe(true);
    const r = await perform(id, { aksi: "putaranBaru", adminToken }, store);
    expect(r.ok && r.view.meta.round).toBe(2);
    expect(r.ok && Object.keys(r.view.juz).length).toBe(0);
  });
  it("khataman yang diarsipkan tidak bisa dibuka lagi", async () => {
    await perform(id, { aksi: "arsip", adminToken }, store);
    const v = await getView(id, undefined, undefined, store);
    expect(v.ok).toBe(false);
  });
  it("id sembarang ditolak", async () => {
    const v = await getView("../etc/passwd", undefined, undefined, store);
    expect(v.ok).toBe(false);
  });
});
