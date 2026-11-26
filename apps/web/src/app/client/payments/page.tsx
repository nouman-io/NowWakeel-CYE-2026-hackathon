import { RoutePage } from "@/components/route-page";
import { Checkout,PaymentHistory } from "@/features/finance/demo";

export default async function Page({searchParams}:{searchParams:Promise<{kind?:string;id?:string}>}){
  const {kind,id}=await searchParams;
  const checkout=(kind==="planned"||kind==="urgent") && !!id && /^[\da-f-]{36}$/i.test(id);
  return <RoutePage title={checkout?"Demo checkout":"Demo payments"} description="Internal payment simulator"
    links={checkout?[{href:"/client/payments",label:"Transaction history"}]:undefined}>
    {checkout?<Checkout kind={kind} id={id}/>:<PaymentHistory/>}
  </RoutePage>;
}
