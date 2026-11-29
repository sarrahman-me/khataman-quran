import { expect, test } from "@playwright/test";

// Tanpa membuat data: halaman bacaan dan layar sempit.
test.describe("layar HP kecil (320px)", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const path of ["/", "/buat", "/juz", "/juz/30", "/yasin", "/doa"]) {
    test(`tidak ada geser ke samping di ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `test-results/kecil${path.replace(/\//g, "_") || "_"}.png` });
    });
  }
});

test("juz 30: banyak surah, lompat surah, lanjut dari posisi terakhir", async ({ page }) => {
  await page.goto("/juz/30");
  const nav = page.getByRole("navigation", { name: "Surah di juz ini" });
  await expect(nav.getByRole("button")).toHaveCount(37);
  await nav.getByRole("button", { name: /^An-Nas / }).click();
  await page.waitForTimeout(3500); // posisi disimpan tiap 3 detik
  await page.reload();
  await expect(page.getByText("Terakhir Anda membaca sampai")).toBeVisible();
  await expect(page.getByText(/An-Nas ayat \d+|Al-Falaq ayat \d+/)).toBeVisible();
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(page.locator("#s-114")).toBeInViewport();
  await page.goto("/juz/1");
  await expect(page.getByRole("link", { name: /Kembali ke daftar juz/ })).toHaveAttribute("href", "/juz");
});

test("pengaturan bacaan tersimpan dan berlaku di Yasin dan doa", async ({ page }) => {
  await page.goto("/juz/2");
  await page.getByRole("button", { name: /Pengaturan bacaan/ }).click();
  await page.getByRole("switch", { name: /Tulisan latin/ }).click();
  await page.getByRole("dialog").getByText("Tutup", { exact: true }).click();
  await page.goto("/yasin");
  await expect(page.getByText("Yā Sīn.").first()).toBeVisible(); // arti tetap tampil
  await expect(page.getByText("Yā sīn.", { exact: true })).toHaveCount(0); // latin tersembunyi
  await page.goto("/doa");
  await expect(page.getByRole("group", { name: "Doa ini untuk" })).toBeVisible();
  await page.getByText("Almarhumah (perempuan)").click();
  await expect(page.getByRole("heading", { name: "Doa untuk almarhumah" }).first()).toBeAttached();
});
