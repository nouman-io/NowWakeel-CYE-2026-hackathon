import { expect, test } from "@playwright/test";

test("planned appointment, review and booking pages preserve sign-in return paths", async ({ page }) => {
  for (const path of ["/client/non-emergency/appointment", "/client/non-emergency/review", "/client/bookings", "/lawyer/requests"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page.locator('input[name="next"]')).toHaveValue(path);
  }
});

test("private booking list and appointment slots reject browser guests", async ({ request }) => {
  const api = "http://127.0.0.1:8101/api/v1/non-emergency";
  for (const path of ["/requests","/available-slots?serviceId=11111111-1111-4111-8111-111111111111&startsFrom=2027-01-01T00%3A00%3A00Z&startsBefore=2027-01-02T00%3A00%3A00Z"]) {
    const response = await request.get(api+path);
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toBe("no-store");
  }
});
