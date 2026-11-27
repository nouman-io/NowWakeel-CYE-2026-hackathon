import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Demo finance" description="Track simulated payments, refunds, and lawyer payouts."><AdminFinance view="payments"/></RoutePage>;
}
