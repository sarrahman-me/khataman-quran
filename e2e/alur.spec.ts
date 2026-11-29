import { expect, test, type Browser } from "@playwright/test";

// Dua "HP" terpisah (konteks browser sendiri-sendiri = penyimpanan perangkat sendiri-sendiri).
async function hp(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}

test("alur lengkap: buat, ambil dari dua HP, baca, tandai selesai, urungkan", async ({ browser, request }) => {
  const admin = await hp(browser);
  const a = admin.page;

  // Buat khataman
  await a.goto("/");
  await a.getByRole("link", { name: "Buat khataman baru" }).click();
  await expect(a.getByRole("heading", { name: "Buat khataman baru" })).toBeVisible();
  await a.getByText("Almarhumah").first().click();
  await a.getByLabel("Nama almarhumah").fill("UJI Coba");
  await a.getByLabel("Binti").fill("Ayah Uji");
  await expect(a.getByText("Khataman Al-Qur'an untuk almarhumah UJI Coba binti Ayah Uji")).toBeVisible();
  await a.getByRole("button", { name: "Buat khataman" }).click();
  await expect(a.getByRole("heading", { name: "Khataman sudah dibuat" })).toBeVisible();
  const adminHref = await a.getByRole("link", { name: "Buka halaman khataman" }).getAttribute("href");
  const id = adminHref!.match(/\/k\/([a-z0-9]+)\//)![1]!;
  await a.screenshot({ path: "test-results/01-dibuat.png", fullPage: true });

  // HP peserta: ambil juz yang ditawarkan
  const peserta = await hp(browser);
  const p = peserta.page;
  await p.goto(`/k/${id}`);
  await expect(p.getByRole("heading", { name: "almarhumah UJI Coba binti Ayah Uji" })).toBeVisible();
  await p.screenshot({ path: "test-results/02-peserta-awal.png", fullPage: true });
  await p.getByRole("button", { name: "Ambil Juz 1" }).click();
  const sheet = p.getByRole("dialog");
  await expect(sheet.getByRole("button", { name: "Ambil Juz 1" })).toBeDisabled(); // nama belum diisi
  await sheet.getByLabel("Nama Anda").fill("Budi");
  await sheet.getByRole("button", { name: "Ambil Juz 1" }).click();
  await expect(p.getByText("Juz 1 sudah tercatat atas nama Budi")).toBeVisible();
  await p.screenshot({ path: "test-results/03-juz-diambil.png" });

  // HP admin melihat juz itu sudah diambil, dan tidak bisa mengambilnya
  await a.goto(adminHref!);
  await expect(a.getByRole("button", { name: /Juz 1, Sedang dibaca, Budi/ })).toBeVisible({ timeout: 15_000 });
  await a.getByRole("button", { name: /Juz 1, Sedang dibaca/ }).click();
  await expect(a.getByRole("dialog").getByText("Sedang dibaca oleh Budi.")).toBeVisible();
  await expect(a.getByRole("dialog").getByRole("button", { name: "Ambil Juz 1" })).toHaveCount(0);
  await a.keyboard.press("Escape");

  // Peserta membaca lalu menandai selesai dari bar bawah
  await p.getByRole("link", { name: "Mulai baca sekarang" }).click();
  await expect(p.getByText("Al-Fatihah").first()).toBeVisible();
  await p.getByRole("button", { name: "Pengaturan bacaan: ukuran huruf, latin, arti, tampilan" }).click();
  await p.getByRole("button", { name: "Perbesar huruf" }).click();
  await expect(p.getByText("115%")).toBeVisible();
  await p.getByRole("dialog").getByText("Tutup", { exact: true }).click();
  await p.screenshot({ path: "test-results/04-pembaca.png" });
  await p.getByRole("button", { name: "Tandai Juz 1 selesai" }).click();
  await p.getByRole("button", { name: "Ya, sudah selesai" }).click();
  await expect(p.getByText("Juz 1 sudah ditandai selesai")).toBeVisible();
  await p.screenshot({ path: "test-results/05-selesai.png" });

  // Urungkan, lalu kembali ke daftar
  await p.getByRole("button", { name: "Salah tekan? Urungkan" }).click();
  await expect(p.getByRole("button", { name: "Tandai Juz 1 selesai" })).toBeVisible();
  await p.getByRole("link", { name: "Kembali ke daftar juz" }).first().click();
  await expect(p.getByRole("heading", { name: "Juz yang sedang Anda baca" })).toBeVisible();

  // Admin mencatat juz atas nama orang lain
  await a.getByRole("button", { name: /Juz 2, Kosong/ }).click();
  const d = a.getByRole("dialog");
  await d.getByText("Bantuan admin").click();
  await d.getByLabel("Atas nama").fill("Nenek");
  await d.getByRole("button", { name: "Catat sudah selesai" }).click();
  await expect(a.getByRole("button", { name: /Juz 2, Selesai, Nenek/ })).toBeVisible();
  await expect(a.getByText("dari 30 juz selesai")).toBeVisible();

  // Mode gelap
  await a.getByRole("button", { name: "Ganti ke tampilan gelap" }).click();
  await a.screenshot({ path: "test-results/06-admin-gelap.png", fullPage: true });

  await admin.ctx.close();
  await peserta.ctx.close();
  // Bersihkan: arsipkan khataman uji (aman bila dijalankan ke produksi)
  const token = adminHref!.split("#")[1];
  await request.post(`/api/khataman/${id}`, { data: { aksi: "arsip", adminToken: token, device: "z".repeat(32) } });
});

test("link salah menampilkan pesan yang jelas", async ({ page }) => {
  await page.goto("/k/zzzzzzzzzzzzzzzz");
  await expect(page.getByRole("heading", { name: "Khataman tidak ditemukan" })).toBeVisible();
  await page.goto("/halaman-yang-tidak-ada");
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});
