import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { BookingList } from "@/features/non-emergency/booking-ui";
import { prefix, type Booking } from "@/features/non-emergency/booking";
import { getCatalog, type Page as Results } from "@/lib/catalog/api";
import styles from "../management.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{offset?:string}> }) {
  const query = (await searchParams).offset;
  const offset = typeof query === "string" && /^\d{1,5}$/.test(query) && Number(query)<=10000 ? Number(query) : 0;
  const result = await getCatalog<Results<Booking>>(`${prefix}/requests?view=lawyer&offset=${offset}`,true);
  return <RoutePage title="Planned booking requests" description="Review requests in which the client chose you.">
    {!result.data ? <ErrorState>Bookings could not be loaded. Reload to retry.</ErrorState> : <>
      {result.data.items.length ? <BookingList items={result.data.items} lawyer /> : <p className={styles.empty}>No planned requests assigned to you.</p>}
      {(offset > 0 || result.data.nextOffset !== null) && <nav className={styles.pagination} aria-label="Planned request pages">
        {offset > 0 && <Link href={`/lawyer/requests?offset=${Math.max(0,offset-20)}`}>Previous page</Link>}
        {result.data.nextOffset !== null && <Link href={`/lawyer/requests?offset=${result.data.nextOffset}`}>Next page</Link>}
      </nav>}
    </>}
  </RoutePage>;
}
