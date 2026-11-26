import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GlobalLoadingIndicator } from "@/components/global-loading";
import { Footer, Header } from "@/components/site-header";
import { UnicornExperience } from "@/components/unicorn-experience";
import "./styles.css";

export const metadata: Metadata = {
  title: "WakeelNow",
  description: "WakeelNow legal assistance platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GlobalLoadingIndicator />
        <UnicornExperience />
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
