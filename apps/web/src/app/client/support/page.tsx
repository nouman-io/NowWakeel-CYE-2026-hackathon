import { RoutePage } from "@/components/route-page";

export default function Page() {
  return (
    <RoutePage
      title="Client support"
      description="Support tickets are unavailable. Open the relevant case to report a dispute."
      links={[{ href: "/client/cases", label: "Open my cases" }]}
    />
  );
}
