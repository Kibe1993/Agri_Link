import { test, expect } from "@playwright/test";

test.describe("Seller Journey — onboarding to active listing", () => {
  test.skip(true, "Requires running dev server + local Supabase + Clerk test users");

  test("complete seller flow: onboarding → create listing → pay → moderation → active", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "seller@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    await expect(page).toHaveURL(/\/onboarding|\/dashboard/);

    if (page.url().includes("/onboarding")) {
      await page.fill('[data-testid="full-name"]', "Test Farmer");
      await page.fill('[data-testid="phone-number"]', "0712345678");
      await page.selectOption('[data-testid="county"]', "nakuru");
      await page.fill('[data-testid="locality"]', "Njoro");
      await page.click('[data-testid="individual-seller-capability"]');
      await page.click('[data-testid="submit-onboarding"]');
      await expect(page).toHaveURL(/\/dashboard/);
    }

    await page.goto("/dashboard/sell");
    await page.fill('[data-testid="listing-title"]', "Organic Maize - Grade A");
    await page.fill('[data-testid="listing-price"]', "1500");
    await page.selectOption('[data-testid="listing-category"]', "grains");
    await page.selectOption('[data-testid="listing-condition"]', "new");
    await page.fill('[data-testid="listing-quantity"]', "100");
    await page.click('[data-testid="save-draft"]');

    await expect(page.locator('[data-testid="listing-created"]')).toBeVisible();

    await page.click('[data-testid="publish-listing"]');

    await expect(page).toHaveURL(/\/payments/);
    await page.fill('[data-testid="mpesa-phone"]', "0712345678");
    await page.click('[data-testid="initiate-payment"]');

    await expect(page.locator('[data-testid="payment-pending"]')).toBeVisible();

    await page.goto("/dashboard/seller/listings");
    await expect(page.locator('[data-testid="listing-status"]')).toHaveText(/pending review|active/);
  });
});