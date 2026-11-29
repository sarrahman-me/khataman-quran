import { expect, test, type APIRequestContext, type Browser } from "@playwright/test";

// Kasus tepi di tampilan. Setiap khataman uji diarsipkan di akhir (aman dijalankan ke produksi).
const dibuat: { id: string; admin: string }[] = [];
const dev = (c: string) => c.repeat(32);

async function buat(request: APIRequestContext, nama: string, gender: "L" | "P" = "L") {
  const r = await request.post("/api/khataman", { data: { nama, gender, binBinti: "Uji" } });
  expect(r.ok()).toBeTruthy();
  const j = await r.json();
  dibuat.push({ id: j.id, admin: j.adminToken });
  return { id: j.id as string, admin: j.adminToken as string };
}
const aksi = (request: APIRequestContext, id: string, data: Record<string, unknown>) => request.post(`/api/khataman/${id}`, { data });

async function hp(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}

test.afterAll(async ({ request }) => {
  for (const k of dibuat) await aksi(request, k.id, { aksi: "arsip", adminToken: k.admin, device: dev("z") });
});

test("dua HP membuka juz yang sama: yang kalah dapat pesan jelas", async ({ browser, request }) => {
  const k = await buat(request, "UJI Rebutan");
  const A = await hp(browser);
  const Bb = await hp(browser);
  for (const x of [A.page, Bb.page]) {
    await x.goto(`/k/${k.id}`);
    await x.getByRole("button", { name: "Ambil Juz 1" }).click();
  }
  await Bb.page.getByRole("dialog").getByLabel("Nama Anda").fill("Cepat");
  await Bb.page.getByRole("dialog").getByRole("button", { name: "Ambil Juz 1" }).click();
  await expect(Bb.page.getByText("Juz 1 sudah tercatat atas nama Cepat")).toBeVisible();

  await A.page.getByRole("dialog").getByLabel("Nama Anda").fill("Lambat");
  await A.page.getByRole("dialog").getByRole("button", { name: "Ambil Juz 1" }).click();
  await expect(A.page.getByRole("dialog").getByText(/Juz 1 baru saja diambil oleh Cepat/)).toBeVisible();
  await expect(A.page.getByRole("dialog").getByText("Sedang dibaca oleh Cepat.")).toBeVisible();
  await A.page.screenshot({ path: "test-results/tepi-rebutan.png" });
  await A.page.keyboard.press("Escape");
  // Ajakan utama sekarang menawarkan juz kosong berikutnya
  await expect(A.page.getByRole("button", { name: "Ambil Juz 2" })).toBeVisible();
  await A.ctx.close();
  await Bb.ctx.close();
});

