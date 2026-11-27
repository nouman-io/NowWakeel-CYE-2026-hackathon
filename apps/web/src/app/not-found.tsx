import Link from "next/link";
import { Footer, Header } from "@/components/site-header";
import { SiteShell } from "@/components/site-shell";

export default function NotFound() {
  return (
    <SiteShell header={<Header />} footer={<Footer />}><section>
      <h1>Page not found</h1>
      <p>Check the address or return to the home page.</p>
      <Link href="/">Return home</Link>
    </section></SiteShell>
  );
}
