import { RoutePage } from "@/components/route-page";
import { requireUuid } from "@/lib/route-params";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  requireUuid((await params).id);
  const links = [{ href: "/admin/users", label: "Back to overview" }];
  return (
    <RoutePage
      title="Account details"
      description="Account and role controls will be available when administration is connected."
      links={links}
    />
  );
}
