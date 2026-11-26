import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { uuid } from "@/lib/catalog/api";
import { intakeLookup } from "@/features/emergency/api";
import { UrgentWizard } from "@/features/emergency/wizard";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){
 const id=(await searchParams).id;
 const row=typeof id==="string"&&uuid.test(id)?await intakeLookup(id):null;
 return <RoutePage title="Urgent service area" description="Try another city or district. On-site meetings require permission to share an address.">
   {row?.data?<UrgentWizard initial={row.data}/>:id?<ErrorState>This intake is unavailable.</ErrorState>:<UrgentWizard/>}
 </RoutePage>;
}
