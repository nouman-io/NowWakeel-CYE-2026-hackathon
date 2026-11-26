import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getCatalog,type Page as Result } from "@/lib/catalog/api";
import { urgentRoot,type Summary } from "@/features/emergency/api";
import { UrgentList } from "@/features/emergency/panels";
import { UrgentLive } from "@/features/emergency/live";
import { IncomingCalls } from "@/features/emergency/incoming-calls";

export default async function Page({searchParams}:{searchParams:Promise<{offset?:string}>}){
  const raw=(await searchParams).offset;
  const offset=typeof raw==="string"&&/^\d{1,5}$/.test(raw)&&Number(raw)<=10000?Number(raw):0;
  const result=await getCatalog<Result<Summary>>(`/emergency/requests?offset=${offset}`,true);
  return <RoutePage title="Your urgent requests" description="View requests you sent to a selected lawyer." links={[{href:`${urgentRoot}/start`,label:"Start urgent intake"}]}>
    <UrgentLive/>
    <IncomingCalls/>
    {!result.data?<ErrorState>Urgent requests could not be loaded. Reload to retry.</ErrorState>:<>
      <UrgentList items={result.data.items}/>
      {offset>0&&<p><Link href={`${urgentRoot}/requests?offset=${Math.max(0,offset-20)}`}>Previous page</Link></p>}
      {result.data.nextOffset!==null&&<p><Link href={`${urgentRoot}/requests?offset=${result.data.nextOffset}`}>Next page</Link></p>}
    </>}
  </RoutePage>;
}
