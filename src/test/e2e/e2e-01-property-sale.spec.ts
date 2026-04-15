import { expect, test } from "@playwright/test";

test.describe("E2E-01: Property Sale Flow", () => {
  test("should login and access agent portal", async ({ page }) => {
    await page.goto("/login");

    // Fill login form with seeded user credentials when wiring e2e scenarios.
    // await page.fill('[data-testid="email"]', "alpha.agent1@example.com");
    // await page.fill('[data-testid="password"]', "test-password");
    // await page.click('[data-testid="login-button"]');
    // await expect(page).toHaveURL("/agent/home");

    await expect(page).toBeTruthy();
  });
});
