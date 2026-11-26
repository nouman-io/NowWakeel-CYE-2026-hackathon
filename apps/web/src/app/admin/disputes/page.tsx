import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Case disputes" description="Private administrative operations"><AdminFinance view="disputes"/></RoutePage>;
}
