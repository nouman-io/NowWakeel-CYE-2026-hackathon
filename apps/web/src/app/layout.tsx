import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GlobalLoadingIndicator } from "@/components/global-loading";
import { Footer, Header } from "@/components/site-header";
import { SiteShell } from "@/components/site-shell";
import { UnicornExperience } from "@/components/unicorn-experience";
import "./styles.css";

export const metadata: Metadata = {
  title: "WakeelNow",
  description: "WakeelNow legal assistance platform",
  icons: {
    icon: { url: "/brand/wakeelnow-icon.png", type: "image/png", sizes: "512x512" },
    apple: "/brand/wakeelnow-icon.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GlobalLoadingIndicator />
        <UnicornExperience />
        <a className="skip-link" href="#main">Skip to content</a>
        <SiteShell header={<Header />} footer={<Footer />}>{children}</SiteShell>
      </body>
    </html>
  );
}
