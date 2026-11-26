import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { BookingDetail } from "@/features/non-emergency/booking-ui";
import { getBooking } from "@/features/non-emergency/booking";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params }: { params: Promise<{id:string}> }) {
  const result = await getBooking(requireUuid((await params).id));
  return <RoutePage title="Planned request details" description="Track your booking and respond to changes."
    links={[{href:"/client/bookings",label:"Booking history"}]}>
    {result.data?.viewer === "client" ? <BookingDetail row={result.data} /> :
      <ErrorState>This request is unavailable to your account.</ErrorState>}
  </RoutePage>;
}
