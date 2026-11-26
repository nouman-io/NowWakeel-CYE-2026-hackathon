import { expect,test } from "@playwright/test";

test("urgent intake, history and staff inbox stay behind sign-in",async({page})=>{
  for(const path of ["/client/emergency/start","/client/emergency/requests",
    "/client/emergency/requests/00111111-1111-4111-8111-111111111111/tracking", "/lawyer/urgent"]){
    await page.goto(path);
    await expect(page.getByRole("heading",{name:"Sign in",exact:true})).toBeVisible();
    await expect(page.locator('input[name="next"]')).toHaveValue(path);
  }
});

test("urgent participant stream and APIs reject guests",async({request})=>{
  const stream=await request.get("/api/urgent-events");
  expect(stream.status()).toBe(401);
  const radar=await request.get("/api/emergency-dispatch/radar");
  expect(radar.status()).toBe(401);
  const dispatch=await request.get("/api/emergency-dispatch/dispatch?intakeId=00111111-1111-4111-8111-111111111111");
  expect(dispatch.status()).toBe(401);
  const data=await request.get("http://127.0.0.1:8101/api/v1/emergency/requests");
  expect(data.status()).toBe(401);
  expect(data.headers()["cache-control"]).toBe("no-store");
});

test("public urgent guidance remains reachable",async({page})=>{
  await page.goto("/urgent-help");
  await expect(page.getByRole("heading",{name:"Urgent legal help",exact:true})).toBeVisible();
  await expect(page.getByText(/immediate danger/i)).toBeVisible();
});
