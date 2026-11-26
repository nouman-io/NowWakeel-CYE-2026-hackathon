import Link from "next/link";

export default function NotFound() {
  return (
    <section>
      <h1>Page not found</h1>
      <p>Check the address or return to the home page.</p>
      <Link href="/">Return home</Link>
    </section>
  );
}
