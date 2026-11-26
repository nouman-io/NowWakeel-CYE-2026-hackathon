import { RoutePage } from "@/components/route-page";

export default function Page() {
  return (
    <RoutePage
      title="Legal catalog"
      description="Catalog controls will be available when practice areas and eligibility rules are connected."
      columns={["Practice area","Status"]}
    />
  );
}
