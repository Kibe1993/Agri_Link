import { test, expect } from "@playwright/test";

test.describe("Professional Journey — onboarding to enquiry (Journey D)", () => {
  test.skip(true, "Requires running dev server + local Supabase + Clerk test users");

  test("complete professional flow: onboard → profile → verify → create service → publish → farmer discovers → farmer enquires → provider responds", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "professional@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    if (page.url().includes("/onboarding")) {
      await page.fill('[data-testid="full-name"]', "Test Agronomist");
      await page.fill('[data-testid="phone-number"]', "0712345678");
      await page.selectOption('[data-testid="county"]', "nakuru");
      await page.click('[data-testid="service-provider-capability"]');
      await page.fill('[data-testid="specialisation"]', "Agronomy Consulting");
      await page.fill('[data-testid="qualifications"]', "BSc Agriculture, MSc Agronomy");
      await page.click('[data-testid="submit-onboarding"]');
      await expect(page).toHaveURL(/\/dashboard\/professional/);
    }

    await page.goto("/dashboard/professional/verification");
    await page.click('[data-testid="new-verification"]');
    await page.selectOption('[data-testid="verification-type"]', "professional");
    await page.fill('[data-testid="evidence-description"]', "KARN Registered Agronomist");
    await page.fill('[data-testid="evidence-value"]', "AG-2024-001");
    await page.click('[data-testid="submit-verification"]');
    await expect(page.locator('[data-testid="verification-status"]')).toHaveText(/submitted|under review/i);

    await page.goto("/dashboard/professional/services");
    await page.click('[data-testid="create-service"]');
    await page.fill('[data-testid="service-title"]', "Soil Testing and Analysis");
    await page.fill('[data-testid="service-description"]', "Comprehensive soil testing for optimal crop nutrition");
    await page.selectOption('[data-testid="service-category"]', "agronomy-crop-services");
    await page.selectOption('[data-testid="pricing-model"]', "fixed_price");
    await page.fill('[data-testid="service-price"]', "5000");
    await page.click('[data-testid="save-service"]');

    await expect(page.locator('[data-testid="service-created"]')).toBeVisible();

    await page.goto("/services");
    await expect(page.locator("text=Soil Testing and Analysis")).toBeVisible({ timeout: 30000 });

    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "farmer@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    await page.goto("/services");
    await page.click("text=Soil Testing and Analysis");
    await page.fill('[data-testid="enquiry-message"]', "I need soil testing for my 5-acre farm in Njoro");
    await page.click('[data-testid="send-enquiry"]');
    await expect(page.locator('[data-testid="enquiry-sent"]')).toBeVisible();

    await page.goto("/sign-in");
    await page.fill('[data-testid="email-input"]', "professional@test.com");
    await page.fill('[data-testid="password-input"]', "test-password");
    await page.click('[data-testid="sign-in-button"]');

    await page.goto("/dashboard/professional/enquiries");
    await expect(page.locator("text=soil testing")).toBeVisible();
    await page.fill('[data-testid="provider-response"]', "Yes, I can visit your farm next week.");
    await page.click('[data-testid="send-response"]');
    await expect(page.locator('[data-testid="enquiry-responded"]')).toBeVisible();
  });
});