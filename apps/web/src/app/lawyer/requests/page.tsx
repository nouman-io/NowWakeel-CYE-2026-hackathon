import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { BookingList } from "@/features/non-emergency/booking-ui";
import { prefix, type Booking } from "@/features/non-emergency/booking";
import { getCatalog, type Page as Results } from "@/lib/catalog/api";

export default async function Page({ searchParams }: { searchParams: Promise<{offset?:string}> }) {
  const query = (await searchParams).offset;
  const offset = typeof query === "string" && /^\d{1,5}$/.test(query) && Number(query)<=10000 ? Number(query) : 0;
  const result = await getCatalog<Results<Booking>>(`${prefix}/requests?view=lawyer&offset=${offset}`,true);
  return <RoutePage title="Planned booking requests" description="Review requests in which the client chose you.">
    {!result.data ? <ErrorState>Bookings could not be loaded. Reload to retry.</ErrorState> : <>
      <BookingList items={result.data.items} lawyer />
      {offset > 0 && <p><Link href={`/lawyer/requests?offset=${Math.max(0,offset-20)}`}>Previous page</Link></p>}
      {result.data.nextOffset !== null && <p><Link href={`/lawyer/requests?offset=${result.data.nextOffset}`}>Next page</Link></p>}
    </>}
  </RoutePage>;
}
