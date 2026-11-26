import { RoutePage } from "@/components/route-page";

export default function Page() {
  return (
    <RoutePage
      title="Admin dashboard"
      description="Open the verification queue, account controls or operations workspace."
      links={[{"href":"/admin/verifications","label":"Open verification queue"},{"href":"/admin/users","label":"Account controls"},{"href":"/admin/operations","label":"Booking operations"}]}
    />
  );
}
