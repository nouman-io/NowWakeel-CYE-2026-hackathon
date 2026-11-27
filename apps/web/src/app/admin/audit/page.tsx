import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Operational audit" description="Review recorded actions, who performed them, and when."><AdminFinance view="audit"/></RoutePage>;
}
