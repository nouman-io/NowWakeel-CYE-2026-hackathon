import { expect, test } from "@playwright/test";

test("planned intake preserves only the selected public area across sign-in", async ({ page }) => {
  await page.goto("/client/non-emergency/intake?area=family-law&ignored=1");
  await expect(page.locator('input[name="next"]')).toHaveValue("/client/non-emergency/intake?area=family-law");
});

test("the Punjab division selector filters districts and submits the selected district", async ({ page }) => {
  await page.goto("/lawyers");
  const country = page.getByRole("group", { name: "Country", exact: true });
  const province = page.getByRole("group", { name: "Province", exact: true });
  await expect(country.getByRole("radio")).toHaveCount(1);
  await expect(province.getByRole("radio")).toHaveCount(1);
  await expect(country.getByRole("radio", { name: "Pakistan" })).toBeChecked();
  await expect(province.getByRole("radio", { name: "Punjab" })).toBeChecked();
  const division = page.getByLabel("City / Division", { exact: true });
  const district = page.getByLabel("District", { exact: true });
  await expect(division.getByRole("option")).toHaveCount(11);
  await expect(district).toBeDisabled();
  await division.selectOption("Faisalabad");
  await expect(district.getByRole("option")).toHaveText(["Select an option", "Faisalabad", "Chiniot", "Jhang", "Toba Tek Singh"]);
  await district.selectOption("Chiniot");
  await division.selectOption("Lahore");
  await expect(district).toHaveValue("");
  await expect(district.getByRole("option", { name: "Chiniot" })).toHaveCount(0);
  await district.selectOption("Kasur");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/[?&]city=Kasur(?:&|$)/);
  await expect(division).toHaveValue("Lahore");
  await expect(district).toHaveValue("Kasur");
});

test.describe("live dev catalog", () => {
  test.skip(process.env.WAKEELNOW_TEST_CATALOG_LIVE !== "1", "Read-only live dev catalog is opt-in.");

  test("renders all 38 areas and supports Urdu alias search", async ({ page }) => {
    await page.goto("/practice-areas");
    const list = page.locator("main li");
    await expect(list).toHaveCount(38);
    await page.getByLabel("Find a practice area").fill("دیوانی مقدمات");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(list).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Find lawyers for Civil Litigation" })).toBeVisible();
  });

  test("the real directory shows an empty result when coverage does not match", async ({ page }) => {
    await page.goto("/lawyers?city=dev-no-matching-coverage");
    await expect(page.getByRole("heading", { name: "Find a lawyer" })).toBeVisible();
    await expect(page.getByText("No eligible published lawyers match these filters.")).toBeVisible();
    await expect(page.getByLabel("City / Division")).toHaveValue("dev-no-matching-coverage");
  });
});
