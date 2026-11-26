import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicEditorial } from "@/components/public-editorial";

const policies = new Map([
  ["terms", {
    title: "Development terms",
    description: "This development environment is for authorized testing. Provide sample information only. It does not provide live legal services.",
  }],
  ["privacy", {
    title: "Privacy policy",
    description: "The public policy will be available once it is approved. Use sample information while testing.",
  }],
  ["notices", {
    title: "Legal notices",
    description: "Published notices will appear here once approved.",
  }],
]);

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const policy = policies.get((await params).slug);
  if (!policy) notFound();
  return <PublicEditorial label="Policies and legal information" title={policy.title}
    description="Review the information currently available for WakeelNow.">
    <div className="public-policy">
      <nav aria-label="Legal information index">
        {[...policies].map(([slug, item]) => <Link href={`/legal/${slug}`} key={slug}
          aria-current={item === policy ? "page" : undefined}>{item.title}</Link>)}
      </nav>
      <article className="editorial-card"><h2>{policy.title}</h2><p>{policy.description}</p></article>
    </div>
  </PublicEditorial>;
}
