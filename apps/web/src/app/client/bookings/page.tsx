import Link from "next/link";
import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { AppointmentEmptyState } from "@/components/legal-art";
import { BookingList } from "@/features/non-emergency/booking-ui";
import { prefix, type Booking } from "@/features/non-emergency/booking";
import { getCatalog, type Page as Results } from "@/lib/catalog/api";
import styles from "../client-records.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<{offset?:string}> }) {
  const query = (await searchParams).offset;
  const offset = typeof query === "string" && /^\d{1,5}$/.test(query) && Number(query)<=10000 ? Number(query) : 0;
  const result = await getCatalog<Results<Booking>>(`${prefix}/requests?view=client&offset=${offset}`,true);
  return <RoutePage title="Your bookings" description="View your planned requests and booking history." links={[{href:"/client/non-emergency/intake",label:"Start planned intake"}]}>
    {!result.data ? <ErrorState>Bookings could not be loaded. Reload to retry.</ErrorState> : <>
      {result.data.items.length ? <BookingList items={result.data.items} /> : <AppointmentEmptyState className={styles.empty} message="No planned bookings yet." />}
      {(offset > 0 || result.data.nextOffset !== null) && <nav className={styles.pagination} aria-label="Booking pages">
        {offset > 0 && <Link href={`/client/bookings?offset=${Math.max(0,offset-20)}`}>Previous page</Link>}
        {result.data.nextOffset !== null && <Link href={`/client/bookings?offset=${result.data.nextOffset}`}>Next page</Link>}
      </nav>}
    </>}
  </RoutePage>;
}
