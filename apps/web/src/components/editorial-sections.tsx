import Link from "next/link";

export function EditorialCards({ title, items }: {
  title: string;
  items: readonly { title: string; text: string; href?: string }[];
}) {
  return <section className="editorial-section" data-reveal>
    <h2>{title}</h2>
    <div className="editorial-grid">
      {items.map((item) => <article className="editorial-card" key={item.title} data-spotlight>
        <h3>{item.title}</h3><p>{item.text}</p>
        {item.href && <Link href={item.href}>Explore {item.title.toLowerCase()} <span aria-hidden="true">→</span></Link>}
      </article>)}
    </div>
  </section>;
}

export function EditorialCallout({ title, text, href, label }: {
  title: string; text: string; href: string; label: string;
}) {
  return <section className="editorial-callout" data-reveal data-spotlight>
    <div><h2>{title}</h2><p>{text}</p></div>
    <Link href={href}>{label} <span aria-hidden="true">→</span></Link>
  </section>;
}
