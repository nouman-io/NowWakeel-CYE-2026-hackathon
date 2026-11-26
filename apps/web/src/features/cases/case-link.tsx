import Link from "next/link";
import { getCatalog } from "@/lib/catalog/api";

export async function CaseLink({kind,id,viewer}:{kind:"planned"|"urgent";id:string;viewer:"client"|"lawyer"}){
  const result=await getCatalog<{id:string}>(`/cases/source/${kind}/${id}`,true);
  return <p>{result.data?<Link href={`/${viewer}/cases/${result.data.id}`}>Open case workspace</Link>
    :<Link href={`/${viewer}/cases`}>Open case list</Link>}</p>;
}
