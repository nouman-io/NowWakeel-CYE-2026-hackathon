import { RoutePage } from "@/components/route-page";

export default function Page() {
  return (
    <RoutePage
      title="Support queue"
      description="Assigned support tickets will appear when support is connected."
      columns={["Ticket","Status"]}
    />
  );
}
