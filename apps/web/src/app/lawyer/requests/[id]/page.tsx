import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { BookingDetail } from "@/features/non-emergency/booking-ui";
import { getBooking, pakistanDay, prefix, slotQuery, type Slot } from "@/features/non-emergency/booking";
import { getCatalog } from "@/lib/catalog/api";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params }: { params: Promise<{id:string}> }) {
  const result = await getBooking(requireUuid((await params).id));
  const row = result.data;
  const query = row?.viewer === "lawyer" && row.state === "REQUESTED"
    ? slotQuery(pakistanDay(), 14, row.serviceId, row.id, row.mode) : null;
  const choices = query ? await getCatalog<{items:Slot[]}>(`${prefix}/available-slots?${query}`,true) : null;
  return <RoutePage title="Planned booking request" description="Respond to this assigned appointment request."
    links={[{href:"/lawyer/requests",label:"Planned requests"}]}>
    {row?.viewer === "lawyer" ? <BookingDetail row={row} slots={choices?.data?.items.filter(slot=>Date.parse(slot.startsAt)!==Date.parse(row.startsAt))} /> :
      <ErrorState>This request is unavailable to your account.</ErrorState>}
  </RoutePage>;
}
