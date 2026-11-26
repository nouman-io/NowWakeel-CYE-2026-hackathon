import { expect, test } from "@playwright/test";

test("lawyer registration starts from the verified email flow", async ({ page }) => {
  await page.goto("/auth/signup/lawyer");
  await expect(page.getByRole("heading", { name: "Create your professional account" })).toBeVisible();
  await expect(page.getByRole("form", { name: "Create professional account" })).toBeVisible();
  await expect(page.locator('input[name="next"]')).toHaveValue("/lawyer/onboarding");
  await page.getByLabel("Professional email address").fill("example@example.com");
  await page.getByLabel("Password", { exact: true }).fill("ExamplePassword123!");
  await page.getByLabel("Confirm password").fill("DifferentPassword123!");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create professional account" }).click();
  await expect(page.getByText("Passwords must match.")).toBeVisible();
});

test("lawyer onboarding and staff review are protected", async ({ page }) => {
  for (const path of ["/lawyer/onboarding", "/lawyer/verification", "/admin/verifications",
    "/admin/client-verifications", "/admin/client-verifications/11111111-1111-4111-8111-111111111111"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page.locator('input[name="next"]')).toHaveValue(path);
  }
});

test("guest evidence requests are denied and never cached", async ({ request }) => {
  for (const path of ["/api/verification-documents/11111111-1111-4111-8111-111111111111",
    "/api/client-verification-documents/11111111-1111-4111-8111-111111111111/front"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
