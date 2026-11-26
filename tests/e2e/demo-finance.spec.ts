import {expect,test} from "@playwright/test";

test("payment history and admin finance reject unsigned browser sessions",async({request,page})=>{
  expect((await request.get("/api/demo-finance/demo-payments")).status()).toBe(401);
  expect((await request.get("/api/demo-finance/admin/demo-finance")).status()).toBe(401);
  await page.goto("/client/payments?kind=planned&id=00111111-1111-4111-8111-111111111111");
  await expect(page).toHaveURL(/\/auth\/login/);
});
