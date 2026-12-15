import { test, expect } from "@playwright/test";

test.describe("Cross-Market Discovery (Journey F)", () => {
  test.skip(true, "E2E requires running dev server + seeded data");

  test("browse dairy cattle → discovery feed shows feeds + vet + insurance + financing", async ({ page }) => {
    await page.goto("/marketplace");
    await page.click("text=Dairy Cattle");

    await expect(page.locator("text=Dairy Feeds")).toBeVisible();
    await expect(page.locator("text=Veterinary Services")).toBeVisible();
    await expect(page.locator("text=Insurance")).toBeVisible();
    await expect(page.locator("text=Financing")).toBeVisible();

    await page.click("text=Veterinary Services >> nth=0");
    await expect(page).toHaveURL(/\/services\//);
  });
});