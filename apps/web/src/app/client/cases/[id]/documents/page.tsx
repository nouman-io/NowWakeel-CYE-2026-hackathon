import { CaseWorkspace } from "@/features/cases/workspace";
import { requireUuid } from "@/lib/route-params";
import { RoutePage } from "@/components/route-page";

export default async function Page({params}:{params:Promise<{id:string}>}) {
  const id = requireUuid((await params).id);
  return <RoutePage title="Case documents" description="Private case workspace">
    <CaseWorkspace role="client" view="documents" id={id}/>
  </RoutePage>;
}
