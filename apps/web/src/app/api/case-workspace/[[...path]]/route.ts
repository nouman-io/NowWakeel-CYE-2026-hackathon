import { authClient } from "@/lib/auth/server";
import { siteOrigin } from "@/lib/auth/config";
import { parseApiOrigin } from "@/lib/config";

const uuid = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const item = new RegExp(`^${uuid}(?:/(?:messages(?:/read)?|documents(?:/${uuid})?|activity|complete))?$`,"i");
const source = new RegExp(`^source/(?:planned|urgent)/${uuid}$`,"i");

async function forward(request:Request,{params}:{params:Promise<{path?:string[]}>}){
  const auth=await authClient(true);
  const token=(await auth?.auth.getSession())?.data.session?.access_token;
  if(!token)return new Response(null,{status:401});
  if(request.method!=="GET"&&request.headers.get("Origin")!==siteOrigin())return new Response(null,{status:403});
  const path=(await params).path?.join("/")??"";
  const api=path==="notifications"||path==="notifications/read"||path==="notifications/unread-count" ? path.replace("notifications","case-notifications")
    : path===""||item.test(path)||source.test(path) ? `cases${path?"/"+path:""}` : null;
  if(!api)return new Response(null,{status:404});
  const origin=parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN||process.env.NEXT_PUBLIC_API_ORIGIN);
  const headers=new Headers({Authorization:`Bearer ${token}`});
  for(const name of ["content-type","x-filename"]){
    const value=request.headers.get(name);
    if(value)headers.set(name,value);
  }
  try{
    const options:RequestInit & {duplex?:"half"}={headers,method:request.method,cache:"no-store",signal:AbortSignal.timeout(190000)};
    if(request.body&&request.method!=="GET"){options.body=request.body;options.duplex="half"}
    const response=await fetch(`${origin}/api/v1/${api}${new URL(request.url).search}`, options);
    const output=new Headers({"Cache-Control":"private, no-store"});
    for(const name of ["content-type","content-disposition","x-content-type-options"]){
      const value=response.headers.get(name);
      if(value)output.set(name,value);
    }
    return new Response(response.body,{status:response.status,headers:output});
  }catch{return Response.json({code:"CASE_NETWORK_UNAVAILABLE"},{status:503})}
}
export {forward as GET,forward as POST,forward as PUT,forward as DELETE};
