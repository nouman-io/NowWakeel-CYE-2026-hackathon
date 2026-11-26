import Link from "next/link";
import { PublicEditorial } from "@/components/public-editorial";
import { ErrorState } from "@/components/shell";
import { ServiceSummary } from "@/components/catalog/results";
import { fee, getCatalog, type Lawyer } from "@/lib/catalog/api";
import { requireUuid } from "@/lib/route-params";
import { ReportReview } from "@/features/finance/demo";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const { data, status } = await getCatalog<Lawyer>(`/lawyers/${id}`);
  const reviews = data ? await getCatalog<{items:{id:string;rating:number;body:string}[]}>(`/lawyer-reviews/${id}`) : null;
  return <PublicEditorial label="Lawyer directory" treatment="dossier" title={data?.displayName ?? "Lawyer profile"} description={data
    ? `${data.city} · ${data.jurisdiction} · ${data.experienceYears} years of experience`
    : "Professional profile and published services."} links={[{ href:"/lawyers",label:"Back to lawyer search" }]}>
    {!data ? <ErrorState>{status === 404 ? "This lawyer has no eligible published profile." : "Profile unavailable. Reload to retry."}</ErrorState>
      : <div className="public-profile">
        <section className="editorial-card">
          <h2>Published services and fees</h2>
          <ul>{data.services.map((service) => <li key={service.id}><ServiceSummary service={service} /></li>)}</ul>
        </section>
        <aside className="editorial-card">
          <h2>Direct consultation</h2>
          <p>Select a service area to start a consultation request.</p>
          {data.services.map((service) => <Link className="public-profile-action" key={service.id}
            href={`/client/non-emergency/intake?area=${service.areaSlug}`}>
            <span>{service.name}</span><strong>{fee(service.amountMinor)}</strong>
          </Link>)}
        </aside>
      </div>}
    {data&&<section><h2>Completed-engagement reviews</h2>
      {data.reviewCount?<p>{data.averageRating} / 5 · {data.reviewCount} reviews</p>:<p>No reviews yet.</p>}
      {!reviews?.data?<p>Review details are temporarily unavailable.</p>:
        <ul>{reviews.data.items.map(review=><li key={review.id}><p>{review.rating} / 5 · {review.body}</p>
          <ReportReview id={review.id}/></li>)}</ul>}
    </section>}
  </PublicEditorial>;
}
