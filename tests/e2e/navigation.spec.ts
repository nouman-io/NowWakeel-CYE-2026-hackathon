import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const registry = readFileSync(resolve(__dirname, "../../docs/routes.md"), "utf8");
const paths = [...registry.matchAll(/^\| [A-Z][^|]+ \| `(\/[^ `]+|\/)` \|/gm)]
  .map(([, path]) => path.replace("[id]", "11111111-1111-4111-8111-111111111111").replace("[slug]", "terms"));

test("registry routes render publicly or require sign-in as appropriate", async ({ request }) => {
  test.setTimeout(120_000);
  expect(paths).toHaveLength(81);
  expect(new Set(paths).size).toBe(paths.length);
  const legalPaths = ["/legal/terms", "/legal/privacy", "/legal/notices"];
  const validPaths = new Set([...paths, ...legalPaths]);
  for (const path of new Set([...paths, ...legalPaths])) {
    const response = await request.get(path, { maxRedirects: 0 });
    if (/^\/(?:client|lawyer|admin)\//.test(path) || path === "/auth/complete-profile") {
      expect(response.status(), path).toBe(303);
      expect(response.headers().location, path).toMatch(/\/auth\/login(?:\?|$)/);
      continue;
    }
    if (path === "/auth/callback") {
      expect(response.status(), path).toBe(303);
      expect(response.headers().location, path).toContain("/auth/verify?error=invalid");
      continue;
    }
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, path).toContain("<h1");
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
      const [target, anchor] = href.split("#");
      const destination = target.split("?")[0];
      expect(validPaths.has(destination || path), `${path} → ${href}`).toBe(true);
      if (anchor && (!destination || destination === path)) {
        expect(html, `${path} → ${href}`).toContain(`id="${anchor}"`);
      }
    }
  }
});

test("public links and browser history work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "How it works" }).click();
  await expect(page.getByRole("heading", { name: "From Legal Uncertainty to a Clear Next Step.", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "When Legal Trouble Finds You, Find the Right Lawyer." })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "From Legal Uncertainty to a Clear Next Step.", exact: true })).toBeVisible();
});

test("unknown routes show the not-found page", async ({ page }) => {
  const response = await page.goto("/not-a-wakeelnow-route");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Return home" }).click();
  await expect(page).toHaveURL("/");
});

test("private case links preserve their destination through sign-in", async ({ page }) => {
  const base = "/client/cases/11111111-1111-4111-8111-111111111111";
  for (const path of [`${base}/messages`, `${base}/documents`]) {
    await page.goto(path);
    await expect(page.locator('input[name="next"]')).toHaveValue(path);
  }
});

test("health shows loading and then reports a failed request", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/v1/health", async (route) => {
    await pending;
    await route.abort();
  });
  await page.goto("/");
  const check = page.getByRole("region", { name: "Service status" });
  await check.getByRole("button", { name: "Check API connection" }).click();
  await expect(check.getByRole("status")).toHaveText("Checking the API…");
  release();
  await expect(check.getByRole("alert")).toHaveText("API unavailable. Try again.");
});
