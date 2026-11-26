import { RoutePage } from "@/components/route-page";
import { requireUuid } from "@/lib/route-params";
import { CaseReview } from "@/features/finance/demo";

export default async function Page({params}:{params:Promise<{id:string}>}){
  const id=requireUuid((await params).id);
  return <RoutePage title="Case feedback" description="Review the completed engagement"
    links={[{href:`/client/cases/${id}`,label:"Case overview"}]}><CaseReview id={id}/></RoutePage>;
}
