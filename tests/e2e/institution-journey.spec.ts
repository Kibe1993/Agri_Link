import { test, expect } from "@playwright/test";

test.describe("Institution Journey (Journey E)", () => {
  test.skip(true, "E2E requires running dev server + seeded data");

  test("onboard → create SACCO → verify → create loan offering → publish → farmer discovers → external redirect", async ({ page }) => {
    await page.goto("/sign-in");
    await page.fill("[data-testid='email']", "institution-rep@agrilink.test");
    await page.fill("[data-testid='password']", "test-password");
    await page.click("[data-testid='sign-in-button']");

    await page.goto("/onboarding");
    await page.click("[data-testid='capability-institution_representative']");
    await page.fill("[data-testid='institution-name']", "Test SACCO");
    await page.selectOption("[data-testid='institution-type']", "sacco");
    await page.click("[data-testid='submit-onboarding']");

    await page.goto("/dashboard/institution");
    await expect(page.locator("h1")).toContainText("Overview");

    await page.goto("/dashboard/institution/verification");
    await page.click("[data-testid='new-verification']");
    await page.click("[data-testid='submit-verification']");

    await page.goto("/dashboard/institution/offerings");
    await page.click("[data-testid='create-offering']");
    await page.fill("[data-testid='offering-title']", "Farm Input Loan");
    await page.selectOption("[data-testid='offering-type']", "loan");
    await page.fill("[data-testid='loan-amount-min']", "10000");
    await page.fill("[data-testid='loan-amount-max']", "500000");
    await page.fill("[data-testid='interest-rate-min']", "12");
    await page.fill("[data-testid='interest-rate-max']", "18");
    await page.selectOption("[data-testid='application-method']", "external_redirect");
    await page.fill("[data-testid='external-url']", "https://sacco.example.com/apply");
    await page.click("[data-testid='submit-offering']");

    await page.goto("/finance");
    await expect(page.locator("text=Farm Input Loan")).toBeVisible();

    await page.click("text=Farm Input Loan");
    await page.click("[data-testid='apply-button']");
    await expect(page.url()).toContain("sacco.example.com");
  });
});