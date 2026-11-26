import { RoutePage } from "@/components/route-page";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  requireUuid((await params).id);
  const links = [{ href: "/client/support", label: "Back to overview" }];
  return (
    <RoutePage
      title="Support ticket"
      description="Ticket details will be available when support is connected."
      links={links}
    />
  );
}
