import { RoutePage } from "@/components/route-page";
import { returnPath } from "@/lib/auth/return-path";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = returnPath((await searchParams).next);
  return <RoutePage title="Create an account" description="Use an email address you can verify." links={[
    { href: next ? `/auth/signup/client?${new URLSearchParams({ next })}` : "/auth/signup/client", label: "Client registration" },
    { href: "/auth/signup/lawyer", label: "Lawyer registration information" },
  ]} />;
}
