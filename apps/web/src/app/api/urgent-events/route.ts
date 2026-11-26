import { createClient } from "@supabase/supabase-js";
import { authConfig } from "@/lib/auth/config";
import { authClient } from "@/lib/auth/server";
import { identityRequest,type Identity } from "@/lib/auth/identity";
import { urgentSignal } from "@/features/emergency/events";

export const runtime="nodejs";

export async function GET(request:Request){
  const config=authConfig();
  const auth=await authClient(true);
  const session=(await auth?.auth.getSession())?.data.session;
  if(!session)return new Response(null,{status:401});
  if(!config)return new Response(null,{status:503});
  const token=session.access_token;
  const identity=await identityRequest<Identity>("/me",token);
  if(!identity.data)return new Response(null,{status:identity.status});
  const lifetime=Math.min(55_000,(session.expires_at??0)*1000-Date.now());
  if(lifetime<=0)return new Response(null,{status:401});
  const db=createClient(config.url,config.key,{accessToken:async()=>token});
  await db.realtime.setAuth(token);
  const channel=db.channel(`wakeelnow:urgent:${identity.data.id}`,{config:{private:true}});
  const encoder=new TextEncoder();
  let close=()=>{};
  const stream=new ReadableStream<Uint8Array>({
    start(controller){
      let closed=false;
      const send=(event:string,data:unknown={})=>{
        if(!closed)controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      close=()=>{
        if(closed)return;
        closed=true;
        clearTimeout(timeout);
        clearInterval(check);
        request.signal.removeEventListener("abort",close);
        void db.removeChannel(channel);
        try { controller.close(); } catch { /* The browser may have already cancelled the stream. */ }
      };
      const timeout=setTimeout(close,lifetime);
      const check=setInterval(async()=>{
        const result=await identityRequest<Identity>("/me",token);
        if(!result.data || result.data.id!==identity.data?.id)close();
        else send("keepalive");
      },12000);
      request.signal.addEventListener("abort",close,{once:true});
      if(request.signal.aborted){close();return}
      controller.enqueue(encoder.encode("retry: 2500\n\n"));
      channel.on("broadcast",{event:"refresh"},({payload})=>{
        const signal=urgentSignal(payload);
        if(signal)send("refresh",signal);
      }).on("broadcast",{event:"position"},({payload})=>{
        const signal=urgentSignal(payload);
        if(signal)send("position",signal);
      }).on("broadcast",{event:"call"},({payload})=>{
        const signal=urgentSignal(payload);
        if(signal)send("call",signal);
      }).on("broadcast",{event:"case"},({payload})=>{
        const signal=urgentSignal(payload);
        if(signal)send("case",signal);
      }).subscribe(status=>{
        if(status==="SUBSCRIBED")send("ready");
        else if(status==="CHANNEL_ERROR"||status==="TIMED_OUT"||status==="CLOSED"){
          if(!closed&&status!=="CLOSED")console.warn("Urgent Realtime subscription unavailable",status);
          close();
        }
      });
    },
    cancel(){close()},
  });
  return new Response(stream,{headers:{"Content-Type":"text/event-stream","Cache-Control":"private, no-store","X-Accel-Buffering":"no"}});
}
