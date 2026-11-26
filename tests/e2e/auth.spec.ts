import { expect, test } from "@playwright/test";

for (const path of [
  "/client/dashboard", "/client/non-emergency/start", "/client/emergency/start",
  "/client/cases", "/client/bookings", "/client/payments", "/client/settings",
]) {
  test(`guest must sign in before opening ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname).toBe("/auth/login");
    expect(url.searchParams.get("next")).toBe(path);
  });
}

test("sign-in cannot point users at an external return URL", async ({ page }) => {
  await page.goto("/auth/login?next=%2F%2Fevil.example");
  const next = page.locator('input[name="next"]');
  await expect(next).toHaveValue("");
});

test("an invalid callback returns to an error state", async ({ page }) => {
  await page.goto("/auth/callback?next=%2F%2Fevil.example");
  await expect(page).toHaveURL(/\/auth\/verify\?error=invalid/);
  await expect(page.getByRole("alert").filter({hasText:/invalid or expired/i})).toBeVisible();
});
