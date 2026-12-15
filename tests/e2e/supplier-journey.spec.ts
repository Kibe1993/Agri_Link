import { test, expect } from "@playwright/test";

test.describe("Supplier Journey — onboarding to discoverable product (Journey C)", () => {
  test.skip(true, "Requires running dev server + local Supabase + Clerk test users");

  test("complete supplier flow: onboarding → create product → publish → discoverable via search → buyer views storefront", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "supplier@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    if (page.url().includes("/onboarding")) {
      await page.fill('[data-testid="full-name"]', "Test Supplier");
      await page.fill('[data-testid="phone-number"]', "0712345678");
      await page.selectOption('[data-testid="county"]', "nairobi");
      await page.fill('[data-testid="locality"]', "Industrial Area");
      await page.click('[data-testid="supplier-capability"]');
      await page.fill('[data-testid="business-name"]', "AgriSupply Test Ltd");
      await page.fill('[data-testid="business-phone"]', "0201234567");
      await page.fill('[data-testid="business-email"]', "info@agrisupplytest.co.ke");
      await page.fill('[data-testid="business-location"]', "Nairobi, Industrial Area");
      await page.click('[data-testid="submit-onboarding"]');
      await expect(page).toHaveURL(/\/dashboard\/supplier/);
    }

    await page.goto("/dashboard/sell");
    await page.fill('[data-testid="listing-title"]', "Knapsack Sprayer 20L - Premium");
    await page.fill('[data-testid="listing-price"]', "3500");
    await page.selectOption('[data-testid="listing-category"]', "equipment");
    await page.selectOption('[data-testid="listing-condition"]', "new");
    await page.fill('[data-testid="listing-quantity"]', "50");
    await page.click('[data-testid="save-draft"]');

    await expect(page.locator('[data-testid="listing-created"]')).toBeVisible();

    await page.click('[data-testid="publish-listing"]');

    await expect(page).toHaveURL(/\/payments/);
    await page.fill('[data-testid="mpesa-phone"]', "0712345678");
    await page.click('[data-testid="initiate-payment"]');

    await expect(page.locator('[data-testid="payment-pending"]')).toBeVisible();

    await page.goto("/dashboard/supplier/listings");
    await expect(page.locator('[data-testid="listing-status"]')).toHaveText(/pending review|active/);

    await page.goto("/marketplace?isSupplier=true");
    await expect(page.locator("text=Knapsack Sprayer 20L - Premium")).toBeVisible({ timeout: 30000 });

    const supplierStorefrontLink = page.locator('[data-testid="supplier-storefront-link"]').first();
    await supplierStorefrontLink.click();
    await expect(page).toHaveURL(/\/suppliers\//);
    await expect(page.locator("text=AgriSupply Test Ltd")).toBeVisible();
  });
});