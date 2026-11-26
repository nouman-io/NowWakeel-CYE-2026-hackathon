import { RoutePage } from "@/components/route-page";
import { ErrorState } from "@/components/shell";
import { getCatalog, uuid } from "@/lib/catalog/api";
import { pakistanDay, prefix, slotQuery, type Slot } from "@/features/non-emergency/booking";
import { AppointmentSelection } from "@/features/non-emergency/booking-ui";

type Parameters = { serviceId?: string; intakeId?: string; lawyerId?: string; date?: string };
export default async function Page({ searchParams }: { searchParams: Promise<Parameters> }) {
  const { serviceId, intakeId, lawyerId, date } = await searchParams;
  const selected = typeof serviceId === "string" && uuid.test(serviceId) &&
    typeof intakeId === "string" && uuid.test(intakeId) && typeof lawyerId === "string" && uuid.test(lawyerId);
  const today = pakistanDay();
  const day = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
  const query = selected ? slotQuery(day, date ? 1 : 7, serviceId) : null;
  const result = query ? await getCatalog<{items:Slot[]}>(`${prefix}/available-slots?${query}`, true) : null;

  return <RoutePage title="Planned appointment" description="Choose a duration-based appointment in Pakistan time."
    links={[{href:selected ? `/client/non-emergency/lawyers/${lawyerId}?intakeId=${intakeId}` : "/client/non-emergency/intake",label:"Back to service selection"}]}>
    {!selected ? <p>Confirm a brief and select a lawyer and service first.</p> : <>
      <form action="/client/non-emergency/appointment">
        <input type="hidden" name="serviceId" value={serviceId} />
        <input type="hidden" name="intakeId" value={intakeId} />
        <input type="hidden" name="lawyerId" value={lawyerId} />
        <label>Appointment date <input type="date" name="date" min={today} defaultValue={day} required /></label>
        <button type="submit">Find appointments</button>
      </form>
      {!result?.data ? <ErrorState>Availability is unavailable for this service or date.</ErrorState> :
        !result.data.items.length ? <p>No appointments match this period. Choose another date.</p> :
        <AppointmentSelection slots={result.data.items} intakeId={intakeId} lawyerId={lawyerId} serviceId={serviceId} />}
    </>}
  </RoutePage>;
}
