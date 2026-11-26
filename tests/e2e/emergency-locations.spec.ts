import { expect, test } from "@playwright/test";
import { deviceLocation } from "../../apps/web/src/features/emergency/locations";
import { movement } from "../../apps/web/src/features/emergency/gps";

test("a stationary GPS fix does not qualify as meaningful route movement", () => {
  const point={latitude:31.5,longitude:74.3};
  expect(movement(point,point)).toBe(0);
  expect(movement(point,{...point,latitude:31.50002})).toBeLessThan(10);
  expect(movement(point,{...point,latitude:31.501})).toBeGreaterThan(80);
});

test("browser location denied leaves a manual alternative available to the caller", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (_success: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1 } as GeolocationPositionError),
    });
  });
  await page.goto("/urgent-help");
  await expect(page.evaluate(deviceLocation)).rejects.toThrow("Location permission was denied.");
});

test("the browser location proxy rejects unauthenticated searches and position reads", async ({ request }) => {
  for (const path of ["search?q=Lahore", "position?requestId=00111111-1111-4111-8111-111111111111"]) {
    const result = await request.get(`/api/emergency-locations/${path}`);
    expect(result.status()).toBe(401);
  }
});
