import Link from "next/link";
import { ErrorState } from "@/components/shell";
import { requireUuid } from "@/lib/route-params";
import { requestLookup } from "@/features/emergency/api";
import { RequestPanel } from "@/features/emergency/panels";
import { EmergencyHeading } from "@/features/emergency/portal";
export default async function Page({params}:{params:Promise<{id:string}>}){
 const result=await requestLookup(requireUuid((await params).id));
 return <><p><Link href="/client/emergency/requests">Urgent request list</Link></p>
   {result.data?.viewer==="client"?<RequestPanel row={result.data}/>:<>
     <EmergencyHeading title="Urgent request details" description="View requests you sent to a selected lawyer."/>
     <ErrorState>This urgent request is unavailable.</ErrorState>
   </>}
 </>;
}
