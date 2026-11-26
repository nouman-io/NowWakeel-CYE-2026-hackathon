import { expect, test } from "@playwright/test";

const apiOrigin = "http://127.0.0.1:8101";

test("homepage reaches FastAPI from the browser", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "When Legal Trouble Finds You, Find the Right Lawyer." })).toBeVisible();

  const pending = page.waitForResponse(`${apiOrigin}/api/v1/health`);
  await page.getByRole("button", { name: "Check API connection" }).click();
  const response = await pending;

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "OK" });
  await expect(page.getByRole("status")).toHaveText("API connected.");
});

test("homepage can retry a failed API request", async ({ page }) => {
  const endpoint = `${apiOrigin}/api/v1/health`;
  await page.route(endpoint, (route) => route.abort());
  await page.goto("/");
  const serviceStatus = page.getByRole("region", { name: "Service status" });
  const check = serviceStatus.getByRole("button", { name: "Check API connection" });

  await check.click();
  await expect(serviceStatus.getByRole("alert")).toHaveText("API unavailable. Try again.");
  await page.unroute(endpoint);
  await check.click();
  await expect(serviceStatus.getByRole("status")).toHaveText("API connected.");
});

