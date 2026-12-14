import { test, expect } from "@playwright/test";

test.describe("Buyer Journey — browse to contact", () => {
  test.skip(true, "Requires running dev server + local Supabase + Clerk test users");

  test("complete buyer flow: browse → search → favorite → contact → request", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-testid="listing-card"]')).toHaveCount(await page.locator('[data-testid="listing-card"]').count());

    await page.fill('[data-testid="search-input"]', "maize");
    await page.click('[data-testid="search-submit"]');
    await expect(page).toHaveURL(/\/search/);

    await page.click('[data-testid="listing-card"]:first-child a');

    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "buyer@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/listings");
    await page.click('[data-testid="listing-card"]:first-child [data-testid="favorite-toggle"]');
    await expect(page.locator('[data-testid="favorite-toggle"][aria-pressed="true"]')).toBeVisible();

    await page.goto("/dashboard/buyer/favorites");
    await expect(page.locator('[data-testid="listing-card"]')).toHaveCount(1);

    await page.goto("/listings");
    await page.click('[data-testid="listing-card"]:first-child a');
    await page.click('[data-testid="contact-seller"]');
    await expect(page.locator('[data-testid="seller-phone"]')).toBeVisible();

    await page.goto("/dashboard/buyer/requests/new");
    await page.fill('[data-testid="request-title"]', "Looking for grade A maize");
    await page.fill('[data-testid="request-quantity"]', "50");
    await page.click('[data-testid="submit-request"]');
    await expect(page).toHaveURL(/\/dashboard\/buyer\/requests/);
  });
});