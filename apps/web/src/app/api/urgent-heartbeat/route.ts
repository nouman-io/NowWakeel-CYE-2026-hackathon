import { siteOrigin } from "@/lib/auth/config";
import { catalogRequest } from "@/lib/catalog/api";

export async function POST(request:Request){
  if(request.headers.get("origin")!==siteOrigin())return new Response(null,{status:403});
  const response=await catalogRequest("/emergency/presence/heartbeat",{authenticated:true,method:"POST"});
  return new Response(null,{status:response?.status??503,headers:{"Cache-Control":"no-store"}});
}
