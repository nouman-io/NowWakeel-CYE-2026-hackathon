import { authClient } from "@/lib/auth/server";
import { siteOrigin } from "@/lib/auth/config";
import { parseApiOrigin } from "@/lib/config";

const valid=/^(?:demo-payments(?:\/[\da-f-]{36}(?:\/(?:simulate|refunds))?)?|demo-checkout\/(?:planned|urgent)\/[\da-f-]{36}|lawyer\/demo-earnings|cases\/[\da-f-]{36}\/(?:review|disputes)|lawyer-reviews\/[\da-f-]{36}\/report|admin\/(?:demo-finance|demo-refunds\/[\da-f-]{36}\/decision|demo-reviews\/[\da-f-]{36}\/moderate|demo-disputes\/[\da-f-]{36}\/resolve|demo-restrictions(?:\/[\da-f-]{36}\/revoke)?))$/i;

async function forward(request:Request,{params}:{params:Promise<{path:string[]}>}){
  const auth=await authClient(true);
  const token=(await auth?.auth.getSession())?.data.session?.access_token;
  if(!token)return new Response(null,{status:401});
  if(request.method==="POST"&&request.headers.get("Origin")!==siteOrigin())return new Response(null,{status:403});
  const path=(await params).path.join("/");
  if(!valid.test(path))return new Response(null,{status:404});
  const origin=parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN||process.env.NEXT_PUBLIC_API_ORIGIN);
  try{
    let body:string|undefined;
    if(request.method==="POST"){
      const reader=request.body?.getReader();
      const chunks:Uint8Array[]=[];
      let size=0;
      if(reader)for(;;){
        const part=await reader.read();
        if(part.done)break;
        size+=part.value.length;
        if(size>12000){await reader.cancel();return new Response(null,{status:413})}
        chunks.push(part.value);
      }
      body=Buffer.concat(chunks).toString("utf8");
    }
    const search=path==="admin/demo-finance"?new URL(request.url).search:"";
    const response=await fetch(`${origin}/api/v1/${path}${search}`,{
      method:request.method,body,cache:"no-store",signal:AbortSignal.timeout(10000),
      headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
    });
    return new Response(response.body,{status:response.status,headers:{"Cache-Control":"private, no-store",
      "Content-Type":response.headers.get("Content-Type")??"application/json"}});
  }catch{return Response.json({code:"DEMO_NETWORK_UNAVAILABLE"},{status:503})}
}
export {forward as GET,forward as POST};
