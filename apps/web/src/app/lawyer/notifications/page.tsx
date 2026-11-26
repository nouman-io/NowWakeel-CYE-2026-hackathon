import { CaseWorkspace } from "@/features/cases/workspace";
import { RoutePage } from "@/components/route-page";

export default function Page() {

  return <RoutePage title="Notifications" description="Private case workspace">
    <CaseWorkspace role="lawyer" view="notifications"/>
  </RoutePage>;
}
