import { expect, test } from "@playwright/test";

test("guest cannot read private case data or notifications", async ({request})=>{
  for(const path of ["","/notifications","/12345678-1234-4234-8234-123456789012/messages"]){
    expect((await request.get("/api/case-workspace"+path)).status()).toBe(401);
  }
});
