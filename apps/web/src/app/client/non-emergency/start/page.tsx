import { RoutePage } from "@/components/route-page";

export default function Page() {
  return (
    <RoutePage
      title="Non-Emergency legal help"
      description="Use this path to plan legal assistance and choose a lawyer before requesting an appointment."
      links={[{"href":"/client/non-emergency/intake","label":"Open planned intake"}]}
    />
  );
}
