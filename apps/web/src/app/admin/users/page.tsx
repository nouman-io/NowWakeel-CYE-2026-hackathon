import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Account restrictions" description="Manage account access and booking restrictions in the demo workspace."><AdminFinance view="accounts"/></RoutePage>;
}
