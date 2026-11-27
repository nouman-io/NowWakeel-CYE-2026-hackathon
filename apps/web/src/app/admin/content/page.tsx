import { RoutePage } from "@/components/route-page";
import { AdminFinance } from "@/features/finance/demo";

export default function Page(){
  return <RoutePage title="Review moderation" description="Inspect reported reviews and manage their visibility."><AdminFinance view="reviews"/></RoutePage>;
}
