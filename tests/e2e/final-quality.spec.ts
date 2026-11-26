import { expect, test } from "@playwright/test";

for (const width of [390, 1024, 1440]) {
  test(`homepage artwork and navigation work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const hero = page.getByRole("region", { name: "When Legal Trouble Finds You, Find the Right Lawyer." });
    await expect(hero.getByRole("img", { name: "Lady Justice sculpture in a stone arch" }))
      .toHaveJSProperty("complete", true);
    expect(await hero.getByRole("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(hero.getByRole("link", { name: "Find a lawyer" })).toHaveAttribute("href", "/lawyers");
    await expect(hero.getByRole("link", { name: "Urgent legal help" })).toHaveAttribute("href", "/urgent-help");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });

  test(`login and directory remain usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/auth/login");
    const email = page.getByRole("textbox", { name: "Email", exact: true });
    await expect(email).toBeVisible();
    await email.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goto("/lawyers");
    await expect(page.getByRole("heading", { name: "Find a lawyer" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });

  test(`public assistance pages reflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/practice-areas");
    await expect(page.getByLabel("Find a practice area")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goto("/urgent-help");
    await expect(page.getByRole("link", { name: "Open urgent intake" }))
      .toHaveAttribute("href", "/client/emergency/start");
    const artwork = page.locator("main img");
    await expect(artwork).toHaveJSProperty("complete", true);
    expect(await artwork.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
