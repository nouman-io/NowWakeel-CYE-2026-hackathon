import { expect, test, type Request } from "@playwright/test";

const origin = process.env.WAKEELNOW_TEST_ORIGIN ?? "http://localhost:3000";
const chrome = process.env.WAKEELNOW_TEST_CHROME;
if (chrome) test.use({ channel: chrome });

test("public sign-in navigation responds under a throttled connection", async ({ page, context }) => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 75,
    downloadThroughput: 1_250_000,
    uploadThroughput: 625_000,
  });

  await page.goto(origin);
  const signIn = page.getByRole("link", { name: "Sign in", exact: true }).first();
  await expect(signIn).toBeVisible();
  await page.evaluate(() => {
    document.addEventListener("click", () => {
      sessionStorage.setItem("audit-click", String(performance.timeOrigin + performance.now()));
      requestAnimationFrame(() => {
        sessionStorage.setItem("audit-frame", String(performance.timeOrigin + performance.now()));
      });
    }, { capture: true, once: true });
  });

  const requests: Request[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/auth/login") requests.push(request);
  });
  await signIn.click();
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".global-loading-overlay")).toHaveCount(0);
  const marks = await page.evaluate(() => {
    const clicked = Number(sessionStorage.getItem("audit-click"));
    const frame = Number(sessionStorage.getItem("audit-frame"));
    return {
      clicked,
      frameMs: frame && clicked ? Math.round(frame - clicked) : null,
      headingMs: clicked ? Math.round(performance.timeOrigin + performance.now() - clicked) : null,
    };
  });
  const timing = requests[0]?.timing();
  await test.info().attach("navigation-timing", {
    body: JSON.stringify({
      frameMs: marks.frameMs,
      headingMs: marks.headingMs,
      requestStartMs: timing && timing.startTime > 0 && marks.clicked ? Math.round(timing.startTime - marks.clicked) : null,
      requestTtfbMs: timing && timing.responseStart >= 0 ? Math.round(timing.responseStart) : null,
      loginRequests: requests.length,
    }),
    contentType: "application/json",
  });
});

for (const destination of ["/client/emergency/start", "/lawyer/verification", "/admin/verifications"]) {
  test(`anonymous access to ${destination} still redirects to sign-in`, async ({ page }) => {
    await page.goto(new URL(destination, origin).href);
    await expect(page).toHaveURL(/\/auth\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe(destination);
  });
}

test("an incoming emergency defaults header cannot authorize access", async ({ page }) => {
  await page.setExtraHTTPHeaders({
    "x-wakeelnow-emergency-defaults": encodeURIComponent(JSON.stringify({ city: "Fixture", district: "Fixture" })),
  });
  await page.goto(new URL("/client/emergency/start", origin).href);
  await expect(page).toHaveURL(/\/auth\/login\?next=/);
});

test("concurrent map worker requests return the same public JavaScript", async ({ request }) => {
  const url = new URL("/api/map-worker", origin).href;
  const responses = await Promise.all([request.get(url), request.get(url)]);
  for (const response of responses) {
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toContain("text/javascript");
    expect(response.headers()["cache-control"]).toContain("public");
  }
  expect((await responses[0].body()).equals(await responses[1].body())).toBeTruthy();
});
