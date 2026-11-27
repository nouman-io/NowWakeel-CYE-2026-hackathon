import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Case disputes" description="Review reported case issues and record resolutions."><AdminFinance view="disputes"/></RoutePage>;
}