test("nama berisi kode tampil sebagai teks biasa", async ({ page, request }) => {
  const k = await buat(request, `UJI <img src=x onerror="window.__xss=1"> "kutip"`);
  let dialog = false;
  page.on("dialog", () => { dialog = true; });
  await page.goto(`/k/${k.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(`<img src=x`);
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  expect(dialog).toBe(false);
});

test("khataman ditutup: tidak bisa ambil, tetap bisa baca", async ({ page, request }) => {
  const k = await buat(request, "UJI Ditutup");
  await aksi(request, k.id, { aksi: "tutup", adminToken: k.admin, device: dev("z") });
  await page.goto(`/k/${k.id}`);
  await expect(page.getByText("sedang ditutup oleh admin")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ambil Juz/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Juz 4, Kosong/ }).click();
  await expect(page.getByRole("dialog").getByText("Khataman sedang ditutup")).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "Lihat bacaan Juz 4" }).click();
  await expect(page.getByText("An-Nisa'").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Ambil juz ini" })).toHaveCount(0);
});

test("khatam: perayaan, peserta tidak bisa memulai putaran, admin bisa", async ({ browser, request }) => {
  test.setTimeout(180_000);
  const k = await buat(request, "UJI Khatam", "P");
  for (let n = 1; n <= 30; n++) await aksi(request, k.id, { aksi: "adminAmbil", juz: n, nama: `Keluarga ${n}`, selesai: true, adminToken: k.admin, device: dev("z") });
  const P = await hp(browser);
  await P.page.goto(`/k/${k.id}`);
  await expect(P.page.getByRole("heading", { name: "Alhamdulillah, khatam 30 juz" })).toBeVisible();
  await expect(P.page.getByRole("button", { name: "Mulai putaran berikutnya" })).toHaveCount(0);
  await P.page.screenshot({ path: "test-results/tepi-khatam.png", fullPage: true });

  const A = await hp(browser);
  await A.page.goto(`/k/${k.id}/admin#${k.admin}`);
  await A.page.getByRole("button", { name: "Mulai putaran berikutnya" }).click();
  await A.page.getByRole("button", { name: "Ya, mulai putaran baru" }).click();
  await expect(A.page.getByText("Putaran ke-2")).toBeVisible();
  await expect(A.page.getByRole("button", { name: "Ambil Juz 1" })).toBeVisible();
  // Peserta ikut berubah otomatis (pembaruan berkala)
  await expect(P.page.getByText("Putaran ke-2")).toBeVisible({ timeout: 20_000 });
  await P.ctx.close();
  await A.ctx.close();
});

test("internet putus: peringatan muncul dan perubahan tidak hilang diam-diam", async ({ browser, request }) => {
  const k = await buat(request, "UJI Offline");
  const { ctx, page } = await hp(browser);
  await page.goto(`/k/${k.id}`);
  await page.getByRole("button", { name: "Ambil Juz 1" }).click();
  await ctx.setOffline(true);
  await page.getByRole("dialog").getByLabel("Nama Anda").fill("Tanpa Sinyal");
  await page.getByRole("dialog").getByRole("button", { name: "Ambil Juz 1" }).click();
  await expect(page.getByRole("dialog").getByText(/Tidak bisa tersambung ke internet/)).toBeVisible();
  await expect(page.getByText("Tidak tersambung ke internet.")).toBeVisible();
  await page.screenshot({ path: "test-results/tepi-offline.png" });
  await ctx.setOffline(false);
  await page.getByRole("dialog").getByRole("button", { name: "Ambil Juz 1" }).click();
  await expect(page.getByText("Juz 1 sudah tercatat atas nama Tanpa Sinyal")).toBeVisible();
  await ctx.close();
});

test("HP lain melihat juz orang lain di pembaca; nama tersimpan; ganti nama", async ({ browser, request }) => {
  const k = await buat(request, "UJI Pembaca");
  await aksi(request, k.id, { aksi: "ambil", juz: 2, nama: "Bu Ani", device: dev("q") });
  const { ctx, page } = await hp(browser);
  await page.goto(`/k/${k.id}/juz/2`);
  await expect(page.getByText(/Sedang dibaca oleh/)).toBeVisible();
  await expect(page.getByText("Bu Ani")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tandai Juz 2 selesai/ })).toHaveCount(0);

  // Ambil juz kosong langsung dari pembaca, lalu nama diingat di halaman khataman
  await page.goto(`/k/${k.id}/juz/3`);
  await page.getByRole("button", { name: "Ambil juz ini" }).click();
  await page.getByRole("dialog").getByLabel("Nama Anda").fill("Pak Budi");
  await page.getByRole("dialog").getByRole("button", { name: "Ambil Juz 3" }).click();
  await expect(page.getByRole("dialog").getByText("Juz 3 sudah tercatat atas nama Pak Budi")).toBeVisible();
  await page.getByRole("button", { name: "Mulai baca sekarang" }).click();
  await expect(page.getByRole("button", { name: "Tandai Juz 3 selesai" })).toBeVisible();
  await page.goto(`/k/${k.id}`);
  await expect(page.getByText("Nama Anda:")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Juz yang sedang Anda baca" })).toBeVisible();
  // Juz kedua tidak menanyakan nama lagi
  await page.getByRole("button", { name: /Juz 4, Kosong/ }).click();
  await expect(page.getByRole("dialog").getByText("Atas nama")).toBeVisible();
  await expect(page.getByRole("dialog").getByLabel("Nama Anda")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ganti nama" }).click();
  await page.getByRole("dialog").getByLabel("Nama Anda").fill("Budi S.");
  await page.getByRole("dialog").getByRole("button", { name: "Simpan nama" }).click();
  await expect(page.getByText("Budi S.").first()).toBeVisible();
  // Muat ulang: tetap dikenali sebagai pemilik Juz 3
  await page.reload();
  await expect(page.getByRole("button", { name: /Juz 3, Sedang dibaca, juz Anda/ })).toBeVisible();
  await ctx.close();
});

test("link admin salah, rekap WhatsApp, pratinjau link, lalu arsip", async ({ browser, request }) => {
  const k = await buat(request, "UJI Umum");
  await aksi(request, k.id, { aksi: "adminAmbil", juz: 1, nama: "Ani", selesai: true, adminToken: k.admin, device: dev("z") });
  await aksi(request, k.id, { aksi: "ambil", juz: 2, nama: "Budi", device: dev("q") });

  // Pratinjau link (Open Graph) untuk WhatsApp
  const html = await (await request.get(`/k/${k.id}`)).text();
  expect(html).toContain("Khataman untuk almarhum UJI Umum bin Uji");
  expect(html).toMatch(/property="og:image"/);
  const og = await request.get(`/k/${k.id}/opengraph-image`);
  expect(og.ok()).toBeTruthy();
  expect(og.headers()["content-type"]).toContain("image/png");

  const ctx = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();

  // Link admin salah
  await page.goto(`/k/${k.id}/admin#tokenyangsalahsekali123`);
  await expect(page.getByText("Link admin ini tidak lengkap atau salah")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Pengaturan admin/ })).toHaveCount(0);

  // Rekap
  await page.getByRole("button", { name: "Salin rekap untuk grup" }).click();
  await expect(page.getByText("Rekap sudah disalin")).toBeVisible();
  const t = await page.evaluate(() => navigator.clipboard.readText());
  expect(t).toContain("✅ Juz 1 - Ani");
  expect(t).toContain("⏳ Juz 2 - Budi");
  expect(t).toContain("⬜ Juz 3");
  expect(t).toContain(`/k/${k.id}`);

  // Arsip: halaman yang masih terbuka ikut berubah, link tidak bisa dibuka lagi
  await aksi(request, k.id, { aksi: "arsip", adminToken: k.admin, device: dev("z") });
  await page.goto(`/k/${k.id}`);
  await expect(page.getByRole("heading", { name: "Khataman tidak ditemukan" })).toBeVisible();
  await ctx.close();
});
