import Link from "next/link";
import { getCatalog } from "@/lib/catalog/api";

type Notice = { requestId:string; mode:"voice"|"video"; participant:string };

export async function IncomingCalls({lawyer=false}:{lawyer?:boolean}){
  const result=await getCatalog<Notice[]>("/emergency/calls/incoming",true);
  if(!result.data?.length)return null;
  const path=lawyer ? "/lawyer/urgent" : "/client/emergency/requests";
  return <ul aria-label="Incoming Emergency calls">{result.data.map(item=>
    <li key={item.requestId}><Link href={`${path}/${item.requestId}`}>
      Incoming {item.mode} call from {item.participant}
    </Link></li>)}</ul>;
}
