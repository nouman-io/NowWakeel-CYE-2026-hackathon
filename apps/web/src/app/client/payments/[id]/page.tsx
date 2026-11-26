import { RoutePage } from "@/components/route-page";
import { requireUuid } from "@/lib/route-params";
import { PaymentDetail } from "@/features/finance/demo";

export default async function Page({params}:{params:Promise<{id:string}>}){
  return <RoutePage title="Demo payment details" description="Transaction result, receipt and refunds"
    links={[{href:"/client/payments",label:"Transaction history"}]}>
    <PaymentDetail id={requireUuid((await params).id)}/>
  </RoutePage>;
}
