import { RoutePage } from "@/components/route-page";
import { Earnings } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Simulated earnings" description="Service credits, commission and refund adjustments"><Earnings/></RoutePage>;
}
