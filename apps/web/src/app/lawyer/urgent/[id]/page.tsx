import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { requireUuid } from "@/lib/route-params";
import { requestLookup } from "@/features/emergency/api";
import { RequestPanel } from "@/features/emergency/panels";
import { EmergencyHeading } from "@/features/emergency/portal";
export default async function Page({params}:{params:Promise<{id:string}>}){
 const result=await requestLookup(requireUuid((await params).id));
 return <><p><Link href="/lawyer/urgent">Urgent request list</Link></p>
   {result.data?.viewer==="lawyer"?<RequestPanel row={result.data}/>:<>
     <EmergencyHeading title="Urgent assistance request" description="View requests addressed to you."/>
     <ErrorState>This urgent request is unavailable.</ErrorState>
   </>}
 </>;
}
