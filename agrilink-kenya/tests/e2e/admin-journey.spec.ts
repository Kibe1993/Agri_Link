import { test, expect } from "@playwright/test";

test.describe("Admin Journey — moderation queue to approval", () => {
  test.skip(true, "Requires running dev server + local Supabase + Clerk admin test user");

  test("complete admin flow: login → overview → moderation → approve", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "admin@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    await expect(page).toHaveURL(/\/onboarding|\/dashboard/);

    if (page.url().includes("/onboarding")) {
      await page.fill('[data-testid="full-name"]', "Admin User");
      await page.fill('[data-testid="phone-number"]', "0712345678");
      await page.selectOption('[data-testid="county"]', "nairobi");
      await page.fill('[data-testid="locality"]', "Westlands");
      await page.click('[data-testid="submit-onboarding"]');
    }

    await page.goto("/admin");
    await expect(page.locator('[data-testid="admin-overview"]')).toBeVisible();
    await expect(page.locator('[data-testid="pending-count"]')).toBeVisible();

    await page.goto("/admin/moderation");
    const firstItem = page.locator('[data-testid="moderation-item"]:first-child');
    await expect(firstItem).toBeVisible();

    await firstItem.locator('[data-testid="view-listing"]').click();
    await expect(page).toHaveURL(/\/admin\/moderation\/[\w-]+/);

    await page.click('[data-testid="approve-listing"]');
    await expect(page.locator('[data-testid="approval-confirmation"]')).toBeVisible();

    await page.goto("/admin/moderation");
    await expect(page.locator('[data-testid="moderation-item"]')).toHaveCount(
      (await page.locator('[data-testid="moderation-item"]').count()) - 1,
    );
  });
});