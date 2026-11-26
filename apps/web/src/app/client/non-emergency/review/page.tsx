import { RoutePage } from "@/components/route-page";
import { BookingReview } from "@/features/non-emergency/booking-ui";
import { getBooking } from "@/features/non-emergency/booking";
import { uuid } from "@/lib/catalog/api";

export default async function Page({ searchParams }: { searchParams: Promise<{id?:string}> }) {
  const id = (await searchParams).id;
  const result = typeof id === "string" && uuid.test(id) ? await getBooking(id) : null;
  const row = result?.data;
  return <RoutePage title="Review planned booking" description="Review the server quote and appointment before submitting."
    links={[{href:"/client/bookings",label:"Booking history"}]}>
    {row?.viewer === "client" && row.state === "DRAFT" ? <BookingReview row={row} /> :
      <p>Select a currently available appointment to open a booking draft.</p>}
  </RoutePage>;
}
