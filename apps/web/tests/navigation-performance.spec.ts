import { expect, test, type Request } from "@playwright/test";

const origin = process.env.WAKEELNOW_TEST_ORIGIN ?? "http://localhost:3000";
const chrome = process.env.WAKEELNOW_TEST_CHROME;
if (chrome) test.use({ channel: chrome });

test("homepage copy fits desktop, tablet and mobile and keeps the public journeys", async ({ page }) => {
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Finding the right lawyer shouldn’t depend on who you know.");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole("link", { name: /Log in/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Log in/ })).toHaveAttribute("href", "/auth/login");
    await expect(page.getByRole("link", { name: /Admin Portal/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Find the Right Lawyer/ })).toHaveAttribute("href", "#planned");
    await expect(page.getByRole("link", { name: /Get Urgent Legal Help/ })).toHaveAttribute("href", "#urgent");
    await expect(page.getByRole("link", { name: /Request Urgent Help/ })).toHaveAttribute("href", "/urgent-help");
    await expect(page.getByRole("link", { name: /Explore Legal Services/ })).toHaveAttribute("href", "/lawyers");
    await expect(page.getByRole("link", { name: /Join as an Advocate/ }).last()).toHaveAttribute("href", "/auth/signup/lawyer");
  }
});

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
  const signIn = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: /Log in/ });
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
